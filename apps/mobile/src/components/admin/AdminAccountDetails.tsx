import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { type Account, type PdfRequest, useAdminSession } from '../../services/adminSession';
import { TYPE } from '../../theme/tokens';
import { ActionButton, Card, useAppTheme, useT } from '../ui';
import { AdminPdfFile } from './AdminPdfFile';
import { LoadingSkeleton } from '../LoadingSkeleton';

const icons = {
  created: 'person-add-outline',
  profile: 'person-circle-outline',
  last: 'log-in-outline',
  sessions: 'timer-outline',
  start: 'play-outline',
  jobs: 'terminal-outline',
  job: 'terminal-outline',
  alerts: 'notifications-outline',
  alert: 'alert-circle-outline',
  request: 'document-text-outline',
  pdfLink: 'document-outline',
  pdf: 'shield-checkmark-outline',
} as const;

type Details = {
  role: 'admin' | 'student';
  course: string | null;
  created: string;
  confirmed: string | null;
  profileCreated: string | null;
  pdf: PdfRequest['status'] | null;
  sessions: number;
  jobs: number;
  alerts: number;
  events: { at: string; kind: keyof typeof icons; detail: string | null }[];
};

export function AdminAccountDetails({ account }: { account: Account }) {
  const tr = useT();
  const { colors } = useAppTheme();
  const session = useAdminSession((s) => s.session);
  const [details, setDetails] = useState<Details | null>(null);
  const [failed, setFailed] = useState(false);
  const [limit, setLimit] = useState(10);

  useEffect(() => {
    if (!session) return;
    const { client } = session;
    const controller = new AbortController();
    async function load() {
      try {
        const result = await client
          .rpc('pabantay_admin_account', { account_email: account.email })
          .abortSignal(controller.signal);
        if (controller.signal.aborted) return;
        if (result.error || !result.data) setFailed(true);
        else {
          const accountData: Details = result.data;
          // Older RPC versions can still return retired event types.
          setDetails({ ...accountData, events: accountData.events.filter(({ kind }) => Object.hasOwn(icons, kind)) });
        }
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    void load();
    return () => controller.abort();
  }, [account.email, session]);

  if (failed)
    return (
      <Text accessibilityRole="alert" style={[TYPE.bodyM, { color: colors.dangerText }]}>
        {tr('account.failed')}
      </Text>
    );
  if (!details) return <LoadingSkeleton shape="profile" />;

  const reviewer = session?.summary.reviewerRequests?.find((r) => r.email === account.email);
  const fields: [string, string | null | false][] = [
    ['name', !account.name?.trim() && tr('account.missing')],
    ['role', tr('account.' + details.role)],
    ['created', new Date(details.created).toLocaleString()],
    ['confirmed', details.confirmed && new Date(details.confirmed).toLocaleString()],
    [
      'last',
      account.lastSignIn ? new Date(account.lastSignIn).toLocaleString() : tr('admin.never'),
    ],
    ['course', details.role === 'student' && (details.course?.trim() || tr('account.missing'))],
    [
      'reviewer',
      details.role === 'student' &&
        (reviewer ? tr('pdf.state.' + reviewer.status) : tr('account.noRequest')),
    ],
    [
      'pdf',
      details.role === 'student' &&
        (details.pdf ? tr('pdf.state.' + details.pdf) : tr('account.noRequest')),
    ],
  ];
  const muted = [TYPE.bodyS, { color: colors.textSecondary }];
  const label = [TYPE.h4, { color: colors.text }];
  return (
    <>
      <Card style={{ gap: 8 }}>
        <View style={styles.line}>
          <Ionicons name="person-circle-outline" size={32} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={[TYPE.h3, { color: colors.text }]}>
              {account.name?.trim() || account.email}
            </Text>
            <Text style={muted}>{tr('admin.' + account.status)}</Text>
          </View>
        </View>
        {!!account.name?.trim() && (
          <Text selectable style={[TYPE.bodyM, { color: colors.text }]}>
            {account.email}
          </Text>
        )}
        {fields.map(([key, value]) =>
          value ? (
            <View key={key} style={[styles.field, { borderTopColor: colors.border }]}>
              <Text style={muted}>{tr('account.' + key)}</Text>
              <Text style={[label, { flexShrink: 1 }]}>{value}</Text>
            </View>
          ) : null,
        )}
      </Card>
      {details.profileCreated && (
        <View style={styles.grid}>
          {(['sessions', 'jobs', 'alerts'] as const).map((key) => (
            <Card key={key} style={styles.stat}>
              <View style={styles.line}>
                <Ionicons name={icons[key]} size={19} color={colors.primary} />
                <Text style={[TYPE.h2, { color: colors.text }]}>{details[key]}</Text>
              </View>
              <Text style={muted}>{tr('account.' + key)}</Text>
            </Card>
          ))}
        </View>
      )}
      <Text style={[TYPE.h2, { color: colors.text }]}>{tr('account.timeline')}</Text>
      <Text style={muted}>{tr('account.scope')}</Text>
      <Card>
        {details.events.slice(0, limit).map(({ at, kind, detail }, i) => (
          <View
            key={at + kind + i}
            style={[styles.event, { borderTopColor: colors.border, borderTopWidth: i ? 1 : 0 }]}
          >
            <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name={icons[kind]} size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={label}>{tr('account.' + kind)}</Text>
              {detail && (kind === 'pdfLink' || kind === 'request') ? (
                <AdminPdfFile file={detail} />
              ) : (
                !!detail && (
                  <Text style={[TYPE.bodyM, { color: colors.text }]}>
                    {kind === 'pdf' ? tr('pdf.state.' + detail) : detail}
                  </Text>
                )
              )}
              <Text style={muted}>{new Date(at).toLocaleString()}</Text>
            </View>
          </View>
        ))}
        {details.events.length > limit && (
          <ActionButton
            label={tr('admin.more')}
            variant="ghost"
            onPress={() => setLimit(limit + 10)}
          />
        )}
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  field: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 8,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { flexBasis: '45%', flexGrow: 1, gap: 4 },
  event: { flexDirection: 'row', gap: 10, paddingVertical: 12 },
  icon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
});
