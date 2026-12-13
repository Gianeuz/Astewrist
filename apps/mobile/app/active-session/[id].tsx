import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import type { ProximityState } from '@pabantay/core';
import { FONTS, MIN_TOUCH_TARGET, RADII, SPACING } from '../../src/theme/tokens';
import { useResponsiveLayout } from '../../src/theme/responsive';
import {
  ActionButton,
  AppHeader,
  Card,
  HapticPulseBanner,
  ScreenScrollView,
  StatusPill,
  ToastBanner,
  formatDuration,
  useAppTheme,
  useT,
  type PillVariant,
} from '../../src/components/ui';
import { GearIcon } from '../../src/components/GearIcons';
import { selectTopAlert, usePabantayStore } from '../../src/store/usePabantayStore';

function proximityVariant(state: ProximityState): PillVariant {
  switch (state) {
    case 'near':
      return 'success';
    case 'drifting':
      return 'warning';
    default:
      return 'danger';
  }
}

export default function ActiveSessionScreen() {
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const { isCompactWidth } = useResponsiveLayout();

  const session = usePabantayStore((s) => s.session);
  const tags = usePabantayStore((s) => s.tags);
  const topAlert = usePabantayStore(selectTopAlert);
  const pauseOrResume = usePabantayStore((s) => s.pauseOrResumeSession);
  const endSession = usePabantayStore((s) => s.endSession);
  const confirmTopAlert = usePabantayStore((s) => s.confirmTopAlert);
  const simulateWristbandTap = usePabantayStore((s) => s.simulateWristbandTap);
  const demoAdvanceEscalation = usePabantayStore((s) => s.demoAdvanceEscalation);
  const demoTriggerJobScenario = usePabantayStore((s) => s.demoTriggerJobScenario);

  const config = session.config;
  const activeJob = session.activeJob;
  const currentStage = topAlert?.stage ?? session.currentEscalationStage ?? 1;

  const progressPct = activeJob
    ? activeJob.progressPct
    : config
      ? Math.min(100, Math.round((session.elapsedSec / Math.max(1, config.durationMinutes * 60)) * 100))
      : 0;

  const confirmText =
    topAlert?.confirmLabel ??
    (config?.mode === 'hackathon_overnight'
      ? tr('action.imAwake')
      : config?.mode === 'build_ml_watch'
        ? tr('action.checkingError')
        : tr('action.breakTaken'));

  const handleEndSession = () => {
    endSession();
    router.replace('/(tabs)/home');
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader showBack />
      <HapticPulseBanner />

      <ScreenScrollView bottomSafeArea contentContainerStyle={styles.content}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Text style={[styles.kicker, { color: theme.colors.primary }]}>
              ACTIVE SESSION · {(config?.mode ?? 'deep_work').replace('_', ' ').toUpperCase()}
            </Text>
            <Text style={[styles.title, { color: theme.colors.text }]}>
              {config?.title ?? 'No Active Session'}
            </Text>
          </View>
          <StatusPill
            label={session.status === 'paused' ? 'Paused' : tr('status.protected')}
            variant={session.status === 'paused' ? 'warning' : 'success'}
          />
        </View>

        {/* Live Telemetry Visual Card */}
        <LinearGradient
          colors={theme.colors.heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.telemetryHero}
        >
          {activeJob ? (
            <View style={{ gap: 10 }}>
              <View style={styles.cliBadgeRow}>
                <View style={styles.cliBadge}>
                  <Ionicons name="terminal" size={14} color="#FFFFFF" />
                  <Text numberOfLines={1} style={styles.cliBadgeText}>
                    {activeJob.hostName}
                  </Text>
                </View>
                <View style={styles.cliBadge}>
                  <Ionicons name="battery-half-outline" size={14} color="#FFFFFF" />
                  <Text style={styles.cliBadgeText}>
                    Laptop {activeJob.laptopBatteryPct ?? 62}%
                  </Text>
                </View>
              </View>
              <Text selectable style={styles.heroCmd} numberOfLines={3}>
                $ {activeJob.command}
              </Text>
              <View style={styles.rowBetween}>
                <Text style={styles.heroBigStat}>{activeJob.progressPct}%</Text>
                <View style={{ flex: 1, minWidth: 0, alignItems: 'flex-end' }}>
                  <Text numberOfLines={1} style={styles.heroSubStat}>
                    Status: {activeJob.status.replace('_', ' ')}
                  </Text>
                  <Text
                    selectable
                    numberOfLines={2}
                    style={[styles.heroSubStat, { textAlign: 'right' }]}
                  >
                    {activeJob.errorSummary ?? 'Heartbeat healthy (15s)'}
                  </Text>
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.timerHeroBody}>
              <Text style={styles.heroTimerLabel}>TIME REMAINING</Text>
              <Text
                style={[styles.heroTimerValue, isCompactWidth && styles.heroTimerValueCompact]}
              >
                {formatDuration(session.remainingSec)}
              </Text>
              <Text style={[styles.heroSubStat, { textAlign: 'center' }]}>
                {config?.silentOnly ? '100% silent haptics · Wristband active' : 'Escalating wake-up active'}
              </Text>
            </View>
          )}
        </LinearGradient>

        {/* Progress Card */}
        <Card style={{ gap: 10 }}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={[styles.kicker, { color: theme.colors.textMuted }]}>REMAINING</Text>
              <Text style={[styles.metricValue, { color: theme.colors.text }]}>
                {formatDuration(session.remainingSec)}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.kicker, { color: theme.colors.textMuted }]}>PROGRESS</Text>
              <Text style={[styles.metricValue, { color: theme.colors.text }]}>{progressPct}%</Text>
            </View>
          </View>

          <View style={[styles.progressTrack, { backgroundColor: theme.colors.surfaceMuted }]}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.max(8, progressPct)}%`,
                  backgroundColor:
                    activeJob?.status === 'crashed' ? theme.colors.danger : theme.colors.amber,
                },
              ]}
            />
          </View>

          <View style={styles.rowWrap}>
            <ActionButton
              label={session.status === 'paused' ? 'Resume' : 'Pause'}
              icon={session.status === 'paused' ? 'play-outline' : 'pause-outline'}
              variant="secondary"
              compact
              style={styles.flexBtn}
              onPress={pauseOrResume}
            />
            {activeJob ? (
              <ActionButton
                label="Simulate OOM"
                icon="bug-outline"
                variant="danger"
                compact
                style={styles.flexBtn}
                onPress={() => demoTriggerJobScenario('oom')}
              />
            ) : (
              <ActionButton
                label="Advance Alert Stage"
                icon="pulse-outline"
                variant="secondary"
                compact
                style={styles.flexBtn}
                onPress={demoAdvanceEscalation}
              />
            )}
          </View>
        </Card>

        {/* Alert Stages Escalation Card (Pagising pp. 31-32 faithful design) */}
        <Card tone="warm" style={{ gap: 12 }}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Alert stages</Text>

          {[
            {
              stage: 1 as const,
              label: `${config?.leadStage1Min ?? 10} min · Gentle pulse`,
            },
            {
              stage: 2 as const,
              label: `${config?.leadStage2Min ?? 5} min · Stronger pulse`,
            },
            {
              stage: 3 as const,
              label: `${config?.leadStage3Min ?? 1} min · Strong continuous vibration`,
            },
          ].map((row, idx) => {
            const isCurrent = currentStage === row.stage;
            const isPassed = currentStage > row.stage;
            return (
              <View
                key={row.stage}
                style={[
                  styles.stageRow,
                  idx > 0 && { borderTopWidth: 1, borderTopColor: theme.colors.warmBorder },
                ]}
              >
                <Text
                  style={[
                    styles.stageText,
                    {
                      color: theme.colors.text,
                      fontFamily: isCurrent ? FONTS.bold : FONTS.medium,
                    },
                  ]}
                >
                  {row.label}
                </Text>
                {isCurrent ? (
                  <StatusPill label="Current" variant="success" />
                ) : (
                  <Text style={[styles.upcomingText, { color: theme.colors.textMuted }]}>
                    {isPassed ? 'Passed' : 'Upcoming'}
                  </Text>
                )}
              </View>
            );
          })}

          <Text style={[styles.helper, { color: theme.colors.textSecondary }]}>
            You can also tap your Pabantay Band to confirm hands-free.
          </Text>

          <View style={styles.rowWrap}>
            <ActionButton
              label={confirmText}
              variant="amber"
              compact
              style={styles.flexBtn}
              onPress={() => confirmTopAlert('phone_ui')}
            />
            <ActionButton
              label={tr('action.simulateTap')}
              variant="secondary"
              compact
              style={styles.flexBtn}
              onPress={simulateWristbandTap}
            />
          </View>

          {session.lastConfirmationMessage ? (
            <ToastBanner message={session.lastConfirmationMessage} />
          ) : null}
        </Card>

        {/* Setup & Essentials Guard Mini Card */}
        <Card style={{ gap: 10 }}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Setup & Essentials Guard
          </Text>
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
              <GearIcon icon={tag.icon} size={17} color={theme.colors.primary} />
              <Text numberOfLines={1} style={[styles.gearName, { color: theme.colors.text }]}>
                {tag.name}
              </Text>
              <StatusPill
                label={tr(`status.${tag.proximityState}`)}
                variant={proximityVariant(tag.proximityState)}
              />
            </Pressable>
          ))}
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/alerts/session-alert')}
            style={({ pressed }) => [styles.inlineLink, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Text style={[styles.inlineLinkText, { color: theme.colors.primary }]}>
              Open alert details
            </Text>
            <Ionicons name="arrow-forward" size={15} color={theme.colors.primary} />
          </Pressable>
        </Card>

        <ActionButton
          label={tr('action.endSession')}
          variant="danger"
          icon="stop-circle-outline"
          onPress={handleEndSession}
        />
      </ScreenScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    padding: SPACING.md,
    gap: 16,
    paddingBottom: 32,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  flexBtn: {
    flexGrow: 1,
    flexBasis: '46%',
    minWidth: 136,
  },
  cliBadgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  kicker: {
    fontFamily: FONTS.extrabold,
    fontSize: 11,
    letterSpacing: 0.9,
  },
  title: {
    fontFamily: FONTS.extrabold,
    fontSize: 20,
  },
  telemetryHero: {
    borderRadius: 22,
    padding: 18,
  },
  cliBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(8, 20, 27, 0.36)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  cliBadgeText: {
    color: '#FFFFFF',
    fontFamily: FONTS.mono,
    fontSize: 11,
  },
  heroCmd: {
    color: '#FFFFFF',
    fontFamily: FONTS.mono,
    fontSize: 13,
    lineHeight: 19,
  },
  heroBigStat: {
    color: '#FEEE95',
    fontFamily: FONTS.extrabold,
    fontSize: 32,
  },
  heroSubStat: {
    color: 'rgba(255,255,255,0.88)',
    fontFamily: FONTS.medium,
    fontSize: 12,
  },
  timerHeroBody: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  heroTimerLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontFamily: FONTS.bold,
    fontSize: 11,
    letterSpacing: 1,
  },
  heroTimerValue: {
    color: '#FFFFFF',
    fontFamily: FONTS.mono,
    fontSize: 38,
  },
  heroTimerValueCompact: {
    fontSize: 32,
  },
  metricValue: {
    fontFamily: FONTS.bold,
    fontSize: 18,
    marginTop: 2,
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
  sectionTitle: {
    fontFamily: FONTS.bold,
    fontSize: 15,
  },
  stageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    gap: 8,
  },
  stageText: {
    fontSize: 13,
    flex: 1,
  },
  upcomingText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
  },
  helper: {
    fontFamily: FONTS.regular,
    fontSize: 12,
  },
  gearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: MIN_TOUCH_TARGET,
    paddingTop: 10,
  },
  gearName: {
    fontFamily: FONTS.semibold,
    fontSize: 14,
    flex: 1,
    minWidth: 0,
  },
  inlineLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: MIN_TOUCH_TARGET,
    marginTop: 2,
  },
  inlineLinkText: {
    fontFamily: FONTS.bold,
    fontSize: 13,
  },
});
