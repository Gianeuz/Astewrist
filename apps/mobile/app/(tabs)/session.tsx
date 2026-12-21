import { DisclosureArrow, DisclosurePanel } from '../../src/components/Disclosure';
import { useTabReady } from '../../src/components/TabLoading';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { BackgroundSoundSchema, type BackgroundSound } from '@astewrist/core';
import { FONTS, MIN_TOUCH_TARGET, RADII, SPACING, TYPE } from '../../src/theme/tokens';
import { nativePressStyle, webDataSet } from '../../src/theme/responsive';
import { DURATION_OPTIONS, SESSION_MODES, type SelectableMode } from '../../src/sessionModes';
import {
  ActionButton,
  AppHeader,
  Card,
  ChipButton,
  HairlineDivider,
  HapticPulseBanner,
  ScreenScrollView,
  SegmentedControl,
  formatDuration,
  useAppTheme,
  useT,
} from '../../src/components/ui';
import { getModeIconName } from '../../src/components/ModeIcons';
import { unlockEarbudAudio } from '../../src/services/audio-tones';
import { useAstewristStore } from '../../src/store/useAstewristStore';

function ChoiceHeading({
  title,
  expanded,
  toggle,
}: {
  title: string;
  expanded: boolean;
  toggle: () => void;
}) {
  const { colors } = useAppTheme();
  const label = expanded ? 'Show less' : 'Show more';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label + ' · ' + title}
      accessibilityState={{ expanded }}
      aria-expanded={expanded}
      onPress={toggle}
      style={({ pressed }) => [
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 5,
          minHeight: MIN_TOUCH_TARGET,
          opacity: pressed ? 0.7 : 1,
        },
        nativePressStyle(pressed),
      ]}
    >
      <Text style={[TYPE.bodyM, { color: colors.text, flex: 1 }]}>{title}</Text>
      <Text style={[TYPE.bodyS, { color: colors.focusRing }]}>{label}</Text>
      <DisclosureArrow expanded={expanded} size={15} color={colors.focusRing} />
    </Pressable>
  );
}

const DEFAULT_MINUTES: Record<SelectableMode, number> = {
  deep_work: 50,
  lab_exam: 90,
  hackathon_overnight: 25,
  build_ml_watch: 120,
};

const QUICK_NAME_SUGGESTIONS: Record<SelectableMode, readonly string[]> = {
  deep_work: ['Lecture review', 'Coding sprint', 'Problem set'],
  lab_exam: ['Quiz practice', 'Lab exam', 'Timed drill'],
  hackathon_overnight: ['Overnight build', 'Power nap', 'Thesis sprint'],
  build_ml_watch: ['Model training', 'Build & test', 'Deploy check'],
};

export default function StartSessionTab() {
  useTabReady();
  const preset = useAstewristStore((s) => s.sessionPreset);
  // A fresh quick-mode tap resets the form even when the same mode is chosen twice.
  return <SessionForm key={preset.revision} initialMode={preset.mode} />;
}

function SessionForm({ initialMode }: { initialMode: SelectableMode }) {
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const session = useAstewristStore((s) => s.session);
  const pauseOrResume = useAstewristStore((s) => s.pauseOrResumeSession);
  const startSession = useAstewristStore((s) => s.startSession);

  const [mode, setMode] = useState<SelectableMode>(initialMode);
  const [title, setTitle] = useState('');
  const sessionName = title.trim();
  const [durationMinutes, setDurationMinutes] = useState(DEFAULT_MINUTES[initialMode]);
  const [leadPreset, setLeadPreset] = useState<'standard' | 'tight'>(
    initialMode === 'hackathon_overnight' ? 'tight' : 'standard',
  );
  const [watchedCmd, setWatchedCmd] = useState('python train.py --epochs 50');

  const [optionsOpen, setOptionsOpen] = useState(false);
  const [focus, setFocus] = useState(0);
  const [rest, setRest] = useState(5);
  const [check, setCheck] = useState(10);
  const [sound, setSound] = useState<'Off' | BackgroundSound>('Off');
  const [moreFocus, setMoreFocus] = useState(false);
  const [moreSounds, setMoreSounds] = useState(false);

  const hasActiveSession =
    Boolean(session.id) &&
    (session.status === 'active' || session.status === 'paused' || session.status === 'alerting');

  const activeProgressPct = session.activeJob
    ? session.activeJob.progressPct
    : session.config
      ? Math.min(
          100,
          Math.round((session.elapsedSec / Math.max(1, session.config.durationMinutes * 60)) * 100),
        )
      : 0;

  const focusChoices = moreFocus
    ? [0, 5, 10, 15]
    : [0, 15, 25, [0, 15, 25].includes(focus) ? 40 : focus];
  // Keep the three noise colors together and avoid a stretched final button.
  const sounds = BackgroundSoundSchema.options;
  const firstSounds: ('Off' | BackgroundSound)[] = moreSounds
    ? ['Off', ...sounds.slice(0, 3)]
    : ['Off', 'Rain', sound === 'Off' || sound === 'Rain' ? 'Ocean' : sound];

  const soundRow = (row: ('Off' | BackgroundSound)[]) => (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {row.map((v) => (
        <ActionButton
          key={v}
          compact
          label={v}
          style={{ flex: 1, minWidth: 0, paddingHorizontal: 2 }}
          variant={sound === v ? 'primary' : 'secondary'}
          onPress={() => setSound(v)}
        />
      ))}
    </View>
  );

  const breaks = focus ? Math.floor((durationMinutes - 1) / focus) : 0;
  const selectFocus = (minutes: number) => {
    setFocus(minutes);
    if (minutes > durationMinutes) {
      const target = DURATION_OPTIONS.find(({ value }) => Number(value) >= minutes);
      setDurationMinutes(Number(target?.value ?? minutes));
    }
  };

  const minuteButtons = (values: number[], current: number, set: (v: number) => void) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {values.map((n) => (
        <ActionButton
          compact
          key={n}
          label={n ? n + 'm' : 'Off'}
          style={{ flexGrow: 1, flexBasis: '21%', paddingHorizontal: 6 }}
          variant={current === n ? 'primary' : 'secondary'}
          onPress={() => set(n)}
        />
      ))}
    </View>
  );

  const options = (label: string, values: number[], current: number, set: (v: number) => void) => (
    <View style={{ gap: 8 }}>
      <Text style={[TYPE.bodyM, { color: theme.colors.text }]}>{label}</Text>
      {minuteButtons(values, current, set)}
    </View>
  );

  const leadSummary = leadPreset === 'tight' ? '5-2-1m' : '10-5-1m';
  const optionsSummary = (() => {
    const parts: string[] = [];
    if (mode === 'deep_work') {
      parts.push(`Pomodoro: ${focus ? `${focus}m/${rest}m` : 'Off'}`);
    } else if (mode === 'hackathon_overnight') {
      parts.push(`Check-in: ${check ? `${check}m` : 'Off'}`);
    }
    if (mode === 'lab_exam') {
      parts.push('Silent');
    } else {
      parts.push(`Sound: ${sound}`);
    }
    parts.push(`Lead: ${leadSummary}`);
    return parts.join(' · ');
  })();

  const handleModeChange = (next: SelectableMode) => {
    setMode(next);
    setDurationMinutes(DEFAULT_MINUTES[next]);
    if (next === 'deep_work' && focus > DEFAULT_MINUTES[next]) setFocus(0);
    setLeadPreset(next === 'hackathon_overnight' ? 'tight' : 'standard');
  };

  const handleStart = () => {
    if (!sessionName) return;
    void unlockEarbudAudio();
    const id = startSession({
      mode,
      title: sessionName,
      focusBlockMin: mode === 'deep_work' && focus ? focus : undefined,
      breakMin: mode === 'deep_work' && focus ? rest : undefined,
      checkInMin: mode === 'hackathon_overnight' && check ? check : undefined,
      sound: mode !== 'lab_exam' && sound !== 'Off' ? sound : undefined,
      durationMinutes,
      eyeBreakIntervalMin: 20,
      hydrationIntervalMin: 45,
      silentOnly: mode === 'lab_exam' || mode === 'deep_work',
      leadStage1Min: leadPreset === 'tight' ? 5 : 10,
      leadStage2Min: leadPreset === 'tight' ? 2 : 5,
      leadStage3Min: 1,
      hardCutoffLabel: mode === 'hackathon_overnight' ? '3:00 AM hard sleep cutoff' : undefined,
      watchedCommand: mode === 'build_ml_watch' ? watchedCmd : undefined,
    });
    setTitle('');
    router.push(`/active-session/${id}` as never);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: theme.colors.canvas }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <AppHeader title={tr('tabs.sessionShort')} />
      <HapticPulseBanner />

      <ScreenScrollView tabScreen contentContainerStyle={styles.content}>
        {/* Active Session Top Summary Card */}
        {hasActiveSession && session.config ? (
          <View style={styles.activeHeroCard}>
            <View style={styles.activeHeroHeader}>
              <View style={styles.activeHeroLabelRow}>
                <Ionicons name="timer-outline" size={14} color="rgba(255, 255, 255, 0.9)" />
                <Text style={styles.activeHeroKicker}>{tr('session.activeNow')}</Text>
              </View>
              <View
                style={[
                  styles.activeHeroBadge,
                  session.status === 'alerting' && styles.activeHeroBadgeAlert,
                ]}
              >
                <Text
                  style={[
                    styles.activeHeroBadgeText,
                    session.status === 'alerting' && styles.activeHeroBadgeTextAlert,
                  ]}
                >
                  {session.status === 'paused'
                    ? 'Paused'
                    : session.status === 'alerting'
                      ? 'Alert'
                      : tr(`mode.${session.config.mode}`)}
                </Text>
              </View>
            </View>

            <View style={{ gap: 4 }}>
              <Text numberOfLines={2} style={styles.activeHeroTitle}>
                {session.config.title}
              </Text>
              {session.activeJob ? (
                <View style={styles.activeStatRow}>
                  <Text style={styles.activeHeroMetric}>{session.activeJob.progressPct}%</Text>
                  <Text numberOfLines={1} style={styles.activeHeroSub}>
                    {session.activeJob.hostName} · {session.activeJob.status.replace('_', ' ')}
                  </Text>
                </View>
              ) : (
                <View style={styles.activeStatRow}>
                  <Text accessibilityRole="timer" style={styles.activeHeroMetric}>
                    {formatDuration(session.breakSec || session.blockSec || session.remainingSec)}
                  </Text>
                  <Text numberOfLines={1} style={styles.activeHeroSub}>
                    {session.breakSec
                      ? 'Pomodoro break'
                      : session.config.focusBlockMin
                        ? `Focus block · ${formatDuration(session.remainingSec)} left`
                        : 'remaining'}
                  </Text>
                </View>
              )}
            </View>

            <View
              accessibilityRole="progressbar"
              accessibilityValue={{ min: 0, max: 100, now: activeProgressPct }}
              style={styles.activeProgressTrack}
            >
              <View
                {...webDataSet({ motion: 'progress' })}
                style={[
                  styles.activeProgressFill,
                  {
                    backgroundColor:
                      session.activeJob?.status === 'crashed' ? '#FFA3AC' : '#8FFFE6',
                    transform: [{ translateX: `${activeProgressPct - 100}%` }],
                  },
                ]}
              />
            </View>

            <View style={styles.activeActionsRow}>
              <Pressable
                {...webDataSet({ glass: 'control' })}
                accessibilityRole="button"
                accessibilityLabel={tr('home.openActiveSession')}
                onPress={() => router.push(`/active-session/${session.id}` as never)}
                style={({ pressed }) => [
                  styles.activePrimaryBtn,
                  { backgroundColor: pressed ? 'rgba(255, 255, 255, 0.88)' : '#FFFFFF' },
                  nativePressStyle(pressed),
                ]}
              >
                <Ionicons name="open-outline" size={16} color="#102653" />
                <Text numberOfLines={1} style={styles.activePrimaryBtnText}>
                  {tr('home.openActiveSession')}
                </Text>
              </Pressable>

              <Pressable
                {...webDataSet({ glass: 'control' })}
                accessibilityRole="button"
                accessibilityLabel={
                  session.status === 'paused'
                    ? tr('landing.resume')
                    : session.status === 'alerting'
                      ? 'View alert'
                      : tr('landing.pause')
                }
                onPress={
                  session.status === 'alerting'
                    ? () => router.push('/alerts/session-alert')
                    : pauseOrResume
                }
                style={({ pressed }) => [
                  styles.activeSecondaryBtn,
                  {
                    backgroundColor: pressed
                      ? 'rgba(10, 18, 36, 0.48)'
                      : 'rgba(10, 18, 36, 0.32)',
                  },
                  nativePressStyle(pressed),
                ]}
              >
                <Ionicons
                  name={
                    session.status === 'paused'
                      ? 'play'
                      : session.status === 'alerting'
                        ? 'notifications-outline'
                        : 'pause'
                  }
                  size={16}
                  color="#FFFFFF"
                />
                <Text numberOfLines={1} style={styles.activeSecondaryBtnText}>
                  {session.status === 'paused'
                    ? tr('landing.resume')
                    : session.status === 'alerting'
                      ? 'Alert'
                      : tr('landing.pause')}
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {/* Form Heading */}
        <View style={{ gap: 4 }}>
          <Text
            accessibilityRole="header"
            style={[hasActiveSession ? TYPE.h3 : TYPE.h1, { color: theme.colors.text }]}
          >
            {hasActiveSession ? tr('session.startAnother') : tr('session.heading')}
          </Text>
          <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
            {tr('session.instructions')}
          </Text>
        </View>

        {/* Step 1: Session Mode (2x2 Grid) */}
        <View style={{ gap: 8 }}>
          <Text style={[TYPE.h4, { color: theme.colors.text }]}>{tr('session.mode')}</Text>
          <View style={styles.modeGrid}>
            {SESSION_MODES.map((m) => {
              const active = mode === m;
              return (
                <Pressable
                  key={m}
                  accessibilityRole="radio"
                  aria-checked={active}
                  onPress={() => handleModeChange(m)}
                  style={({ pressed }) => [
                    styles.modeCard,
                    {
                      backgroundColor: active
                        ? theme.colors.primarySoft
                        : theme.mode === 'dark'
                          ? theme.colors.surface
                          : theme.colors.canvas,
                      borderColor: active ? theme.colors.primary : theme.colors.borderStrong,
                      borderWidth: active ? 1.5 : 1,
                    },
                    nativePressStyle(pressed),
                  ]}
                >
                  <View style={styles.modeCardTop}>
                    <View
                      style={[
                        styles.modeIconWrap,
                        {
                          backgroundColor: active
                            ? theme.colors.primary
                            : theme.colors.surfaceMuted,
                        },
                      ]}
                    >
                      <Ionicons
                        name={getModeIconName(m)}
                        size={17}
                        color={active ? '#FFFFFF' : theme.colors.primary}
                      />
                    </View>
                    {active ? (
                      <View
                        style={[styles.selectedCheck, { backgroundColor: theme.colors.primary }]}
                      >
                        <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                      </View>
                    ) : null}
                  </View>
                  <Text style={[styles.modeTitle, { color: theme.colors.text }]}>
                    {tr(`mode.${m}`)}
                  </Text>
                  <Text
                    style={[
                      styles.modeDesc,
                      { color: active ? theme.colors.actionText : theme.colors.textSecondary },
                    ]}
                  >
                    {tr(`mode.${m}.desc`)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Step 2: Target Duration */}
        <View style={{ gap: 8 }}>
          <Text style={[TYPE.h4, { color: theme.colors.text }]}>{tr('session.duration')}</Text>
          <SegmentedControl
            value={String(durationMinutes)}
            onChange={(val) => {
              const minutes = Number(val);
              setDurationMinutes(minutes);
              if (mode === 'deep_work' && focus > minutes) setFocus(minutes);
            }}
            options={DURATION_OPTIONS}
          />
        </View>

        {/* Step 3: Session Name + Quick-Fill Suggestion Chips */}
        <View style={{ gap: 8 }}>
          <Text style={[TYPE.h4, { color: theme.colors.text }]}>{tr('session.name')}</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            accessibilityLabel={tr('session.name')}
            placeholder={tr('session.namePlaceholder')}
            placeholderTextColor={theme.colors.textMuted}
            returnKeyType="done"
            style={[
              styles.input,
              {
                color: theme.colors.text,
                backgroundColor:
                  theme.mode === 'dark' ? theme.colors.surface : theme.colors.canvas,
                borderColor: theme.colors.borderStrong,
              },
            ]}
          />
          <View style={{ gap: 6 }}>
            <Text style={[TYPE.bodyS, { color: theme.colors.textMuted }]}>
              {tr('session.quickNames')}
            </Text>
            <View style={styles.chipRow}>
              {QUICK_NAME_SUGGESTIONS[mode].map((suggestion) => (
                <ChipButton
                  key={suggestion}
                  label={suggestion}
                  active={sessionName === suggestion}
                  onPress={() => setTitle(suggestion)}
                />
              ))}
            </View>
          </View>
        </View>

        {/* Step 4: CLI / Webhook Command Box (Build mode only) */}
        {mode === 'build_ml_watch' ? (
          <Card animateIn style={{ gap: 8 }}>
            <Text style={[TYPE.h4, { color: theme.colors.text }]}>
              CLI / Webhook command to watch
            </Text>
            <View
              style={[
                styles.codeBox,
                {
                  backgroundColor: theme.colors.codeSurface,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.codePrefix,
                  {
                    color:
                      theme.mode === 'dark' ? theme.colors.amber : theme.colors.primaryPressed,
                  },
                ]}
              >
                $ astewrist run
              </Text>
              <TextInput
                value={watchedCmd}
                onChangeText={setWatchedCmd}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="done"
                placeholder="python train.py --epochs 50"
                placeholderTextColor={theme.colors.textSecondary}
                style={[styles.codeInput, { color: theme.colors.text }]}
              />
            </View>
            <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
              Alerts on finishing, exit 0, CUDA OOM crash (triple pulse), or lost SSH heartbeat.
            </Text>
          </Card>
        ) : null}

        {/* Step 5: Collapsible Focus & Alert Options Card */}
        <Card style={styles.optionsCard}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr('session.options')}
            accessibilityState={{ expanded: optionsOpen }}
            aria-expanded={optionsOpen}
            onPress={() => setOptionsOpen((open) => !open)}
            style={({ pressed }) => [
              styles.optionsTrigger,
              pressed && { opacity: 0.78 },
              nativePressStyle(pressed),
            ]}
          >
            <View
              style={[
                styles.optionsIconWrap,
                { backgroundColor: theme.colors.primarySoft },
              ]}
            >
              <Ionicons name="options-outline" size={18} color={theme.colors.primary} />
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Text style={[TYPE.h4, { color: theme.colors.text }]}>{tr('session.options')}</Text>
              <Text numberOfLines={1} style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
                {optionsSummary}
              </Text>
            </View>
            <DisclosureArrow expanded={optionsOpen} size={18} color={theme.colors.textMuted} />
          </Pressable>

          <DisclosurePanel expanded={optionsOpen}>
            <View style={styles.optionsBody}>
              <HairlineDivider />

              {mode === 'deep_work' ? (
                <View style={{ gap: 12 }}>
                  <View style={{ gap: 6 }}>
                    <ChoiceHeading
                      title="Pomodoro · focus block"
                      expanded={moreFocus}
                      toggle={() => setMoreFocus((open) => !open)}
                    />
                    {minuteButtons(focusChoices, focus, selectFocus)}
                    {moreFocus ? (
                      <View style={{ paddingTop: 2 }}>
                        {minuteButtons([25, 30, 40, 45, 50, 60, 75, 90], focus, selectFocus)}
                      </View>
                    ) : null}
                  </View>
                  {!!focus && (
                    <>
                      {options('Rest between blocks', [3, 5, 10, 15], rest, setRest)}
                      <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
                        {breaks
                          ? `${breaks} break${breaks === 1 ? '' : 's'} · ${durationMinutes + breaks * rest} min including rests`
                          : `One ${durationMinutes} min block · Increase target duration to add breaks`}
                      </Text>
                    </>
                  )}
                </View>
              ) : null}

              {mode === 'hackathon_overnight'
                ? options('Check in every', [0, 5, 10, 15], check, setCheck)
                : null}

              {mode !== 'lab_exam' ? (
                <View style={{ gap: 6 }}>
                  <ChoiceHeading
                    title="Background sound"
                    expanded={moreSounds}
                    toggle={() => setMoreSounds((open) => !open)}
                  />
                  {soundRow(firstSounds)}
                  {moreSounds ? (
                    <View style={{ gap: 6, paddingTop: 2 }}>
                      {soundRow(sounds.slice(3, 6))}
                      {soundRow(sounds.slice(6))}
                    </View>
                  ) : null}
                </View>
              ) : null}

              <View style={{ gap: 8 }}>
                <Text style={[TYPE.bodyM, { color: theme.colors.text }]}>
                  {tr('session.lead')}
                </Text>
                <SegmentedControl
                  value={leadPreset}
                  onChange={setLeadPreset}
                  options={[
                    { value: 'standard', label: '10m · 5m · 1m' },
                    { value: 'tight', label: '5m · 2m · 1m' },
                  ]}
                />
              </View>
            </View>
          </DisclosurePanel>
        </Card>

        {/* Step 6: Clean Summary + Primary Start Session CTA */}
        <View style={{ gap: 10 }}>
          <Card tone="tinted" style={styles.summaryRow}>
            <Ionicons name={getModeIconName(mode)} size={18} color={theme.colors.primary} />
            <Text numberOfLines={2} style={[styles.summaryText, { color: theme.colors.text }]}>
              {sessionName || tr(`mode.${mode}`)} · {durationMinutes} min · {optionsSummary}
            </Text>
          </Card>

          <ActionButton
            label={tr('action.startSession')}
            icon="play"
            disabled={!sessionName}
            onPress={handleStart}
          />
        </View>
      </ScreenScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    paddingHorizontal: SPACING.md,
    paddingTop: 18,
    paddingBottom: 32,
    gap: 16,
  },
  activeHeroCard: {
    backgroundColor: '#2857DB',
    borderRadius: RADII.lg,
    padding: 18,
    gap: 12,
    overflow: 'hidden',
  },
  activeHeroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  activeHeroLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  activeHeroKicker: {
    color: 'rgba(255, 255, 255, 0.88)',
    fontFamily: FONTS.bold,
    fontSize: 11,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  activeHeroBadge: {
    backgroundColor: 'rgba(10, 18, 36, 0.34)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  activeHeroBadgeAlert: {
    backgroundColor: '#FE9E38',
  },
  activeHeroBadgeText: {
    color: '#FFFFFF',
    fontFamily: FONTS.semibold,
    fontSize: 11,
  },
  activeHeroBadgeTextAlert: {
    color: '#1F2024',
  },
  activeHeroTitle: {
    color: '#FFFFFF',
    ...TYPE.h2,
  },
  activeStatRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: 8,
  },
  activeHeroMetric: {
    color: '#8FFFE6',
    fontFamily: FONTS.extrabold,
    fontSize: 26,
    lineHeight: 32,
    fontVariant: ['tabular-nums'],
  },
  activeHeroSub: {
    color: 'rgba(255, 255, 255, 0.88)',
    fontFamily: FONTS.medium,
    fontSize: 12.5,
    flexShrink: 1,
  },
  activeProgressTrack: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.24)',
  },
  activeProgressFill: {
    height: '100%',
    borderRadius: 3,
  },
  activeActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  activePrimaryBtn: {
    flexGrow: 2,
    flexBasis: 170,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: RADII.button,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  activePrimaryBtnText: {
    color: '#102653',
    fontFamily: FONTS.bold,
    fontSize: 13,
  },
  activeSecondaryBtn: {
    flexGrow: 1,
    flexBasis: 104,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: RADII.button,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.24)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  activeSecondaryBtnText: {
    color: '#FFFFFF',
    fontFamily: FONTS.semibold,
    fontSize: 13,
  },
  input: {
    minHeight: 48,
    borderRadius: RADII.button,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontFamily: FONTS.medium,
    fontSize: 16,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  modeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  modeCard: {
    flexBasis: '46%',
    minWidth: 0,
    flexGrow: 1,
    borderRadius: RADII.card,
    padding: 12,
    gap: 6,
  },
  modeCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modeIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedCheck: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeTitle: {
    fontFamily: FONTS.bold,
    fontSize: 13.5,
  },
  modeDesc: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    lineHeight: 15.5,
  },
  codeBox: {
    borderRadius: RADII.button,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 4,
  },
  codePrefix: {
    fontFamily: FONTS.mono,
    fontSize: 12,
  },
  codeInput: {
    width: '100%',
    fontFamily: FONTS.mono,
    fontSize: 16,
    minHeight: MIN_TOUCH_TARGET,
    paddingVertical: 4,
  },
  optionsCard: {
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  optionsTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: MIN_TOUCH_TARGET,
  },
  optionsIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  optionsBody: {
    paddingTop: 12,
    gap: 14,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  summaryText: {
    flex: 1,
    fontFamily: FONTS.medium,
    fontSize: 12.5,
    lineHeight: 17,
  },
});
