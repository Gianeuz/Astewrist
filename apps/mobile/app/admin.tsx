import React, { useCallback, useEffect, useRef, useState } from 'react';
import Animated, { FadeInLeft, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BackHandler,
  Keyboard,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Redirect, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  type Account,
  type PdfRequest,
  closeAdminSession,
  refreshAdminSession,
  useAdminSession,
} from '../src/services/adminSession';
import {
  ActionButton,
  AppHeader,
  Card,
  ScreenScrollView,
  useAppTheme,
  useT,
} from '../src/components/ui';
import { AdminPdfFile } from '../src/components/AdminPdfFile';
import { AdminAccountDetails } from '../src/components/AdminAccountDetails';
import { FONTS, RADII, SPACING, TYPE } from '../src/theme/tokens';

const metrics = [
  ['profiles', 'people-outline'],
  ['devices', 'watch-outline'],
  ['sessions', 'timer-outline'],
  ['completed', 'checkmark-circle-outline'],
  ['running', 'terminal-outline'],
  ['alerts', 'notifications-outline'],
] as const;
function AccountDirectory({
  accounts,
  select,
  query,
  setQuery,
}: {
  accounts: Account[];
  select: (email: string) => void;
  query: string;
  setQuery: (value: string) => void;
}) {
  const tr = useT();
  const { colors } = useAppTheme();
  const [limit, setLimit] = useState(10);
  const needle = query.trim().toLowerCase();
  const matches = accounts.filter(({ name, email }) =>
    [name, email].some((value) => value?.toLowerCase().includes(needle)),
  );
  const tones = {
    verified: [colors.successBg, colors.successText],
    pending: [colors.warningBg, colors.warningText],
    suspended: [colors.dangerBg, colors.dangerText],
    restricted: [colors.dangerBg, colors.dangerText],
  };
  return (
    <View style={{ gap: 12 }}>
      <Text style={[TYPE.h2, { color: colors.text }]}>
        {tr('admin.accounts')} ({matches.length})
      </Text>
      <TextInput
        style={[styles.input, { color: colors.text, borderColor: colors.borderStrong }]}
        accessibilityLabel={tr('admin.search')}
        placeholder={tr('admin.search')}
        placeholderTextColor={colors.textSecondary}
        autoCapitalize="none"
        autoCorrect={false}
        value={query}
        onChangeText={(value) => {
          setQuery(value);
          setLimit(10);
        }}
      />
      {!matches.length && (
        <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>{tr('admin.empty')}</Text>
      )}
      {matches.slice(0, limit).map((account) => {
        const [backgroundColor, color] = tones[account.status];
        return (
          <Pressable
            key={account.email}
            accessibilityRole="button"
            accessibilityLabel={tr('account.view') + ' · ' + account.email}
            onPress={() => select(account.email)}
            style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}
          >
            <Card style={{ gap: 6 }}>
              <View style={styles.row}>
                <Text style={[TYPE.h3, { color: colors.text, flexShrink: 1 }]}>
                  {account.name || account.email}
                </Text>
                <Text style={[TYPE.h5, styles.badge, { backgroundColor, color }]}>
                  {tr('admin.' + account.status)}
                </Text>
              </View>
              {!!account.name && (
                <Text style={[TYPE.bodyM, { color: colors.text }]}>{account.email}</Text>
              )}
              <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>
                {tr('admin.last')} ·{' '}
                {account.lastSignIn
                  ? new Date(account.lastSignIn).toLocaleString()
                  : tr('admin.never')}
              </Text>
              <View style={[styles.row, { marginTop: 6 }]}>
                <Text style={[TYPE.h4, { color: colors.primary }]}>{tr('account.view')}</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.primary} />
              </View>
            </Card>
          </Pressable>
        );
      })}
      {matches.length > limit && (
        <ActionButton
          variant="outline"
          label={tr('admin.more')}
          onPress={() => setLimit(limit + 10)}
        />
      )}
    </View>
  );
}

type Section = 'overview' | 'accounts' | 'pdf';

function AdminDrawer({
  active,
  select,
  dismiss,
}: {
  active: Section;
  select: (section: Section) => void;
  dismiss: () => void;
}) {
  const { colors } = useAppTheme();
  const tr = useT();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const closeButton = useRef<React.ElementRef<typeof Pressable>>(null);

  useEffect(() => {
    if (Platform.OS === 'web') {
      const previous = document.activeElement;
      closeButton.current?.focus();
      const onKey = (event: KeyboardEvent) => {
        if (event.key === 'Escape') dismiss();
      };
      document.addEventListener('keydown', onKey);
      return () => {
        document.removeEventListener('keydown', onKey);
        if (previous instanceof HTMLElement) previous.focus();
      };
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      dismiss();
      return true;
    });
    return () => subscription.remove();
  }, [dismiss]);

  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal onAccessibilityEscape={dismiss}>
      <Pressable
        accessible={false}
        focusable={false}
        onPress={dismiss}
        style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(2, 8, 23, 0.58)' }]}
      />
      <Animated.View
        entering={reduced ? undefined : FadeInLeft.duration(180)}
        style={[
          styles.drawer,
          {
            backgroundColor: colors.canvas,
            borderRightColor: colors.border,
            paddingTop: insets.top + 10,
          },
        ]}
      >
        <View style={[styles.drawerHeading, { borderBottomColor: colors.border }]}>
          <Ionicons name="shield-checkmark" color={colors.primary} size={24} />
          <Text style={[TYPE.h3, { flex: 1, color: colors.text }]}>Astewrist</Text>
          <Pressable
            ref={closeButton}
            accessibilityRole="button"
            accessibilityLabel={tr('admin.close')}
            onPress={dismiss}
            style={styles.iconButton}
          >
            <Ionicons name="close" size={24} color={colors.text} />
          </Pressable>
        </View>
        <ScreenScrollView bottomSafeArea contentContainerStyle={styles.drawerBody}>
          <Text style={[TYPE.h5, { color: colors.textSecondary, margin: 10 }]}>
            {tr('admin.title')}
          </Text>
          {(['overview', 'accounts', 'pdf'] as const).map((section) => {
            const selected = active === section;
            const color = selected ? colors.primary : colors.text;
            return (
              <Pressable
                key={section}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => select(section)}
                style={({ pressed }) => [
                  styles.destination,
                  {
                    backgroundColor: selected
                      ? colors.primarySoft
                      : pressed
                        ? colors.surfaceMuted
                        : 'transparent',
                  },
                ]}
              >
                <Ionicons
                  name={
                    section === 'overview'
                      ? 'grid-outline'
                      : section === 'pdf'
                        ? 'document-text-outline'
                        : 'people-outline'
                  }
                  size={21}
                  color={color}
                />
                <Text style={[TYPE.h4, { color, flex: 1 }]}>{tr('admin.' + section)}</Text>
                {selected && <Ionicons name="checkmark" color={color} size={18} />}
              </Pressable>
            );
          })}
          <View style={{ flex: 1, minHeight: 24 }} />
          <ActionButton
            variant="outline"
            icon="log-out-outline"
            label={tr('admin.logout')}
            onPress={closeAdminSession}
          />
        </ScreenScrollView>
      </Animated.View>
    </View>
  );
}

export default function AdminScreen() {
  const tr = useT();
  const { colors } = useAppTheme();
  const session = useAdminSession((s) => s.session);
  const [section, setSection] = useState<Section>('overview');
  const [query, setQuery] = useState('');
  const [selected, select] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const dismiss = useCallback(() => setOpen(false), []);
  const content = useRef<React.ElementRef<typeof View>>(null);
  useEffect(() => {
    if (Platform.OS !== 'web' || !open) return;
    const background = content.current as unknown as HTMLElement;
    background.inert = true;
    return () => {
      background.inert = false;
    };
  }, [open]);
  const [busy, setBusy] = useState(false);
  const [decisionError, setDecisionError] = useState(false);
  useFocusEffect(useCallback(() => closeAdminSession, []));
  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(closeAdminSession, 10 * 60_000);
    return () => clearTimeout(timer);
  }, [session]);

  if (!session) return <Redirect href="/login" />;
  const { summary } = session;
  const account =
    section === 'accounts' ? summary.accounts.find((a) => a.email === selected) : undefined;
  const decide = async (
    request: PdfRequest,
    decision: Exclude<PdfRequest['status'], 'pending'>,
  ) => {
    if (busy) return;
    setBusy(true);
    setDecisionError(false);
    try {
      const { error } = await session.client.rpc('pabantay_pdf_decide', {
        student: request.id,
        decision,
        expected: request.status,
      });
      setDecisionError(!!error);
      await refreshAdminSession(session);
    } catch {
      setDecisionError(true);
    } finally {
      setBusy(false);
    }
  };
  const load = async () => {
    setDecisionError(false);
    setBusy(true);
    try {
      await refreshAdminSession(session);
    } finally {
      setBusy(false);
    }
  };
  const label = [TYPE.h4, { color: colors.text }];
  return (
    <View style={{ flex: 1 }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View
          ref={content}
          style={{ flex: 1 }}
          importantForAccessibility={open ? 'no-hide-descendants' : 'auto'}
        >
          <AppHeader
            hideBell
            title="Astewrist"
            leadingAction={
              <Pressable
                style={styles.iconButton}
                accessibilityLabel={tr('admin.menu')}
                accessibilityRole="button"
                accessibilityState={{ expanded: open }}
                onPress={() => {
                  Keyboard.dismiss();
                  setOpen(true);
                }}
              >
                <Ionicons name="menu" size={26} color={colors.primary} />
              </Pressable>
            }
          />
          {account && (
            <ActionButton
              compact
              icon="chevron-back"
              variant="ghost"
              label={tr('account.back')}
              onPress={() => select(null)}
            />
          )}
          <ScreenScrollView
            animateStep
            key={account?.email ?? section}
            bottomSafeArea
            contentContainerStyle={styles.content}
          >
            <View style={styles.panel}>
              {section === 'overview' && (
                <Ionicons name="shield-checkmark" size={36} color={colors.primary} />
              )}
              <Text style={[TYPE.h1, { color: colors.text }]}>
                {tr(account ? 'account.title' : 'admin.title')}
              </Text>
              <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>
                {tr('admin.updated')} {new Date(summary.updated).toLocaleString()}
              </Text>
              {section === 'pdf' ? (
                <>
                  <Text style={[TYPE.h2, { color: colors.text }]}>{tr('admin.pdf')}</Text>
                  <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>
                    {tr('pdf.scope')}
                  </Text>
                  {decisionError && (
                    <Text
                      accessibilityRole="alert"
                      style={[TYPE.bodyM, { color: colors.dangerText }]}
                    >
                      {tr('pdf.failed')}
                    </Text>
                  )}
                  {!summary.pdfRequests.length && (
                    <Card>
                      <Text style={label}>{tr('pdf.empty')}</Text>
                    </Card>
                  )}
                  {summary.pdfRequests.map((request) => (
                    <Card key={request.id} style={{ gap: 10 }}>
                      <Text style={label}>{request.email}</Text>
                      <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
                        {tr('pdf.requested')} · {new Date(request.requested).toLocaleString()}
                      </Text>
                      <Text
                        style={[
                          TYPE.h4,
                          {
                            color:
                              request.status === 'approved'
                                ? colors.successText
                                : request.status === 'pending'
                                  ? colors.warningText
                                  : colors.dangerText,
                          },
                        ]}
                      >
                        {tr('pdf.state.' + request.status)}
                      </Text>
                      {request.requestedFile && (
                        <View style={{ gap: 4 }}>
                          <Text style={[TYPE.h5, { color: colors.textSecondary }]}>
                            {tr('pdf.from')}
                          </Text>
                          <AdminPdfFile file={request.requestedFile} />
                        </View>
                      )}
                      <View
                        style={{
                          gap: 8,
                          borderTopWidth: 1,
                          borderTopColor: colors.border,
                          paddingTop: 10,
                        }}
                      >
                        <Text style={label}>{tr('pdf.recent')}</Text>
                        {!request.links.length && (
                          <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
                            {tr('pdf.noLinks')}
                          </Text>
                        )}
                        {request.links.map(({ file, at }, index) => (
                          <View
                            key={at + index}
                            style={{
                              gap: 4,
                              backgroundColor: colors.canvas,
                              padding: 12,
                              borderRadius: RADII.sm,
                            }}
                          >
                            <AdminPdfFile file={file} />
                            <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
                              {new Date(at).toLocaleString()}
                            </Text>
                          </View>
                        ))}
                      </View>
                      {request.status === 'approved' ? (
                        <ActionButton
                          disabled={busy}
                          variant="outline"
                          label={tr('pdf.revoke')}
                          onPress={() => decide(request, 'revoked')}
                        />
                      ) : (
                        <View style={{ flexDirection: 'row', gap: 10 }}>
                          <ActionButton
                            disabled={busy}
                            style={{ flex: 1 }}
                            label={tr('pdf.approve')}
                            onPress={() => decide(request, 'approved')}
                          />
                          {request.status === 'pending' && (
                            <ActionButton
                              disabled={busy}
                              style={{ flex: 1 }}
                              variant="outline"
                              label={tr('pdf.deny')}
                              onPress={() => decide(request, 'denied')}
                            />
                          )}
                        </View>
                      )}
                    </Card>
                  ))}
                </>
              ) : section === 'accounts' ? (
                account ? (
                  <AdminAccountDetails key={account.email + summary.updated} account={account} />
                ) : (
                  <AccountDirectory
                    accounts={summary.accounts}
                    select={select}
                    query={query}
                    setQuery={setQuery}
                  />
                )
              ) : (
                <View style={styles.grid}>
                  {metrics.map(([key, icon]) => (
                    <Card
                      key={key}
                      style={styles.tile}
                      tone={key === 'alerts' && summary.alerts ? 'warm' : 'default'}
                    >
                      <Ionicons name={icon} size={22} color={colors.primary} />
                      <Text style={[TYPE.h1, { color: colors.text }]}>{summary[key]}</Text>
                      <Text style={label}>{tr('admin.' + key)}</Text>
                    </Card>
                  ))}
                </View>
              )}
              <ActionButton
                icon="refresh"
                label={tr(busy ? 'auth.pending' : 'admin.refresh')}
                disabled={busy}
                onPress={load}
              />
            </View>
          </ScreenScrollView>
        </View>
      </KeyboardAvoidingView>
      {open && (
        <AdminDrawer
          active={section}
          dismiss={dismiss}
          select={(next) => {
            select(null);
            setSection(next);
            if (next === 'pdf' && !busy) void load();
            dismiss();
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  drawer: { width: '80%', maxWidth: 310, height: '100%', borderRightWidth: 1 },
  drawerHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 20,
    paddingRight: 8,
    paddingBottom: 8,
    borderBottomWidth: 1,
  },
  drawerBody: { flexGrow: 1, padding: 14, gap: 6 },
  destination: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 50,
    paddingHorizontal: 14,
    borderRadius: RADII.button,
  },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  content: { flexGrow: 1, alignItems: 'center', padding: SPACING.lg },
  panel: { width: '100%', maxWidth: 440, gap: 12 },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  badge: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { flexGrow: 1, flexBasis: '45%', gap: 6 },
  input: {
    minHeight: 48,
    borderRadius: RADII.button,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontFamily: FONTS.medium,
    fontSize: 16,
  },
});
