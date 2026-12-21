import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { DisclosureArrow, DisclosurePanel } from '../../src/components/Disclosure';
import { FONTS, MIN_TOUCH_TARGET, RADII, SPACING, TYPE } from '../../src/theme/tokens';
import { nativePressStyle } from '../../src/theme/responsive';
import {
  ActionButton,
  AppHeader,
  Card,
  Countdown,
  HairlineDivider,
  HapticPulseBanner,
  ScreenScrollView,
  SessionProgress,
  StatusPill,
  ToastBanner,
  formatDuration,
  useAppTheme,
  useT,
} from '../../src/components/ui';
import { selectTopAlert, useAstewristStore } from '../../src/store/useAstewristStore';

export default function ActiveSessionScreen() {
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();

  const session = useAstewristStore((s) => s.session);
  const alertOutputMode = useAstewristStore((s) => s.alertOutputMode);
  const demoModeEnabled = useAstewristStore((s) => s.demoModeEnabled);
  const topAlert = useAstewristStore(selectTopAlert);
  const pauseOrResume = useAstewristStore((s) => s.pauseOrResumeSession);
  const endSession = useAstewristStore((s) => s.endSession);
  const confirmTopAlert = useAstewristStore((s) => s.confirmTopAlert);
  const simulateWristbandTap = useAstewristStore((s) => s.simulateWristbandTap);
  const previewPattern = useAstewristStore((s) => s.previewPattern);
  const demoAdvanceEscalation = useAstewristStore((s) => s.demoAdvanceEscalation);
  const demoTriggerJobScenario = useAstewristStore((s) => s.demoTriggerJobScenario);

  const [simulatorOpen, setSimulatorOpen] = useState(false);

  const bandConnected = useAstewristStore((s) => s.band.connectionState === 'connected');
  const needsBand = alertOutputMode === 'wristband' && !bandConnected;
  const isWristbandMode = alertOutputMode === 'wristband' && bandConnected;

  const config = session.config;
  const activeJob = session.activeJob;
  const isAlerting = Boolean(topAlert) || session.status === 'alerting';
  const activeStage = isAlerting
    ? (topAlert?.stage ?? session.currentEscalationStage ?? 1)
    : null;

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

  const showTotalRemaining = Boolean(activeJob || session.breakSec || session.blockSec);

  const handleEndSession = () => {
    endSession();
    router.replace('/learning?page=stats');
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader title="Active Session" showBack />
      <HapticPulseBanner />

      <ScreenScrollView bottomSafeArea contentContainerStyle={styles.content}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
            <Text style={[TYPE.caption, { color: theme.colors.primary }]}>
              {config ? tr(`mode.${config.mode}`).toUpperCase() : ''}
            </Text>
            <Text style={[TYPE.h1, { color: theme.colors.text }]}>
              {config?.title ?? 'No Active Session'}
            </Text>
          </View>
          {session.status === 'paused' ? (
            <StatusPill label="Paused" variant="warning" />
          ) : activeJob && needsBand ? (
            <StatusPill label={tr('status.disconnected')} variant="warning" />
          ) : null}
        </View>

        {/* Live Telemetry Hero Card */}
        <View style={styles.telemetryHero}>
          {activeJob ? (
            <View style={{ gap: 12 }}>
              <View style={styles.cliBadgeRow}>
                <View style={styles.cliBadge}>
                  <Ionicons name="terminal" size={13} color="#FFFFFF" />
                  <Text numberOfLines={1} style={styles.cliBadgeText}>
                    {activeJob.hostName}
                  </Text>
                </View>
                {activeJob.laptopBatteryPct != null && (
                  <View style={styles.cliBadge}>
                    <Ionicons name="battery-half-outline" size={13} color="#FFFFFF" />
                    <Text style={styles.cliBadgeText}>Laptop {activeJob.laptopBatteryPct}%</Text>
                  </View>
                )}
              </View>
              <Text selectable style={styles.heroCmd} numberOfLines={3}>
                $ {activeJob.command}
              </Text>
              <View style={styles.rowBetween}>
                <Text style={styles.heroBigStat}>{activeJob.progressPct}%</Text>
                <View style={{ flex: 1, minWidth: 0, alignItems: 'flex-end', gap: 2 }}>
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
              <Text style={styles.heroTimerLabel}>
                {session.breakSec
                  ? 'Pomodoro break'
                  : config?.focusBlockMin
                    ? 'Focus block'
                    : 'Time remaining'}
              </Text>
              <Countdown
                seconds={session.breakSec || session.blockSec || session.remainingSec}
                color="#FFFFFF"
              />
              <Text style={[styles.heroSubStat, { textAlign: 'center' }]}>
                {needsBand
                  ? tr('home.noBand')
                  : isWristbandMode
                    ? config?.silentOnly
                      ? '100% silent haptics · Wristband active'
                      : 'Escalating wake-up active'
                    : `${tr(`output.${alertOutputMode}`)} active · No wristband required`}
              </Text>
            </View>
          )}
        </View>

        {config?.mode === 'build_ml_watch' && !activeJob && (
          <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
            Waiting for a paired laptop. Run your command with astewrist run.
          </Text>
        )}

        {/* Progress & Everyday Session Controls Card */}
        <Card style={{ gap: 14, borderRadius: RADII.button + SPACING.md }}>
          <View style={styles.rowBetween}>
            <View style={{ gap: 2 }}>
              <Text style={[TYPE.caption, { color: theme.colors.textMuted }]}>
                {showTotalRemaining ? 'Session remaining' : 'Elapsed'}
              </Text>
              <Text style={[styles.metricValue, { color: theme.colors.text }]}>
                {formatDuration(showTotalRemaining ? session.remainingSec : session.elapsedSec)}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 2 }}>
              <Text style={[TYPE.caption, { color: theme.colors.textMuted }]}>Progress</Text>
              <Text style={[styles.metricValue, { color: theme.colors.text }]}>{progressPct}%</Text>
            </View>
          </View>

          <SessionProgress
            percent={progressPct}
            crashed={activeJob?.status === 'crashed'}
          />

          <View style={styles.rowWrap}>
            <ActionButton
              label={
                session.status === 'completed'
                  ? 'Summary'
                  : session.status === 'alerting'
                    ? 'Confirm'
                    : session.status === 'paused'
                      ? 'Resume'
                      : 'Pause'
              }
              icon={
                session.status === 'paused'
                  ? 'play'
                  : session.status === 'alerting'
                    ? 'checkmark-outline'
                    : session.status === 'completed'
                      ? 'stats-chart-outline'
                      : 'pause'
              }
              compact
              style={styles.flexBtn}
              onPress={
                session.status === 'completed'
                  ? handleEndSession
                  : session.status === 'alerting'
                    ? () => confirmTopAlert('phone_ui')
                    : pauseOrResume
              }
            />
            <ActionButton
              icon="book-outline"
              variant="secondary"
              label="Open Reviewer"
              compact
              style={styles.flexBtn}
              onPress={() => router.navigate('/(tabs)/study')}
            />
          </View>
        </Card>

        {/* Alert Stages Escalation Card */}
        <Card tone={isAlerting ? 'warm' : 'default'} style={{ gap: 12 }}>
          <View style={styles.rowBetween}>
            <Text style={[TYPE.h3, { color: theme.colors.text, flex: 1 }]}>
              {needsBand
                ? 'Session reminders'
                : isWristbandMode
                  ? 'Escalating wrist alerts'
                  : `Escalating ${tr(`output.${alertOutputMode}Short`).toLowerCase()} alerts`}
            </Text>
            {isAlerting ? (
              <StatusPill
                label={
                  topAlert?.patternId === 'JOB_CRASH_ERROR'
                    ? 'Alert'
                    : `Stage ${activeStage} of 3`
                }
                variant={topAlert?.patternId === 'JOB_CRASH_ERROR' ? 'danger' : 'warning'}
              />
            ) : (
              <StatusPill label={tr('session.armed')} variant="primary" />
            )}
          </View>

          <View>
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
              const isTriggered =
                (row.stage === 1 && session.triggeredStage1) ||
                (row.stage === 2 && session.triggeredStage2) ||
                (row.stage === 3 && session.triggeredStage3);
              const isCurrent = isAlerting && activeStage === row.stage;
              const isPassed = isAlerting
                ? activeStage !== null && activeStage > row.stage
                : isTriggered;

              return (
                <View
                  key={row.stage}
                  style={[
                    styles.stageRow,
                    idx > 0 && {
                      borderTopWidth: 1,
                      borderTopColor: isAlerting ? theme.colors.warmBorder : theme.colors.border,
                    },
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
                    <StatusPill label="Current" variant="warning" />
                  ) : (
                    <Text style={[styles.upcomingText, { color: theme.colors.textMuted }]}>
                      {isPassed ? 'Passed' : 'Upcoming'}
                    </Text>
                  )}
                </View>
              );
            })}
          </View>

          <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
            {needsBand
              ? tr('home.setupHint')
              : isWristbandMode
                ? 'Tap your Astewrist Band or confirm here when an alert fires.'
                : alertOutputMode === 'earbuds_tone'
                  ? 'Earbud chimes escalate automatically when a lead milestone is reached.'
                  : alertOutputMode === 'phone_vibrate'
                    ? 'Phone vibration escalates automatically when a lead milestone is reached.'
                    : 'Phone vibration and earbud chimes escalate together when a milestone fires.'}
          </Text>

          {isAlerting ? (
            <ActionButton
              label={confirmText}
              variant="amber"
              icon="checkmark-circle-outline"
              onPress={() => confirmTopAlert('phone_ui')}
            />
          ) : null}

          {session.lastConfirmationMessage ? (
            <ToastBanner message={session.lastConfirmationMessage} />
          ) : null}
        </Card>

        {/* Collapsible Simulator Controls (Capstone Demo Mode Only) */}
        {demoModeEnabled ? (
          <Card style={styles.simulatorCard}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tr('session.simulatorControls')}
              accessibilityState={{ expanded: simulatorOpen }}
              aria-expanded={simulatorOpen}
              onPress={() => setSimulatorOpen((open) => !open)}
              style={({ pressed }) => [
                styles.simulatorTrigger,
                pressed && { opacity: 0.78 },
                nativePressStyle(pressed),
              ]}
            >
              <View
                style={[
                  styles.simulatorIconWrap,
                  { backgroundColor: theme.colors.surfaceMuted },
                ]}
              >
                <Ionicons name="flask-outline" size={17} color={theme.colors.actionText} />
              </View>
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <Text style={[TYPE.h4, { color: theme.colors.text }]}>
                  {tr('session.simulatorControls')}
                </Text>
                <Text numberOfLines={1} style={[TYPE.bodyS, { color: theme.colors.textMuted }]}>
                  {tr('settings.demoTitle')}
                </Text>
              </View>
              <DisclosureArrow
                expanded={simulatorOpen}
                size={18}
                color={theme.colors.textMuted}
              />
            </Pressable>

            <DisclosurePanel expanded={simulatorOpen}>
              <View style={styles.simulatorBody}>
                <HairlineDivider />
                <View style={styles.rowWrap}>
                  <ActionButton
                    label="Advance Alert"
                    icon="pulse-outline"
                    variant="secondary"
                    compact
                    style={styles.flexBtn}
                    onPress={demoAdvanceEscalation}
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
                  ) : null}
                  {bandConnected ? (
                    <ActionButton
                      label={tr('action.simulateTap')}
                      icon="hand-left-outline"
                      variant="secondary"
                      compact
                      style={styles.flexBtn}
                      onPress={simulateWristbandTap}
                    />
                  ) : null}
                  <ActionButton
                    label="Replay Cue"
                    icon={
                      alertOutputMode === 'phone_vibrate'
                        ? 'phone-portrait-outline'
                        : alertOutputMode === 'wristband'
                          ? 'watch-outline'
                          : 'headset-outline'
                    }
                    variant="secondary"
                    compact
                    style={styles.flexBtn}
                    onPress={() =>
                      void previewPattern(
                        topAlert?.patternId ?? 'TIMER_JOB_WAKEUP',
                        activeStage ?? 1,
                      )
                    }
                  />
                </View>
              </View>
            </DisclosurePanel>
          </Card>
        ) : null}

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
    paddingHorizontal: SPACING.md,
    paddingTop: 18,
    paddingBottom: 32,
    gap: 18,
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
  telemetryHero: {
    backgroundColor: '#2857DB',
    borderRadius: RADII.lg,
    padding: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  cliBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(10, 18, 36, 0.42)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  cliBadgeText: {
    color: '#FFFFFF',
    fontFamily: FONTS.semibold,
    fontSize: 11,
  },
  heroCmd: {
    color: '#FFFFFF',
    fontFamily: FONTS.mono,
    fontSize: 13,
    lineHeight: 19,
  },
  heroBigStat: {
    color: '#8FFFE6',
    fontVariant: ['tabular-nums'],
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
    color: '#FFFFFF',
    ...TYPE.h4,
  },
  metricValue: {
    fontVariant: ['tabular-nums'],
    fontFamily: FONTS.bold,
    fontSize: 18,
  },
  stageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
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
  simulatorCard: {
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  simulatorTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: MIN_TOUCH_TARGET,
  },
  simulatorIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  simulatorBody: {
    paddingTop: 12,
    gap: 12,
  },
});
