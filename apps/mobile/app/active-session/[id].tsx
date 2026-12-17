import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import type { ProximityState } from '@astewrist/core';
import { FONTS, RADII, SPACING, TYPE } from '../../src/theme/tokens';
import {
  ActionButton,
  AppHeader,
  Card,
  Countdown,
  HairlineDivider,
  HapticPulseBanner,
  ListRow,
  ScreenScrollView,
  SectionHeader,
  SessionProgress,
  StatusPill,
  ToastBanner,
  formatDuration,
  useAppTheme,
  useT,
  type PillVariant,
} from '../../src/components/ui';
import { GearIcon } from '../../src/components/GearIcons';
import { selectTopAlert, useAstewristStore } from '../../src/store/useAstewristStore';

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

  const session = useAstewristStore((s) => s.session);
  const tags = useAstewristStore((s) => s.tags);
  const alertOutputMode = useAstewristStore((s) => s.alertOutputMode);
  const topAlert = useAstewristStore(selectTopAlert);
  const pauseOrResume = useAstewristStore((s) => s.pauseOrResumeSession);
  const endSession = useAstewristStore((s) => s.endSession);
  const confirmTopAlert = useAstewristStore((s) => s.confirmTopAlert);
  const simulateWristbandTap = useAstewristStore((s) => s.simulateWristbandTap);
  const previewPattern = useAstewristStore((s) => s.previewPattern);
  const demoAdvanceEscalation = useAstewristStore((s) => s.demoAdvanceEscalation);
  const demoTriggerJobScenario = useAstewristStore((s) => s.demoTriggerJobScenario);

  const bandConnected = useAstewristStore((s) => s.band.connectionState === 'connected');
  const needsBand = alertOutputMode === 'wristband' && !bandConnected;
  const isWristbandMode = alertOutputMode === 'wristband' && bandConnected;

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
        <LinearGradient
          colors={theme.colors.heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.telemetryHero}
        >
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
        </LinearGradient>

        {config?.mode === 'build_ml_watch' && !activeJob && (
          <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
            Waiting for a paired laptop. Run your command with astewrist run.
          </Text>
        )}
        {/* Progress & Session Controls Card */}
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
                session.status === 'paused' ? 'play' :
                session.status === 'alerting' ? 'checkmark-outline' :
                session.status === 'completed' ? 'stats-chart-outline' : 'pause'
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
                label="Advance Alert"
                icon="pulse-outline"
                variant="secondary"
                compact
                style={styles.flexBtn}
                onPress={demoAdvanceEscalation}
              />
            )}
          </View>
        </Card>

        <ActionButton
          icon="book-outline"
          variant="secondary"
          label="Open Reviewer"
          onPress={() => router.push('/reviewer')}
        />

        {/* Alert Stages Escalation Card (Amber Haptic Highlight) */}
        <Card tone="warm" style={{ gap: 12 }}>
          <Text style={[TYPE.h3, { color: theme.colors.text }]}>
            {needsBand
              ? 'Session reminders'
              : isWristbandMode
                ? 'Escalating wrist alerts'
                : `Escalating ${tr(`output.${alertOutputMode}Short`).toLowerCase()} alerts`}
          </Text>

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
          </View>

          <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
            {needsBand
              ? tr('home.setupHint')
              : isWristbandMode
                ? 'You can also tap your Astewrist Band to confirm hands-free.'
                : alertOutputMode === 'earbuds_tone'
                  ? 'Earbuds toot cues escalate in pitch & speed until you confirm below.'
                  : alertOutputMode === 'phone_vibrate'
                    ? 'Phone vibration motor escalates across stages until you confirm below.'
                    : 'Phone vibration + earbud toot cues escalate together until you confirm below.'}
          </Text>

          <View style={styles.rowWrap}>
            <ActionButton
              label={confirmText}
              variant="amber"
              compact
              style={styles.flexBtn}
              onPress={() => confirmTopAlert('phone_ui')}
            />
            {isWristbandMode ? (
              <ActionButton
                label={tr('action.simulateTap')}
                variant="secondary"
                compact
                style={styles.flexBtn}
                onPress={simulateWristbandTap}
              />
            ) : (
              <ActionButton
                label="Replay Cue"
                icon={
                  alertOutputMode === 'phone_vibrate' ? 'phone-portrait-outline' : 'headset-outline'
                }
                variant="secondary"
                compact
                style={styles.flexBtn}
                onPress={() =>
                  void previewPattern(topAlert?.patternId ?? 'TIMER_JOB_WAKEUP', currentStage)
                }
              />
            )}
          </View>

          {session.lastConfirmationMessage ? (
            <ToastBanner message={session.lastConfirmationMessage} />
          ) : null}
        </Card>

        {/* Setup & Essentials Guard Mini List */}
        <View style={{ gap: 10 }}>
          <SectionHeader
            title="Setup & Essentials Guard"
            actionLabel="Alert details"
            onAction={() => router.push('/alerts/session-alert')}
          />
          <Card style={styles.groupedCard}>
            {!tags.length && <ListRow title={tr('home.noTags')} />}
            {tags.slice(0, 3).map((tag, idx) => (
              <React.Fragment key={tag.id}>
                {idx > 0 ? <HairlineDivider inset={48} /> : null}
                <ListRow
                  title={tag.name}
                  onPress={() => router.push(`/gear/${tag.id}` as never)}
                  showChevron
                  leading={
                    <View style={[styles.rowIcon, { backgroundColor: theme.colors.primarySoft }]}>
                      <GearIcon icon={tag.icon} size={17} color={theme.colors.primary} />
                    </View>
                  }
                  trailing={
                    <StatusPill
                      label={tr(`status.${tag.proximityState}`)}
                      variant={proximityVariant(tag.proximityState)}
                    />
                  }
                />
              </React.Fragment>
            ))}
          </Card>
        </View>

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
  groupedCard: {
    paddingVertical: 4,
    paddingHorizontal: 14,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
