import { useReviewerAccess } from '../../src/reviewer/ReviewerAccess';
import { InstallPrompt } from '../../src/components/InstallPrompt';
import { SessionReplaceModal } from '../../src/components/SessionReplaceModal';
import { Dashboard, Resume, useBriefClock, useResumeSummary } from '../../src/learning/Dashboard';
import { useJournalSelector } from '../../src/learning/Journal';
import { recommendNextActivity, type AvailableMinutes } from '../../src/learning/model';
import { useTabReady } from '../../src/components/TabLoading';
import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import type { SessionConfig, SessionMode } from '@astewrist/core';
import { FONTS, MIN_TOUCH_TARGET, RADII, SPACING, TYPE } from '../../src/theme/tokens';
import { nativePressStyle, webDataSet } from '../../src/theme/responsive';
import {
  ActionButton,
  AppHeader,
  Card,
  ChipButton,
  HapticPulseBanner,
  ScreenScrollView,
  SectionHeader,
  StatusPill,
  ToastBanner,
  formatDuration,
  useAppTheme,
  useDeviceFeedback,
  useT,
} from '../../src/components/ui';
import { SESSION_MODES } from '../../src/store/sessionModes';
import { getModeIconName } from '../../src/components/ModeIcons';
import { unlockEarbudAudio } from '../../src/services/audio-tones';
import { useAstewristStore } from '../../src/store/useAstewristStore';

const TIME_OPTIONS: readonly AvailableMinutes[] = [5, 10, 15, 30, 60];

function ActiveSessionHero() {
  const tr = useT();
  const router = useRouter();
  const locale = useAstewristStore((s) => s.locale);
  const id = useAstewristStore((s) => s.session.id);
  const status = useAstewristStore((s) => s.session.status);
  const config = useAstewristStore((s) => s.session.config);
  const activeJob = useAstewristStore((s) => s.session.activeJob);
  const elapsedSec = useAstewristStore((s) => s.session.elapsedSec);
  const remainingSec = useAstewristStore((s) => s.session.remainingSec);
  const breakSec = useAstewristStore((s) => s.session.breakSec);
  const blockSec = useAstewristStore((s) => s.session.blockSec);

  if (!id || !config || (status !== 'active' && status !== 'paused' && status !== 'alerting')) {
    return null;
  }

  const sessionProgressPct = activeJob
    ? activeJob.progressPct
    : Math.min(100, Math.round((elapsedSec / Math.max(1, config.durationMinutes * 60)) * 100));

  const activeCountdownSec = breakSec || blockSec || remainingSec;
  const activeTimerLabel = breakSec
    ? locale === 'fil'
      ? 'Pahinga sa Pomodoro'
      : 'Pomodoro break'
    : config.focusBlockMin
      ? 'Focus block'
      : locale === 'fil'
        ? 'Natitirang oras'
        : 'Time remaining';

  return (
    <View style={styles.activeHero}>
      <View style={styles.activeHeroTop}>
        <Text style={styles.activeHeroKicker}>{tr('home.activeSession')}</Text>
        <View style={styles.activeModeBadge}>
          <Ionicons name={getModeIconName(config.mode)} size={12} color="#FFFFFF" />
          <Text numberOfLines={1} style={styles.activeModeBadgeText}>
            {tr(`mode.${config.mode}`)}
            {status === 'paused'
              ? locale === 'fil'
                ? ' · Naka-pause'
                : ' · Paused'
              : status === 'alerting'
                ? locale === 'fil'
                  ? ' · Alerto'
                  : ' · Alerting'
                : ''}
          </Text>
        </View>
      </View>

      <Text accessibilityRole="header" numberOfLines={2} style={styles.activeHeroTitle}>
        {config.title}
      </Text>

      {activeJob ? (
        <View style={styles.activeJobRow}>
          <Text style={styles.activeBigStat}>{activeJob.progressPct}%</Text>
          <View style={{ flex: 1, minWidth: 0, alignItems: 'flex-end', gap: 2 }}>
            <Text numberOfLines={1} style={styles.activeSubStat}>
              {activeJob.hostName} · {activeJob.status.replace('_', ' ')}
            </Text>
            <Text numberOfLines={1} style={styles.activeSubStat}>
              $ {activeJob.command}
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.activeTimerRow}>
          <Text style={styles.activeBigTimer}>{formatDuration(activeCountdownSec)}</Text>
          <Text style={styles.activeSubStat}>{activeTimerLabel}</Text>
        </View>
      )}

      <View
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 100, now: sessionProgressPct }}
        style={styles.activeProgressTrack}
      >
        <View
          {...webDataSet({ motion: 'progress' })}
          style={[
            styles.activeProgressFill,
            {
              backgroundColor: activeJob?.status === 'crashed' ? '#FFA3AC' : '#8FFFE6',
              transform: [{ translateX: `${sessionProgressPct - 100}%` }],
            },
          ]}
        />
      </View>

      {status === 'alerting' ? (
        <ActionButton
          label={tr('home.openActiveSession')}
          icon="notifications-outline"
          variant="amber"
          onPress={() => router.push(`/active-session/${id}` as never)}
        />
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr('home.openActiveSession')}
          {...webDataSet({ glass: 'control' })}
          onPress={() => router.push(`/active-session/${id}` as never)}
          style={({ pressed }) => [
            styles.activeHeroBtn,
            { backgroundColor: pressed ? '#EAF2FF' : '#FFFFFF' },
            nativePressStyle(pressed),
          ]}
        >
          <Ionicons name="timer-outline" size={16} color="#075CD5" />
          <Text style={styles.activeHeroBtnText}>{tr('home.openActiveSession')}</Text>
        </Pressable>
      )}
    </View>
  );
}

function QuickFocusCard() {
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const welcomePreviewMinutes = useAstewristStore((s) => s.welcomePreviewMinutes);
  const startSession = useAstewristStore((s) => s.startSession);
  const endAndStartSession = useAstewristStore((s) => s.endAndStartSession);
  const prepareSession = useAstewristStore((s) => s.prepareSession);

  const quickMinutes = welcomePreviewMinutes ?? 25;
  const defaultName = tr('mode.deep_work');
  const [customName, setCustomName] = useState<string | null>(null);
  const [replaceOpen, setReplaceOpen] = useState(false);
  const [pendingConfig, setPendingConfig] = useState<SessionConfig | null>(null);
  const lastTapRef = useRef(0);

  const inputName = customName ?? defaultName;

  const buildConfig = (): SessionConfig => ({
    mode: 'deep_work',
    title: inputName.trim() || defaultName,
    durationMinutes: quickMinutes,
    eyeBreakIntervalMin: 20,
    hydrationIntervalMin: 45,
    silentOnly: true,
    leadStage1Min: quickMinutes <= 15 ? 5 : 10,
    leadStage2Min: quickMinutes <= 15 ? 2 : 5,
    leadStage3Min: 1,
  });

  const handleQuickStart = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 650) return;
    lastTapRef.current = now;

    const cfg = buildConfig();
    const current = useAstewristStore.getState().session;
    const isRunning =
      Boolean(current.id) &&
      (current.status === 'active' ||
        current.status === 'paused' ||
        current.status === 'alerting');

    if (isRunning) {
      setPendingConfig(cfg);
      setReplaceOpen(true);
      return;
    }

    void unlockEarbudAudio();
    const id = startSession(cfg);
    router.push(`/active-session/${id}` as never);
  };

  const handleCustomize = () => {
    const { title, durationMinutes } = buildConfig();
    prepareSession('deep_work', { title, durationMinutes });
    router.push('/(tabs)/session');
  };

  return (
    <>
      <Card style={styles.quickCard}>
        <View style={styles.quickHeaderRow}>
          <View style={styles.quickTitleGroup}>
            <View
              style={[styles.quickIconBadge, { backgroundColor: theme.colors.primarySoft }]}
            >
              <Ionicons name="flash-outline" size={17} color={theme.colors.primary} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[TYPE.h3, { color: theme.colors.text }]}>
                {tr('home.quickFocus')}
              </Text>
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr('home.customize')}
            onPress={handleCustomize}
            style={({ pressed }) => [
              styles.customizeLink,
              { opacity: pressed ? 0.7 : 1 },
              nativePressStyle(pressed),
            ]}
          >
            <Text style={[TYPE.h5, { color: theme.colors.actionText }]}>
              {tr('home.customize')}
            </Text>
            <Ionicons name="chevron-forward" size={14} color={theme.colors.actionText} />
          </Pressable>
        </View>

        <TextInput
          accessibilityLabel={tr('session.name')}
          value={inputName}
          onChangeText={setCustomName}
          placeholder={defaultName}
          placeholderTextColor={theme.colors.textMuted}
          maxLength={80}
          returnKeyType="done"
          onSubmitEditing={handleQuickStart}
          style={[
            styles.quickInput,
            {
              color: theme.colors.text,
              backgroundColor: theme.colors.canvas,
              borderColor: theme.colors.borderStrong,
            },
          ]}
        />

        <ActionButton
          label={`${tr('home.startFocusMin')} ${quickMinutes} min`}
          icon="play"
          onPress={handleQuickStart}
        />
      </Card>

      <SessionReplaceModal
        visible={replaceOpen}
        onReturnOrResume={() => {
          setReplaceOpen(false);
          setPendingConfig(null);
          const state = useAstewristStore.getState();
          if (state.session.status === 'paused') {
            state.pauseOrResumeSession();
          }
          if (state.session.id) {
            router.push(`/active-session/${state.session.id}` as never);
          }
        }}
        onEndAndStart={() => {
          const cfg = pendingConfig ?? buildConfig();
          setReplaceOpen(false);
          setPendingConfig(null);
          void unlockEarbudAudio();
          const id = endAndStartSession(cfg);
          router.push(`/active-session/${id}` as never);
        }}
        onCancel={() => {
          setReplaceOpen(false);
          setPendingConfig(null);
        }}
      />
    </>
  );
}

function RecommendedNextCard() {
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const { saved, examAttempt } = useResumeSummary();
  const marks = useJournalSelector((j) => j.marks);
  const custom = useJournalSelector((j) => j.custom);
  const deadlines = useJournalSelector((j) => j.deadlines);
  const runs = useJournalSelector((j) => j.runs);
  const results = useJournalSelector((j) => j.results);
  const fil = useAstewristStore((s) => s.locale === 'fil');
  const now = useBriefClock();
  const [selectedMin, setSelectedMin] = useState<AvailableMinutes | null>(null);

  const rec = useMemo(
    () => recommendNextActivity(
      { saved, examAttempt, marks, custom, deadlines, runs, results }, now, selectedMin, fil,
    ),
    [saved, examAttempt, marks, custom, deadlines, runs, results, now, selectedMin, fil],
  );

  return (
    <Card style={styles.nextCard}>
      <View style={styles.nextHeader}>
        <Text style={[TYPE.h3, { color: theme.colors.text, flex: 1 }]}>
          {tr('home.whatNext')}
        </Text>
        <StatusPill
          label={`${tr('quiz.estDuration')} ~${rec.estimatedMin} min`}
          variant="primary"
          icon="time-outline"
        />
      </View>

      <View style={styles.timePickerBlock}>
        <Text style={[TYPE.caption, { color: theme.colors.textSecondary }]}>
          {tr('home.timeAvailable')}
        </Text>
        <View style={styles.timeChipRow}>
          {TIME_OPTIONS.map((mins) => {
            const active = selectedMin === mins;
            return (
              <ChipButton
                key={mins}
                label={`${mins}m`}
                active={active}
                onPress={() => setSelectedMin(active ? null : mins)}
                style={styles.timeChip}
              />
            );
          })}
        </View>
      </View>

      <View
        style={[
          styles.recBody,
          {
            backgroundColor: theme.colors.canvas,
            borderColor: theme.colors.border,
          },
        ]}
      >
        <Text style={[TYPE.h4, { color: theme.colors.text }]}>{rec.title}</Text>
        <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>{rec.reason}</Text>
        <ActionButton
          label={rec.actionLabel}
          icon="arrow-forward"
          variant={rec.kind === 'retry_mistakes' || rec.kind === 'deadline_mistakes' ? 'primary' : 'secondary'}
          compact
          onPress={() => router.push(rec.route as never)}
        />
      </View>
    </Card>
  );
}

export default function HomeScreen() {
  useTabReady();
  const { status } = useReviewerAccess();
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();

  const locale = useAstewristStore((s) => s.locale);
  const protectionEnabled = useAstewristStore((s) => s.protectionEnabled);
  const restoreProtection = useAstewristStore((s) => s.restoreProtection);
  const restore = useDeviceFeedback();
  const isLapse = useAstewristStore((s) => s.safetyNet.status === 'lapse');
  const lapseIssueTitle = useAstewristStore((s) => s.safetyNet.issues[0]?.title ?? null);
  const sessionId = useAstewristStore((s) => s.session.id);
  const sessionStatus = useAstewristStore((s) => s.session.status);
  const sessionConfig = useAstewristStore((s) => s.session.config);
  const sessionHasJob = useAstewristStore((s) => Boolean(s.session.activeJob));
  const prepareSession = useAstewristStore((s) => s.prepareSession);
  const lastToast = useAstewristStore((s) => s.lastToastMessage);

  const isOff = !protectionEnabled;
  const hasActiveSession =
    Boolean(sessionId) &&
    Boolean(sessionConfig || sessionHasJob) &&
    (sessionStatus === 'active' || sessionStatus === 'paused' || sessionStatus === 'alerting');

  const handleQuickMode = (mode: SessionMode) => {
    prepareSession(mode);
    router.push('/(tabs)/session');
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader />
      <HapticPulseBanner />

      <ScreenScrollView tabScreen automaticallyAdjustKeyboardInsets contentContainerStyle={styles.content}>
        <Dashboard />
        <ToastBanner message={lastToast || null} />

        {(isOff || isLapse) && (
          <Card tone={isLapse ? 'danger' : 'warm'} style={{ gap: SPACING.sm }}>
            <View style={styles.protectionRow}>
              <Ionicons
                name={isLapse ? 'warning-outline' : 'shield-outline'}
                size={22}
                color={isLapse ? theme.colors.dangerText : theme.colors.warningText}
              />
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <Text style={[TYPE.h4, { color: theme.colors.text }]}>
                  {isLapse ? tr('home.protectionLapse') : tr('home.protectionOff')}
                </Text>
                <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
                  {isLapse
                    ? (lapseIssueTitle ??
                      (locale === 'fil'
                        ? 'Suriin ang koneksyon ng wristband o job heartbeat.'
                        : 'Check wristband link or job heartbeat status.'))
                    : locale === 'fil'
                      ? 'Ibalik ang proteksyon bago magsimula ng session.'
                      : 'Restore protection before starting a session.'}
                </Text>
              </View>
            </View>
            <View style={styles.bannerActions}>
              <ActionButton
                label={tr('home.restoreProtection')}
                variant="amber"
                compact
                style={{ flex: 1 }}
                onPress={() => restore.run(restoreProtection(), undefined, tr('pairBand.failed'))}
              />
              {isLapse && (
                <ActionButton
                  label="Safety Net"
                  variant="secondary"
                  icon="shield-checkmark-outline"
                  compact
                  style={{ flex: 1 }}
                  onPress={() => router.push('/alerts/safety-net')}
                />
              )}
            </View>
            <ToastBanner {...restore.notice} />
          </Card>
        )}

        {hasActiveSession ? <ActiveSessionHero /> : <QuickFocusCard />}

        {status === 'approved' && (
          <>
            <Resume />
            <RecommendedNextCard />
          </>
        )}

        {hasActiveSession ? <QuickFocusCard /> : null}

        {/* Quick Launch Horizontal Carousel */}
        <View style={{ gap: 12 }}>
          <SectionHeader title={tr('home.quickModes')} />
          <ScrollView
            {...webDataSet({ scroll: 'horizontal' })}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.carouselRow}
          >
            {SESSION_MODES.map((mode) => {
              const modeLabel =
                mode === 'lab_exam' ? tr('mode.lab_exam.homeLabel') : tr(`mode.${mode}`);
              return (
                <Pressable
                  key={mode}
                  {...webDataSet({ scrollItem: 'snap' })}
                  accessibilityRole="button"
                  accessibilityLabel={`${modeLabel} — ${tr(`mode.${mode}.desc`)}`}
                  onPress={() => handleQuickMode(mode)}
                  style={({ pressed }) => [
                    styles.modeTile,
                    {
                      backgroundColor: theme.colors.surface,
                      borderColor: theme.mode === 'dark' ? theme.colors.border : 'transparent',
                      borderWidth: 1,
                    },
                    nativePressStyle(pressed),
                  ]}
                >
                  <View style={[styles.modeTileIcon, { backgroundColor: theme.colors.primarySoft }]}>
                    <Ionicons name={getModeIconName(mode)} size={18} color={theme.colors.primary} />
                  </View>
                  <Text
                    numberOfLines={1}
                    style={[styles.modeTileTitle, { color: theme.colors.text }]}
                  >
                    {modeLabel}
                  </Text>
                  <Text
                    numberOfLines={2}
                    style={[styles.modeTileSub, { color: theme.colors.textSecondary }]}
                  >
                    {tr(`mode.${mode}.desc`)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {!hasActiveSession && !isLapse && <InstallPrompt />}
      </ScreenScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    paddingHorizontal: SPACING.md,
    paddingTop: 18,
    paddingBottom: 28,
    gap: 18,
  },
  protectionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  bannerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  activeHero: {
    backgroundColor: '#2857DB',
    borderRadius: RADII.lg,
    padding: 18,
    gap: 12,
  },
  activeHeroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  activeHeroKicker: {
    color: 'rgba(255,255,255,0.82)',
    fontFamily: FONTS.bold,
    fontSize: 11,
    letterSpacing: 0.6,
  },
  activeModeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(10, 18, 36, 0.36)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    flexShrink: 1,
  },
  activeModeBadgeText: {
    color: '#FFFFFF',
    fontFamily: FONTS.semibold,
    fontSize: 11,
  },
  activeHeroTitle: {
    color: '#FFFFFF',
    ...TYPE.h2,
  },
  activeTimerRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  activeBigTimer: {
    color: '#FFFFFF',
    fontFamily: FONTS.extrabold,
    fontVariant: ['tabular-nums'],
    fontSize: 30,
    lineHeight: 34,
  },
  activeJobRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  activeBigStat: {
    color: '#8FFFE6',
    fontFamily: FONTS.extrabold,
    fontVariant: ['tabular-nums'],
    fontSize: 28,
    lineHeight: 32,
  },
  activeSubStat: {
    color: 'rgba(255,255,255,0.88)',
    fontFamily: FONTS.medium,
    fontSize: 12,
  },
  activeProgressTrack: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  activeProgressFill: {
    height: '100%',
    borderRadius: 4,
  },
  activeHeroBtn: {
    minHeight: MIN_TOUCH_TARGET + 4,
    borderRadius: RADII.button,
    paddingHorizontal: 16,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  activeHeroBtnText: {
    color: '#075CD5',
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
  quickCard: {
    paddingTop: 10,
    gap: 10,
  },
  quickHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  quickTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  quickIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  customizeLink: {
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 6,
  },
  quickInput: {
    fontSize: 16,
    minHeight: 46,
    borderWidth: 1,
    borderRadius: RADII.button,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: FONTS.medium,
  },
  nextCard: {
    gap: 12,
  },
  nextHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  timePickerBlock: {
    gap: 8,
  },
  timeChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  timeChip: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  recBody: {
    gap: 8,
    padding: 12,
    borderRadius: RADII.button,
    borderWidth: 1,
  },
  carouselRow: {
    gap: 10,
    paddingRight: 4,
  },
  modeTile: {
    width: 156,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: RADII.card,
    padding: 14,
    gap: 8,
  },
  modeTileIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeTileTitle: {
    fontFamily: FONTS.bold,
    fontSize: 13.5,
  },
  modeTileSub: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    lineHeight: 15.5,
  },
});
