import React, { useCallback, useEffect, useRef, useState } from 'react';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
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
  type ViewStyle,
} from 'react-native';
import { Redirect, useFocusEffect } from 'expo-router';
import { AppIcon } from '../src/components/icons';
import {
  type Account,
  type ReviewerRequest,
  type PdfRequest,
  closeAdminSession,
  refreshAdminSession,
  useAdminSession,
} from '../src/services/adminSession';
import {
  ActionButton,
  AppHeader,
  BrandMark,
  ListRow,
  HairlineDivider,
  StatusPill,
  SegmentedControl,
  Card,
  ScreenScrollView,
  useAppTheme,
  useT,
} from '../src/components/ui';
import { AdminPdfFile } from '../src/components/admin/AdminPdfFile';
import { AdminAccountDetails } from '../src/components/admin/AdminAccountDetails';
import {
  MOTION_DURATION,
  MOTION_EASING,
  MOTION_SPRING,
  resolveDuration,
  useDelayedUnmount,
  type OverlayPhase,
} from '../src/theme/motion';
import { webDataSet } from '../src/theme/responsive';
import { FONTS, RADII, SPACING, TYPE } from '../src/theme/tokens';

const metrics = [
  ['profiles', 'people-outline'],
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
                <AppIcon name="chevron-forward" size={18} color={colors.primary} />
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

type Section = 'overview' | 'accounts' | 'reviewer' | 'pdf';

interface AdminDrawerFrameProps {
  phase: OverlayPhase;
  dismiss: () => void;
  drawerStyle: ViewStyle;
  children: React.ReactNode;
}

function WebAdminDrawerFrame({ phase, dismiss, drawerStyle, children }: AdminDrawerFrameProps) {
  const closing = phase === 'closing';
  const overlayState = closing ? 'closing' : 'open';

  return (
    <>
      <View
        {...webDataSet({ overlayBackdrop: overlayState })}
        pointerEvents={closing ? 'none' : 'auto'}
        style={[StyleSheet.absoluteFill, styles.drawerBackdrop]}
      >
        <Pressable
          {...webDataSet({ noScale: 'true' })}
          accessible={false}
          focusable={false}
          onPress={closing ? undefined : dismiss}
          style={StyleSheet.absoluteFill}
        />
      </View>
      <View
        {...webDataSet({ drawer: overlayState })}
        pointerEvents={closing ? 'none' : 'auto'}
        style={[styles.drawer, drawerStyle]}
      >
        {children}
      </View>
    </>
  );
}

function NativeAdminDrawerFrame({ phase, dismiss, drawerStyle, children }: AdminDrawerFrameProps) {
  const reduced = Boolean(useReducedMotion());
  const closing = phase === 'closing';
  const backdropOpacity = useSharedValue(reduced ? (closing ? 0 : 1) : 0);
  const drawerTranslateX = useSharedValue(reduced ? 0 : -310);

  useEffect(() => {
    const isClosing = phase === 'closing';
    const duration = resolveDuration(
      isClosing ? MOTION_DURATION.drawerClose : MOTION_DURATION.drawerOpen,
      reduced,
    );
    const targetOpacity = isClosing ? 0 : 1;
    const targetX = isClosing ? (reduced ? 0 : -310) : 0;

    if (duration === 0) {
      backdropOpacity.set(targetOpacity);
      drawerTranslateX.set(targetX);
      return;
    }

    const config = { duration, easing: MOTION_EASING.out };
    backdropOpacity.set(withTiming(targetOpacity, config));
    drawerTranslateX.set(
      isClosing ? withTiming(targetX, config) : withSpring(0, MOTION_SPRING.tactile),
    );
  }, [phase, reduced, backdropOpacity, drawerTranslateX]);

  const backdropAnimatedStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.get(),
  }));

  const drawerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: drawerTranslateX.get() }],
  }));

  return (
    <>
      <Animated.View
        pointerEvents={closing ? 'none' : 'auto'}
        style={[StyleSheet.absoluteFill, styles.drawerBackdrop, backdropAnimatedStyle]}
      >
        <Pressable
          accessible={false}
          focusable={false}
          onPress={closing ? undefined : dismiss}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <Animated.View
        pointerEvents={closing ? 'none' : 'auto'}
        style={[styles.drawer, drawerStyle, drawerAnimatedStyle]}
      >
        {children}
      </Animated.View>
    </>
  );
}

function AdminDrawer({
  open,
  phase,
  active,
  pending,
  select,
  dismiss,
}: {
  open: boolean;
  phase: OverlayPhase;
  active: Section;
  pending: Record<'reviewer' | 'pdf', number>;
  select: (section: Section) => void;
  dismiss: () => void;
}) {
  const { colors } = useAppTheme();
  const tr = useT();
  const insets = useSafeAreaInsets();
  const closeButton = useRef<React.ElementRef<typeof Pressable>>(null);
  const closing = phase === 'closing';

  useEffect(() => {
    if (!open) return;
    if (Platform.OS === 'web') {
      const previous = document.activeElement;
      closeButton.current?.focus();
      const onKey = (event: KeyboardEvent) => {
        if (event.key === 'Escape') dismiss();
      };
      document.addEventListener('keydown', onKey);
      return () => {
        document.removeEventListener('keydown', onKey);
        queueMicrotask(() => {
          if (
            previous instanceof HTMLElement &&
            previous.isConnected &&
            !previous.closest('[inert]')
          ) {
            previous.focus();
          }
        });
      };
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      dismiss();
      return true;
    });
    return () => subscription.remove();
  }, [open, dismiss]);

  const drawerThemeStyle: ViewStyle = {
    backgroundColor: colors.canvas,
    borderRightColor: colors.border,
    paddingTop: insets.top + 10,
  };

  const drawerContent = (
    <>
      <View style={[styles.drawerHeading, { borderBottomColor: colors.border }]}>
        <BrandMark size={28} />
        <Text style={[TYPE.h3, { flex: 1, color: colors.text }]}>Astewrist</Text>
        <Pressable
          ref={closeButton}
          accessibilityRole="button"
          accessibilityLabel={tr('admin.close')}
          onPress={() => {
            if (!closing) dismiss();
          }}
          style={styles.iconButton}
        >
          <AppIcon name="close" size={24} color={colors.text} />
        </Pressable>
      </View>
      <ScreenScrollView bottomSafeArea contentContainerStyle={styles.drawerBody}>
        <Text style={[TYPE.h5, { color: colors.textSecondary, margin: 10 }]}>
          {tr('admin.title')}
        </Text>
        {(['overview', 'accounts', 'reviewer', 'pdf'] as const).map((section) => {
          const selected = active === section;
          const color = selected ? colors.primary : colors.text;
          return (
            <Pressable
              key={section}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => {
                if (!closing) select(section);
              }}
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
              <AppIcon
                name={
                  section === 'overview'
                    ? 'grid-outline'
                    : section === 'pdf'
                      ? 'document-text-outline'
                      : section === 'reviewer'
                        ? 'book-outline'
                        : 'people-outline'
                }
                size={21}
                color={color}
              />
              <Text style={[TYPE.h4, { color, flex: 1 }]}>{tr('admin.' + section)}</Text>
              {(section === 'reviewer' || section === 'pdf') && pending[section] > 0 && (
                <StatusPill variant="warning" label={String(pending[section])} />
              )}
              {selected && <AppIcon name="checkmark" color={color} size={18} />}
            </Pressable>
          );
        })}
        <View style={{ flex: 1, minHeight: 24 }} />
        <ActionButton
          variant="outline"
          icon="log-out-outline"
          label={tr('admin.logout')}
          onPress={() => {
            if (!closing) closeAdminSession();
          }}
        />
      </ScreenScrollView>
    </>
  );

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents={closing ? 'none' : 'auto'}
      accessibilityViewIsModal={open}
      onAccessibilityEscape={open ? dismiss : undefined}
    >
      {Platform.OS === 'web' ? (
        <WebAdminDrawerFrame phase={phase} dismiss={dismiss} drawerStyle={drawerThemeStyle}>
          {drawerContent}
        </WebAdminDrawerFrame>
      ) : (
        <NativeAdminDrawerFrame phase={phase} dismiss={dismiss} drawerStyle={drawerThemeStyle}>
          {drawerContent}
        </NativeAdminDrawerFrame>
      )}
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
  const { mounted: drawerMounted, phase: drawerPhase } = useDelayedUnmount(
    open,
    MOTION_DURATION.drawerClose,
  );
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
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const [refreshFailed, setRefreshFailed] = useState(false);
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
  const queues = ['reviewer', 'pdf'] as const;
  const pending = {
    reviewer: summary.reviewerRequests?.filter((r) => r.status === 'pending').length ?? 0,
    pdf: summary.pdfRequests?.filter((r) => r.status === 'pending').length ?? 0,
  };
  const access = section === 'reviewer' || section === 'pdf';
  const requests: (ReviewerRequest | PdfRequest)[] =
    section === 'reviewer' ? summary.reviewerRequests : summary.pdfRequests;
  const decide = async (
    request: ReviewerRequest,
    decision: Exclude<ReviewerRequest['status'], 'pending'>,
  ) => {
    if (busy) return;
    setBusy(true);
    setDecisionError(null);
    setRefreshFailed(false);
    try {
      const rpc = section === 'reviewer' ? 'pabantay_reviewer_decide' : 'pabantay_pdf_decide';
      const { error } = await session.client.rpc(rpc, {
        student: request.id,
        decision,
        expected: request.status,
      });
      if (error) setDecisionError(section + request.id);
      await refreshAdminSession(session);
    } catch {
      setDecisionError(section + request.id);
    } finally {
      setBusy(false);
    }
  };
  const load = async () => {
    if (busy) return;
    setDecisionError(null);
    setRefreshFailed(false);
    setBusy(true);
    try {
      await refreshAdminSession(session);
    } catch {
      setRefreshFailed(true);
    } finally {
      setBusy(false);
    }
  };
  const navigate = (next: Section) => {
    select(null);
    setSection(next);
    setDecisionError(null);
    if (next === 'pdf' || next === 'reviewer') void load();
    dismiss();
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
                <AppIcon name="menu" size={26} color={colors.primary} />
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
                <AppIcon name="shield-checkmark" size={36} color={colors.primary} />
              )}
              <Text style={[TYPE.h1, { color: colors.text }]}>
                {tr(account ? 'account.title' : access ? 'admin.' + section : 'admin.title')}
              </Text>
              <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>
                {tr('admin.updated')} {new Date(summary.updated).toLocaleString()}
              </Text>
              {section === 'overview' && (
                <Card style={{ gap: 8 }}>
                  <Text style={label}>{tr('admin.requests')}</Text>
                  {queues.map((kind) => (
                    <React.Fragment key={kind}>
                      <HairlineDivider />
                      <ListRow
                        title={tr('admin.' + kind)}
                        leading={
                          <AppIcon
                            name={kind === 'pdf' ? 'document-text-outline' : 'book-outline'}
                            size={21}
                            color={colors.primary}
                          />
                        }
                        trailing={
                          <StatusPill
                            variant={pending[kind] ? 'warning' : 'neutral'}
                            label={pending[kind] + ' ' + tr('admin.waiting')}
                          />
                        }
                        showChevron
                        onPress={() => navigate(kind)}
                      />
                    </React.Fragment>
                  ))}
                </Card>
              )}
              {access ? (
                <>
                  <SegmentedControl<'reviewer' | 'pdf'>
                    value={section}
                    options={queues.map((kind) => ({
                      value: kind,
                      label: (kind === 'pdf' ? 'PDF' : 'Reviewer') + ' · ' + pending[kind],
                    }))}
                    onChange={navigate}
                  />
                  <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>
                    {tr(section + '.scope')}
                  </Text>
                  <View style={styles.row}>
                    <Text style={label}>
                      {tr('pdf.state.pending')} · {pending[section]}
                    </Text>
                    <ActionButton
                      compact
                      variant="secondary"
                      icon="refresh"
                      disabled={busy}
                      label={tr('admin.refresh')}
                      onPress={load}
                    />
                  </View>
                  {!requests?.length && (
                    <Card>
                      <Text style={label}>{tr(requests ? section + '.empty' : 'auth.retry')}</Text>
                    </Card>
                  )}
                  {requests?.map((request, index) => (
                    <React.Fragment key={request.id}>
                      {index === pending[section] && (
                        <Text style={label}>{tr('admin.decisions')}</Text>
                      )}
                      <Card style={{ gap: 10 }}>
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
                        {'requestedFile' in request && request.requestedFile && (
                          <View style={{ gap: 4 }}>
                            <Text style={[TYPE.h5, { color: colors.textSecondary }]}>
                              {tr('pdf.from')}
                            </Text>
                            <AdminPdfFile file={request.requestedFile} />
                          </View>
                        )}
                        {decisionError === section + request.id && (
                          <Text
                            accessibilityRole="alert"
                            style={[TYPE.bodyM, { color: colors.dangerText }]}
                          >
                            {tr('pdf.failed')}
                          </Text>
                        )}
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
                        {'links' in request && (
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
                        )}
                      </Card>
                    </React.Fragment>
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
                      <AppIcon name={icon} size={22} color={colors.primary} />
                      <Text style={[TYPE.h1, { color: colors.text }]}>{summary[key]}</Text>
                      <Text style={label}>{tr('admin.' + key)}</Text>
                    </Card>
                  ))}
                </View>
              )}
              {refreshFailed && (
                <Text accessibilityRole="alert" style={[TYPE.bodyM, { color: colors.dangerText }]}>
                  {tr('auth.retry')}
                </Text>
              )}
              {!access && (
                <ActionButton
                  icon="refresh"
                  label={tr(busy ? 'auth.pending' : 'admin.refresh')}
                  disabled={busy}
                  onPress={load}
                />
              )}
            </View>
          </ScreenScrollView>
        </View>
      </KeyboardAvoidingView>
      {drawerMounted && (
        <AdminDrawer
          open={open}
          phase={drawerPhase}
          active={section}
          dismiss={dismiss}
          pending={pending}
          select={navigate}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  drawerBackdrop: { backgroundColor: 'rgba(2, 8, 23, 0.58)' },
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
