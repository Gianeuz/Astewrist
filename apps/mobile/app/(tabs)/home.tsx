import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import type { ProximityState, SessionMode } from '@pabantay/core';
import { FONTS, MIN_TOUCH_TARGET, RADII, SPACING } from '../../src/theme/tokens';
import { nativePressStyle, useResponsiveLayout, webDataSet } from '../../src/theme/responsive';
import {
  ActionButton,
  AppHeader,
  Card,
  HapticPulseBanner,
  ScreenScrollView,
  StatusPill,
  ToastBanner,
  formatDuration,
  formatRelativeTime,
  useAppTheme,
  useT,
  type PillVariant,
} from '../../src/components/ui';
import { GearIcon, getModeIconName } from '../../src/components/GearIcons';
import { usePabantayStore } from '../../src/store/usePabantayStore';

function proximityVariant(state: ProximityState): PillVariant {
  switch (state) {
    case 'near':
      return 'success';
    case 'drifting':
      return 'warning';
    case 'too_far':
    case 'disconnected':
      return 'danger';
  }
}

export default function HomeScreen() {
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const { isCompactWidth } = useResponsiveLayout();

  const protectionEnabled = usePabantayStore((s) => s.protectionEnabled);
  const toggleProtection = usePabantayStore((s) => s.toggleProtection);
  const restoreProtection = usePabantayStore((s) => s.restoreProtection);
  const safetyNet = usePabantayStore((s) => s.safetyNet);
  const band = usePabantayStore((s) => s.band);
  const tags = usePabantayStore((s) => s.tags);
  const session = usePabantayStore((s) => s.session);
  const quickStartMode = usePabantayStore((s) => s.quickStartMode);
  const lastToast = usePabantayStore((s) => s.lastToastMessage);

  const isLapse = safetyNet.status === 'lapse';
  const isOff = !protectionEnabled;
  const hasActiveSession =
    session.status === 'active' || session.status === 'paused' || session.status === 'alerting';

  const sessionProgressPct =
    session.activeJob
      ? session.activeJob.progressPct
      : session.config
        ? Math.min(
            100,
            Math.round((session.elapsedSec / Math.max(1, session.config.durationMinutes * 60)) * 100),
          )
        : 0;

  const handleQuickMode = (mode: SessionMode) => {
    const id = quickStartMode(mode);
    router.push(`/active-session/${id}` as never);
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader />
      <HapticPulseBanner />

      <ScreenScrollView contentContainerStyle={styles.content}>
        <View style={{ gap: 2 }}>
          <Text style={[styles.kicker, { color: theme.colors.primary }]}>
            {tr('home.greeting')}
          </Text>
          <Text style={[styles.headline, { color: theme.colors.text }]}>
            {tr('home.headline')}
          </Text>
        </View>

        {lastToast ? <ToastBanner message={lastToast} /> : null}

        {/* Master Protection Status Banner (Pagising signature teal card with power toggle) */}
        <Card tone="primary" style={styles.protectionCard}>
          <View style={styles.protectionRow}>
            <View
              style={[
                styles.shieldTile,
                {
                  backgroundColor:
                    isOff || isLapse ? theme.colors.dangerBg : 'rgba(230, 247, 239, 0.95)',
                },
              ]}
            >
              <Ionicons
                name={isOff || isLapse ? 'shield-outline' : 'shield-checkmark'}
                size={24}
                color={isOff || isLapse ? theme.colors.danger : theme.colors.success}
              />
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Text style={styles.protectionTitle}>
                {isOff
                  ? tr('home.protectionOff')
                  : isLapse
                    ? tr('home.protectionLapse')
                    : tr('home.protected')}
              </Text>
              <Text style={styles.protectionSub}>
                {isOff
                  ? 'Tap power or restore before starting a session.'
                  : isLapse
                    ? safetyNet.issues[0]?.title ?? 'Check Safety Net status'
                    : `Wristband ${band.connectionState} · ${safetyNet.nearbyGuardedTags} of ${safetyNet.totalGuardedTags} tags nearby`}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isOff ? 'Enable protection' : 'Pause protection'}
              onPress={toggleProtection}
              style={({ pressed }) => [
                styles.powerBtn,
                { opacity: pressed ? 0.85 : 1 },
                nativePressStyle(pressed),
              ]}
            >
              <Ionicons
                name="power"
                size={20}
                color={isOff ? theme.colors.danger : theme.colors.primary}
              />
            </Pressable>
          </View>

          {isOff || isLapse ? (
            <ActionButton
              label={tr('home.restoreProtection')}
              variant="amber"
              compact
              onPress={() => void restoreProtection()}
            />
          ) : null}
        </Card>

        {/* Active Session / Job Card */}
        <Card style={{ gap: 12 }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={[styles.kicker, { color: theme.colors.primary }]}>
                {tr('home.activeSession')}
              </Text>
              <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
                {hasActiveSession && session.config
                  ? session.config.title
                  : tr('home.startFirstSession')}
              </Text>
              <Text style={[styles.cardMeta, { color: theme.colors.textSecondary }]}>
                {hasActiveSession && session.config
                  ? session.activeJob
                    ? `${session.activeJob.progressPct}% · ${session.activeJob.hostName} · ${session.activeJob.status.replace('_', ' ')}`
                    : `${formatDuration(session.remainingSec)} left · ${session.config.mode.replace('_', ' ')}`
                  : 'Deep Work, Lab/Exam, Hackathon Nap, or Build/ML Watch'}
              </Text>
            </View>
            <View style={[styles.modeIconTile, { backgroundColor: theme.colors.warmSurface }]}>
              <Ionicons
                name={
                  hasActiveSession && session.config
                    ? getModeIconName(session.config.mode)
                    : 'terminal-outline'
                }
                size={20}
                color={theme.colors.amber}
              />
            </View>
          </View>

          {hasActiveSession ? (
            <>
              <View style={[styles.progressTrack, { backgroundColor: theme.colors.surfaceMuted }]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${Math.max(8, sessionProgressPct)}%`,
                      backgroundColor:
                        session.activeJob?.status === 'crashed'
                          ? theme.colors.danger
                          : theme.colors.amber,
                    },
                  ]}
                />
              </View>
              <ActionButton
                label={tr('home.openActiveSession')}
                onPress={() => router.push(`/active-session/${session.id}` as never)}
              />
            </>
          ) : (
            <ActionButton
              label={tr('action.startSession')}
              icon="play-outline"
              onPress={() => router.push('/(tabs)/session')}
            />
          )}
        </Card>

        {/* Pabantay Band Card */}
        <Card style={{ gap: 10 }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
              <Text style={[styles.cardTitle, { color: theme.colors.text }]}>{band.name}</Text>
              <Text style={[styles.cardMeta, { color: theme.colors.textSecondary }]}>
                {band.connectionState === 'connected'
                  ? `Connected · ${band.batteryPct}% battery · Synced ${formatRelativeTime(band.lastSyncedAtMs)}`
                  : 'Disconnected · Vibration alerts paused'}
              </Text>
            </View>
            <StatusPill
              label={
                band.connectionState === 'connected'
                  ? tr('status.connected')
                  : tr('status.disconnected')
              }
              variant={band.connectionState === 'connected' ? 'success' : 'danger'}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/wristband-settings')}
            style={({ pressed }) => [styles.inlineLink, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Text style={[styles.inlineLinkText, { color: theme.colors.primary }]}>
              {tr('home.wristbandSettings')}
            </Text>
            <Ionicons name="arrow-forward" size={16} color={theme.colors.primary} />
          </Pressable>
        </Card>

        {/* My Gear Summary Card */}
        <View style={{ gap: 10 }}>
          <View style={styles.rowBetween}>
            <Text style={[styles.sectionHeading, { color: theme.colors.text }]}>
              {tr('home.myGear')}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/(tabs)/gear')}
              style={({ pressed }) => [styles.viewAllBtn, { opacity: pressed ? 0.7 : 1 }]}
            >
              <Text style={[styles.inlineLinkText, { color: theme.colors.primary }]}>
                {tr('home.viewAll')}
              </Text>
            </Pressable>
          </View>

          <Card style={{ paddingVertical: 4 }}>
            {tags.slice(0, 3).map((tag, idx) => (
              <Pressable
                key={tag.id}
                accessibilityRole="button"
                onPress={() => router.push(`/gear/${tag.id}` as never)}
                style={({ pressed }) => [
                  styles.gearRow,
                  idx > 0 && { borderTopWidth: 1, borderTopColor: theme.colors.border },
                  { opacity: pressed ? 0.75 : 1 },
                ]}
              >
                <View style={[styles.gearIconWrap, { backgroundColor: theme.colors.primarySoft }]}>
                  <GearIcon icon={tag.icon} size={18} color={theme.colors.primary} />
                </View>
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <Text
                    numberOfLines={1}
                    style={[styles.gearName, { color: theme.colors.text }]}
                  >
                    {tag.name}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.gearMeta, { color: theme.colors.textMuted }]}
                  >
                    {tag.batteryPct}% · {tag.guardMode === 'nap_away' ? 'Nap/Away' : 'Leave-Behind'} ·{' '}
                    {formatRelativeTime(tag.lastSeenAtMs)}
                  </Text>
                </View>
                <StatusPill
                  label={tr(`status.${tag.proximityState}`)}
                  variant={proximityVariant(tag.proximityState)}
                />
              </Pressable>
            ))}
          </Card>
        </View>

        {/* Quick Session Modes */}
        <View style={{ gap: 10 }}>
          <Text style={[styles.sectionHeading, { color: theme.colors.text }]}>
            {tr('home.quickModes')}
          </Text>
          <ScrollView
            {...webDataSet({ scroll: 'horizontal' })}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingRight: 4 }}
          >
            {(['deep_work', 'lab_exam', 'hackathon_overnight', 'build_ml_watch'] as const).map(
              (mode) => (
                <Pressable
                  key={mode}
                  {...webDataSet({ scrollItem: 'snap' })}
                  accessibilityRole="button"
                  onPress={() => handleQuickMode(mode)}
                  style={({ pressed }) => [
                    styles.quickModePill,
                    {
                      backgroundColor: pressed ? theme.colors.surfaceMuted : theme.colors.surface,
                      borderColor: theme.colors.border,
                    },
                    nativePressStyle(pressed),
                  ]}
                >
                  <Ionicons name={getModeIconName(mode)} size={15} color={theme.colors.primary} />
                  <Text style={[styles.quickModeText, { color: theme.colors.text }]}>
                    {tr(`mode.${mode}`)}
                  </Text>
                </Pressable>
              ),
            )}
          </ScrollView>
        </View>

        {/* Core Protection Pillars (mirrors Pagising pp. 29/36/38/41) */}
        <View style={{ gap: 10 }}>
          <View style={{ gap: 2 }}>
            <Text style={[styles.kicker, { color: theme.colors.primary }]}>
              {tr('home.coreProtectionKicker')}
            </Text>
            <Text style={[styles.sectionHeading, { color: theme.colors.text }]}>
              {tr('home.coreProtection')}
            </Text>
          </View>

          <Card style={{ gap: 8 }}>
            <View style={[styles.pillarIcon, { backgroundColor: theme.colors.warmSurface }]}>
              <Ionicons name="alarm-outline" size={19} color={theme.colors.amber} />
            </View>
            <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
              Smart Session & Job Alerts
            </Text>
            <Text style={[styles.cardMeta, { color: theme.colors.textSecondary }]}>
              Silent escalating vibrations for Pomodoro breaks, exams, power naps, and `pabantay run` ML jobs.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/alerts/session-alert')}
              style={({ pressed }) => [styles.inlineLink, { opacity: pressed ? 0.7 : 1 }]}
            >
              <Text style={[styles.inlineLinkText, { color: theme.colors.primary }]}>
                Explore Session & Job Alert
              </Text>
              <Ionicons name="arrow-forward" size={15} color={theme.colors.primary} />
            </Pressable>
          </Card>

          <Card style={{ gap: 8 }}>
            <View style={[styles.pillarIcon, { backgroundColor: theme.colors.warmSurface }]}>
              <Ionicons name="key-outline" size={19} color={theme.colors.amber} />
            </View>
            <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
              Setup & Essentials Guard
            </Text>
            <Text style={[styles.cardMeta, { color: theme.colors.textSecondary }]}>
              Leave-Behind desk reminders and high-sensitivity Nap / Away anti-theft buzzes for your laptop and bag.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/alerts/gear-alert')}
              style={({ pressed }) => [styles.inlineLink, { opacity: pressed ? 0.7 : 1 }]}
            >
              <Text style={[styles.inlineLinkText, { color: theme.colors.primary }]}>
                Explore Setup Guard Alert
              </Text>
              <Ionicons name="arrow-forward" size={15} color={theme.colors.primary} />
            </Pressable>
          </Card>

          <Card style={{ gap: 8 }}>
            <View style={[styles.pillarIcon, { backgroundColor: theme.colors.warmSurface }]}>
              <Ionicons name="shield-checkmark-outline" size={19} color={theme.colors.amber} />
            </View>
            <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Safety Net</Text>
            <Text style={[styles.cardMeta, { color: theme.colors.textSecondary }]}>
              Watches wristband links, band/tag/laptop battery, and live SSH/CLI heartbeats so nothing silently drops.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/alerts/safety-net')}
              style={({ pressed }) => [styles.inlineLink, { opacity: pressed ? 0.7 : 1 }]}
            >
              <Text style={[styles.inlineLinkText, { color: theme.colors.primary }]}>
                View Safety Net details
              </Text>
              <Ionicons name="arrow-forward" size={15} color={theme.colors.primary} />
            </Pressable>
          </Card>
        </View>

        {/* Quick Actions 4-tile Grid (2x2 on narrow phones, 4-across on wider widths) */}
        <View style={{ gap: 10 }}>
          <Text style={[styles.sectionHeading, { color: theme.colors.text }]}>
            {tr('home.quickActions')}
          </Text>
          <View style={[styles.quickGrid, isCompactWidth && styles.quickGridCompact]}>
            {[
              { label: 'Pair Band', icon: 'bluetooth-outline' as const, route: '/(onboarding)/pair-band' },
              { label: 'New Session', icon: 'play-outline' as const, route: '/(tabs)/session' },
              { label: 'Activity Log', icon: 'time-outline' as const, route: '/(tabs)/log' },
              { label: 'Settings', icon: 'settings-outline' as const, route: '/(tabs)/settings' },
            ].map((item) => (
              <Pressable
                key={item.label}
                accessibilityRole="button"
                onPress={() => router.push(item.route as never)}
                style={({ pressed }) => [
                  styles.quickTile,
                  isCompactWidth && styles.quickTileCompact,
                  {
                    backgroundColor: pressed ? theme.colors.surfaceMuted : theme.colors.surface,
                    borderColor: theme.colors.border,
                  },
                  nativePressStyle(pressed),
                ]}
              >
                <Ionicons name={item.icon} size={20} color={theme.colors.primary} />
                <Text numberOfLines={1} style={[styles.quickTileText, { color: theme.colors.text }]}>
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </ScreenScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    padding: SPACING.md,
    gap: 16,
    paddingBottom: 28,
  },
  kicker: {
    fontFamily: FONTS.extrabold,
    fontSize: 11,
    letterSpacing: 0.9,
  },
  headline: {
    fontFamily: FONTS.extrabold,
    fontSize: 22,
  },
  protectionCard: {
    gap: 12,
  },
  protectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  shieldTile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  protectionTitle: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 16,
  },
  protectionSub: {
    color: 'rgba(255,255,255,0.86)',
    fontFamily: FONTS.regular,
    fontSize: 12,
  },
  powerBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardTitle: {
    fontFamily: FONTS.bold,
    fontSize: 16,
  },
  cardMeta: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 18,
  },
  modeIconTile: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  inlineLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: MIN_TOUCH_TARGET,
  },
  inlineLinkText: {
    fontFamily: FONTS.bold,
    fontSize: 13,
  },
  sectionHeading: {
    fontFamily: FONTS.bold,
    fontSize: 15,
  },
  viewAllBtn: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: 4,
    justifyContent: 'center',
  },
  gearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
  },
  gearIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gearName: {
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
  gearMeta: {
    fontFamily: FONTS.regular,
    fontSize: 11,
  },
  quickModePill: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: 14,
    borderRadius: RADII.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  quickModeText: {
    fontFamily: FONTS.semibold,
    fontSize: 13,
  },
  pillarIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  quickGridCompact: {
    flexWrap: 'wrap',
  },
  quickTile: {
    flex: 1,
    minHeight: 74,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    gap: 6,
  },
  quickTileCompact: {
    flexGrow: 1,
    flexBasis: '47%',
    minWidth: 130,
  },
  quickTileText: {
    fontFamily: FONTS.semibold,
    fontSize: 12,
    textAlign: 'center',
  },
});
