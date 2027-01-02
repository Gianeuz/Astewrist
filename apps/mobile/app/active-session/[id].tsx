import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppIcon, type AppIconName } from '../../src/components/icons';
import { useJournalSelector } from '../../src/learning/Journal';
import { CompletionMark, useEndAlert } from '../../src/learning/SessionCompletion';
import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { getNextScheduledAlert, type ScheduledAlertInfo } from '@astewrist/core';
import { DisclosureArrow, DisclosurePanel } from '../../src/components/Disclosure';
import { SeatmateReactionCard } from '../../src/components/seatmate/SeatmateReactionCard';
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
  useDeviceFeedback,
  useT,
} from '../../src/components/ui';
import { useEffectiveAlertOutput, type AlertOutputCopy } from '../../src/services/alertOutput';
import { selectTopAlert, useAstewristStore } from '../../src/store/useAstewristStore';

function formatClockTime(ms: number): string {
  const d = new Date(ms);
  const h24 = d.getHours();
  const mins = String(d.getMinutes()).padStart(2, '0');
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return `${h12}:${mins} ${period}`;
}

function isNextLocalDay(nowMs: number, targetMs: number): boolean {
  const now = new Date(nowMs);
  const target = new Date(targetMs);
  return (
    now.getFullYear() !== target.getFullYear() ||
    now.getMonth() !== target.getMonth() ||
    now.getDate() !== target.getDate()
  );
}

function formatNextAlertSummary(
  next: ScheduledAlertInfo,
  locale: 'en' | 'fil',
  tr: (key: string) => string,
): string | null {
  if (next.kind === 'none' || next.atMs === null) return null;
  const fil = locale === 'fil';
  const timeStr = `${formatClockTime(next.atMs)}${
    next.crossesMidnight ? ` (${tr('overnight.tomorrow')})` : ''
  }`;
  switch (next.kind) {
    case 'wake':
      return `${tr('overnight.wakeAt')} ${timeStr}`;
    case 'checkin':
      return fil ? `Check-in nang ${timeStr}` : `Check-in at ${timeStr}`;
    case 'lead':
      return fil
        ? `Stage ${next.stage ?? 1} nang ${timeStr}`
        : `Stage ${next.stage ?? 1} at ${timeStr}`;
    case 'break':
      return fil ? `Break nang ${timeStr}` : `Break at ${timeStr}`;
    case 'focus':
      return fil ? `Focus block nang ${timeStr}` : `Focus block at ${timeStr}`;
    case 'complete':
      return fil ? `Matatapos nang ${timeStr}` : `Ends at ${timeStr}`;
    default:
      return null;
  }
}

// Isolated leaf subscriber for the ticking countdown, job telemetry, and live next-alert time.
function ActiveSessionHero({ alertOut }: { alertOut: AlertOutputCopy }) {
  const tr = useT();
  const locale = useAstewristStore((s) => s.locale);
  const session = useAstewristStore((s) => s.session);
  const [pausedClockMs, setPausedClockMs] = useState(() => Date.now());

  useEffect(() => {
    if (session.status !== 'paused') return;
    setPausedClockMs(Date.now());
    const interval = setInterval(() => {
      setPausedClockMs(Date.now());
    }, 30_000);
    return () => clearInterval(interval);
  }, [session.status]);

  const config = session.config;
  const activeJob = session.activeJob;
  const nowMs = session.status === 'paused' ? pausedClockMs : Date.now();
  const nextAlert = getNextScheduledAlert(session, nowMs);
  const nextAlertText = formatNextAlertSummary(nextAlert, locale, tr);

  return (
    <View style={styles.telemetryHero}>
      {activeJob ? (
        <View style={{ gap: 12 }}>
          <View style={styles.cliBadgeRow}>
            <View style={styles.cliBadge}>
              <AppIcon name="terminal" size={13} color="#FFFFFF" />
              <Text numberOfLines={1} style={styles.cliBadgeText}>
                {activeJob.hostName}
              </Text>
            </View>
            {activeJob.laptopBatteryPct != null && (
              <View style={styles.cliBadge}>
                <AppIcon name="battery-half-outline" size={13} color="#FFFFFF" />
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
          <Text style={styles.heroSubStat}>{alertOut.activeStatus}</Text>
          {nextAlertText ? (
            <View style={styles.nextAlertPill}>
              <AppIcon name="notifications-outline" size={13} color="#8FFFE6" />
              <Text style={styles.nextAlertText}>
                {tr('overnight.nextAlert')}: {nextAlertText}
              </Text>
            </View>
          ) : null}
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
          <Text style={[styles.heroSubStat, { textAlign: 'center' }]}>{alertOut.activeStatus}</Text>
          {nextAlertText ? (
            <View style={styles.nextAlertPill}>
              <AppIcon name="alarm-outline" size={13} color="#8FFFE6" />
              <Text style={styles.nextAlertText}>
                {tr('overnight.nextAlert')}: {nextAlertText}
              </Text>
            </View>
          ) : null}
          {alertOut.warningText ? (
            <Text style={[styles.heroWarningText, { textAlign: 'center' }]}>
              {alertOut.warningText}
            </Text>
          ) : null}
        </View>
      )}
    </View>
  );
}

// Isolated leaf subscriber for elapsed/remaining metrics & progress bar.
function ActiveSessionProgressCard() {
  const theme = useAppTheme();
  const router = useRouter();
  const session = useAstewristStore((s) => s.session);
  const pauseOrResume = useAstewristStore((s) => s.pauseOrResumeSession);
  const confirmTopAlert = useAstewristStore((s) => s.confirmTopAlert);

  const config = session.config;
  const activeJob = session.activeJob;
  const progressPct = activeJob
    ? activeJob.progressPct
    : config
      ? Math.min(
          100,
          Math.round((session.elapsedSec / Math.max(1, config.durationMinutes * 60)) * 100),
        )
      : 0;
  const showTotalRemaining = Boolean(activeJob || session.breakSec || session.blockSec);

  return (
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

      <SessionProgress percent={progressPct} crashed={activeJob?.status === 'crashed'} />

      <View style={styles.rowWrap}>
        <ActionButton
          label={
            session.status === 'alerting'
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
                : 'pause'
          }
          compact
          style={styles.flexBtn}
          onPress={
            session.status === 'alerting' ? () => confirmTopAlert('phone_ui') : pauseOrResume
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
  );
}

// Static subscriber (does NOT subscribe to remainingSec/elapsedSec).
function ActiveSessionEscalationCard({ alertOut }: { alertOut: AlertOutputCopy }) {
  const theme = useAppTheme();
  const tr = useT();
  const locale = useAstewristStore((s) => s.locale);
  const config = useAstewristStore((s) => s.session.config);
  const sessionStatus = useAstewristStore((s) => s.session.status);
  const currentEscalationStage = useAstewristStore((s) => s.session.currentEscalationStage);
  const triggeredStage1 = useAstewristStore((s) => s.session.triggeredStage1);
  const triggeredStage2 = useAstewristStore((s) => s.session.triggeredStage2);
  const triggeredStage3 = useAstewristStore((s) => s.session.triggeredStage3);
  const targetEndAtMs = useAstewristStore((s) => s.session.targetEndAtMs);
  const pausedAtMs = useAstewristStore((s) => s.session.pausedAtMs);
  const lastConfirmationMessage = useAstewristStore((s) => s.session.lastConfirmationMessage);
  const topAlert = useAstewristStore(selectTopAlert);
  const confirmTopAlert = useAstewristStore((s) => s.confirmTopAlert);

  const isPowerNap =
    config?.mode === 'hackathon_overnight' && config.overnightPreset === 'power_nap';
  const [pausedClockMs, setPausedClockMs] = useState(() => Date.now());

  useEffect(() => {
    if (!isPowerNap || sessionStatus !== 'paused') return;
    setPausedClockMs(Date.now());
    const interval = setInterval(() => {
      setPausedClockMs(Date.now());
    }, 30_000);
    return () => clearInterval(interval);
  }, [isPowerNap, sessionStatus]);

  const isAlerting = Boolean(topAlert) || sessionStatus === 'alerting';
  const activeStage = isAlerting ? (topAlert?.stage ?? currentEscalationStage ?? 1) : null;
  const fil = locale === 'fil';

  const confirmText =
    topAlert?.confirmLabel ??
    (config?.mode === 'hackathon_overnight'
      ? tr('action.imAwake')
      : config?.mode === 'build_ml_watch'
        ? tr('action.checkingError')
        : tr('action.breakTaken'));

  const nowMs = sessionStatus === 'paused' ? pausedClockMs : Date.now();
  const projectedWakeAtMs =
    targetEndAtMs !== null
      ? pausedAtMs !== null
        ? targetEndAtMs + Math.max(0, nowMs - pausedAtMs)
        : targetEndAtMs
      : null;
  const wakeCrossesMidnight =
    projectedWakeAtMs !== null ? isNextLocalDay(nowMs, projectedWakeAtMs) : false;

  const stageRows = isPowerNap
    ? [
        {
          stage: 1 as const,
          label: fil ? 'Sa oras ng gising · Mahinang pulso' : 'At wake · Gentle pulse',
          triggered: false,
        },
        {
          stage: 2 as const,
          label: fil ? '+30s pagkatapos · Mas malakas na pulso' : '+30s · Stronger pulse',
          triggered: false,
        },
        {
          stage: 3 as const,
          label: fil
            ? '+60s pagkatapos · Tuloy-tuloy na vibration'
            : '+60s · Strong continuous vibration',
          triggered: false,
        },
      ]
    : [
        {
          stage: 1 as const,
          label: `${config?.leadStage1Min ?? 10} min · Gentle pulse`,
          triggered: triggeredStage1,
        },
        {
          stage: 2 as const,
          label: `${config?.leadStage2Min ?? 5} min · Stronger pulse`,
          triggered: triggeredStage2,
        },
        {
          stage: 3 as const,
          label: `${config?.leadStage3Min ?? 1} min · Strong continuous vibration`,
          triggered: triggeredStage3,
        },
      ];

  return (
    <Card tone={isAlerting ? 'warm' : 'default'} style={{ gap: 12 }}>
      <View style={styles.rowBetween}>
        <Text style={[TYPE.h3, { color: theme.colors.text, flex: 1 }]}>
          {alertOut.escalationHeading}
        </Text>
        {isAlerting ? (
          <StatusPill
            label={
              topAlert?.patternId === 'JOB_CRASH_ERROR' ? 'Alert' : `Stage ${activeStage} of 3`
            }
            variant={topAlert?.patternId === 'JOB_CRASH_ERROR' ? 'danger' : 'warning'}
          />
        ) : (
          <StatusPill label={tr('session.armed')} variant="primary" />
        )}
      </View>

      {isPowerNap ? (
        <View
          style={[
            styles.napWakeBox,
            {
              backgroundColor: theme.colors.primarySoft,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <View style={styles.napWakeTitleRow}>
            <AppIcon name="alarm-outline" size={16} color={theme.colors.primary} />
            <Text style={[TYPE.h4, { color: theme.colors.text, flex: 1 }]}>
              {projectedWakeAtMs !== null
                ? `${tr('overnight.wakeAt')} ${formatClockTime(projectedWakeAtMs)}${
                    wakeCrossesMidnight ? ` · ${tr('overnight.tomorrow')}` : ''
                  }`
                : tr('overnight.powerNap')}
            </Text>
          </View>
          <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
            {tr('overnight.noAlertsBeforeWake')}
          </Text>
        </View>
      ) : null}

      <View>
        {stageRows.map((row, idx) => {
          const isCurrent = isAlerting && activeStage === row.stage;
          const isPassed = isAlerting
            ? activeStage !== null && activeStage > row.stage
            : row.triggered;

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

      {!isPowerNap ? (
        <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
          {alertOut.escalationBody}
        </Text>
      ) : null}

      {alertOut.warningText ? (
        <Text style={[TYPE.bodyS, { color: theme.colors.warningText }]}>
          {alertOut.warningText}
        </Text>
      ) : null}

      {isAlerting ? (
        <ActionButton
          label={confirmText}
          variant="amber"
          icon="checkmark-circle-outline"
          onPress={() => confirmTopAlert('phone_ui')}
        />
      ) : null}

      <ToastBanner message={lastConfirmationMessage || null} />
    </Card>
  );
}

// Static subscriber for collapsible Capstone Simulator Controls.
function ActiveSessionSimulatorCard({ alertOut }: { alertOut: AlertOutputCopy }) {
  const theme = useAppTheme();
  const tr = useT();
  const [simulatorOpen, setSimulatorOpen] = useState(false);

  const demoModeEnabled = useAstewristStore((s) => s.demoModeEnabled);
  const bandConnected = useAstewristStore((s) => s.band.connectionState === 'connected');
  const hasActiveJob = useAstewristStore((s) => Boolean(s.session.activeJob));
  const currentEscalationStage = useAstewristStore((s) => s.session.currentEscalationStage);
  const topAlert = useAstewristStore(selectTopAlert);
  const simulateWristbandTap = useAstewristStore((s) => s.simulateWristbandTap);
  const previewPattern = useAstewristStore((s) => s.previewPattern);
  const feedback = useDeviceFeedback();
  const demoAdvanceEscalation = useAstewristStore((s) => s.demoAdvanceEscalation);
  const demoTriggerJobScenario = useAstewristStore((s) => s.demoTriggerJobScenario);

  if (!demoModeEnabled) return null;

  const activeStage = topAlert?.stage ?? currentEscalationStage ?? 1;
  const replayIcon: AppIconName =
    alertOut.resolved.effectiveChannel === 'phone_vibrate'
      ? 'phone-portrait-outline'
      : alertOut.resolved.effectiveChannel === 'wristband'
        ? 'watch-outline'
        : alertOut.resolved.effectiveChannel === 'visual_only'
          ? 'eye-outline'
          : 'headset-outline';

  return (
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
        <View style={[styles.simulatorIconWrap, { backgroundColor: theme.colors.surfaceMuted }]}>
          <AppIcon name="flask-outline" size={17} color={theme.colors.actionText} />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text style={[TYPE.h4, { color: theme.colors.text }]}>
            {tr('session.simulatorControls')}
          </Text>
          <Text numberOfLines={1} style={[TYPE.bodyS, { color: theme.colors.textMuted }]}>
            {tr('settings.demoTitle')}
          </Text>
        </View>
        <DisclosureArrow expanded={simulatorOpen} size={18} color={theme.colors.textMuted} />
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
            {hasActiveJob ? (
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
              icon={replayIcon}
              variant="secondary"
              compact
              style={styles.flexBtn}
              onPress={() =>
                feedback.run(previewPattern(topAlert?.patternId ?? 'TIMER_JOB_WAKEUP', activeStage))
              }
            />
          </View>
          <ToastBanner {...feedback.notice} />
        </View>
      </DisclosurePanel>
    </Card>
  );
}

function SessionSummary({
  id,
  animate,
  fromStudy,
}: {
  id: string;
  animate: boolean;
  fromStudy: boolean;
}) {
  const { colors } = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const run = useJournalSelector((data) => data.runs.find((entry) => entry.id === id));
  const current = useAstewristStore((s) =>
    s.session.id === id && s.session.status === 'completed' ? s.session : null,
  );
  const acknowledge = useEndAlert(id);
  const title = run?.title ?? current?.config?.title;
  const seconds = run?.seconds ?? current?.elapsedSec;
  const completed = run?.completed ?? !!current;
  const heading = tr(completed ? 'session.complete' : 'session.ended');
  const timed =
    current?.config?.mode === 'hackathon_overnight' || current?.config?.mode === 'build_ml_watch';
  return (
    <View style={[styles.root, { backgroundColor: colors.canvas }]}>
      <AppHeader title={tr('session.summaryTitle')} showBack />
      <ScreenScrollView bottomSafeArea contentContainerStyle={[styles.content, { flexGrow: 1 }]}>
        {seconds !== undefined ? (
          <View
            style={[styles.telemetryHero, { alignItems: 'center', gap: 12, paddingVertical: 28 }]}
          >
            {completed ? (
              <CompletionMark animate={animate} size={46} color="#8FFFE6" announcement={heading} />
            ) : (
              <AppIcon name="stop-circle-outline" size={42} color="#FFFFFF" />
            )}
            <Text style={[TYPE.h4, { color: '#FFFFFF' }]}>{heading}</Text>
            <Text style={[TYPE.h1, { color: '#FFFFFF', textAlign: 'center' }]}>{title}</Text>
            <View style={{ alignItems: 'center', gap: 4 }}>
              <Text style={styles.heroBigStat}>
                {seconds % 60 ? formatDuration(seconds) : seconds / 60 + ' min'}
              </Text>
              <Text style={styles.heroSubStat}>
                {tr(timed ? 'session.elapsed' : 'session.focusedTime')}
              </Text>
            </View>
          </View>
        ) : (
          <Text style={[TYPE.h3, { color: colors.text }]}>{tr('session.unavailable')}</Text>
        )}
        {seconds !== undefined && (
          <SeatmateReactionCard
            cacheKey={`session:${id}`}
            kind="session_reaction"
            event={{
              id,
              title: title ?? 'Focus session',
              mode: current?.config?.mode,
              minutes: Math.max(0, Math.round(seconds / 60)),
              completed,
            }}
          />
        )}
        {acknowledge && (
          <ActionButton label={tr('session.done')} icon="checkmark-outline" onPress={acknowledge} />
        )}
        <View style={{ flex: 1 }} />
        {fromStudy && router.canGoBack() && (
          <ActionButton
            label={tr('session.backStudy')}
            icon="book-outline"
            onPress={() => router.back()}
          />
        )}
        <ActionButton
          label={tr('session.new')}
          variant={fromStudy || acknowledge ? 'secondary' : 'primary'}
          icon="timer-outline"
          onPress={() => router.navigate('/(tabs)/session')}
        />
        <ActionButton
          label={tr('session.stats')}
          variant="secondary"
          icon="stats-chart-outline"
          onPress={() => router.push('/learning?page=stats')}
        />
      </ScreenScrollView>
    </View>
  );
}

export default function ActiveSessionScreen() {
  const { id, from } = useLocalSearchParams<{ id: string; from?: string }>();
  const focused = useIsFocused();
  const live = useAstewristStore(
    (s) =>
      s.session.id === id &&
      (s.session.status === 'active' ||
        s.session.status === 'paused' ||
        s.session.status === 'alerting'),
  );
  const wasLive = React.useRef(live);
  useEffect(() => {
    wasLive.current = live;
  }, [live]);
  if (!live)
    return (
      <SessionSummary
        key={id}
        id={id}
        animate={focused && wasLive.current}
        fromStudy={from === 'study'}
      />
    );
  return <LiveSession id={id} />;
}

function LiveSession({ id }: { id: string }) {
  const theme = useAppTheme();
  const tr = useT();
  const config = useAstewristStore((s) => s.session.config);
  const sessionStatus = useAstewristStore((s) => s.session.status);
  const hasActiveJob = useAstewristStore((s) => Boolean(s.session.activeJob));
  const alertOutputMode = useAstewristStore((s) => s.alertOutputMode);
  const bandConnected = useAstewristStore((s) => s.band.connectionState === 'connected');
  const endSession = useAstewristStore((s) => s.endSession);

  const alertOut = useEffectiveAlertOutput(config?.mode, config?.silentOnly);
  const needsBand = alertOutputMode === 'wristband' && !bandConnected;

  const handleEndSession = () => {
    if (useAstewristStore.getState().session.id === id) endSession();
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
          {sessionStatus === 'paused' ? (
            <StatusPill label="Paused" variant="warning" />
          ) : hasActiveJob && needsBand ? (
            <StatusPill label={tr('status.disconnected')} variant="warning" />
          ) : null}
        </View>

        {Platform.OS === 'web' &&
          (config?.mode === 'build_ml_watch' ||
            (config?.mode === 'hackathon_overnight' && config.overnightPreset === 'power_nap')) && (
            <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
              Keep this tab visible and the screen awake. Your browser may suspend alerts in the
              background or when locked. Set a backup alarm.
            </Text>
          )}
        {/* Isolated Live Telemetry & Countdown Hero Card */}
        <ActiveSessionHero alertOut={alertOut} />

        {config?.mode === 'build_ml_watch' && !hasActiveJob && (
          <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
            Waiting for a paired laptop. Run your command with astewrist run.
          </Text>
        )}

        {/* Isolated Progress & Everyday Session Controls Card */}
        <ActiveSessionProgressCard />

        {/* Alert Stages / Power Nap Wake-Time Escalation Card */}
        <ActiveSessionEscalationCard alertOut={alertOut} />

        {/* Collapsible Simulator Controls (Capstone Demo Mode Only) */}
        <ActiveSessionSimulatorCard alertOut={alertOut} />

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
  heroWarningText: {
    color: '#FFE3B8',
    fontFamily: FONTS.medium,
    fontSize: 11.5,
    lineHeight: 16,
  },
  nextAlertPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    backgroundColor: 'rgba(10, 18, 36, 0.34)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADII.pill,
    marginTop: 4,
  },
  nextAlertText: {
    color: '#FFFFFF',
    fontFamily: FONTS.semibold,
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
  napWakeBox: {
    borderRadius: RADII.button,
    borderWidth: 1,
    padding: 12,
    gap: 4,
  },
  napWakeTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
