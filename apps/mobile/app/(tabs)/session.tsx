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
import { MiniTimer } from '../../src/learning/Dashboard';
import { BackgroundSoundSchema, type BackgroundSound } from '@astewrist/core';
import { FONTS, RADII, SPACING, TYPE } from '../../src/theme/tokens';
import { nativePressStyle } from '../../src/theme/responsive';
import { DURATION_OPTIONS, SESSION_MODES, type SelectableMode } from '../../src/sessionModes';
import {
  ActionButton,
  AppHeader,
  Card,
  HapticPulseBanner,
  ScreenScrollView,
  SegmentedControl,
  useAppTheme,
  useT,
} from '../../src/components/ui';
import { getModeIconName } from '../../src/components/ModeIcons';
import { unlockEarbudAudio } from '../../src/services/audio-tones';
import { useAstewristStore } from '../../src/store/useAstewristStore';

function ChoiceHeading({ title, expanded, toggle }: {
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
      style={({ pressed }) => ({
        flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 44,
        opacity: pressed ? 0.7 : 1,
      })}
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
  const startSession = useAstewristStore((s) => s.startSession);

  const [mode, setMode] = useState<SelectableMode>(initialMode);
  const [title, setTitle] = useState('');
  const sessionName = title.trim();
  const [durationMinutes, setDurationMinutes] = useState(DEFAULT_MINUTES[initialMode]);
  const [leadPreset, setLeadPreset] = useState<'standard' | 'tight'>(initialMode === 'hackathon_overnight' ? 'tight' : 'standard');
  const [watchedCmd, setWatchedCmd] = useState('python train.py --epochs 50');

  const [focus, setFocus] = useState(0);
  const [rest, setRest] = useState(5);
  const [check, setCheck] = useState(10);
  const [sound, setSound] = useState<'Off' | BackgroundSound>('Off');
  const [moreFocus, setMoreFocus] = useState(false);
  const [moreSounds, setMoreSounds] = useState(false);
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
      <MiniTimer />

      <ScreenScrollView tabScreen contentContainerStyle={styles.content}>
        <View style={{ gap: 4 }}>
          <Text style={[TYPE.h1, { color: theme.colors.text }]}>Start a session</Text>
          <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
            {tr('session.instructions')}
          </Text>
        </View>

        {/* Session Title Input */}
        <View style={{ gap: 6 }}>
          <Text style={[TYPE.h5, { color: theme.colors.text }]}>{tr('session.name')}</Text>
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
                backgroundColor: theme.mode === 'dark' ? theme.colors.surface : theme.colors.canvas,
                borderColor: theme.colors.borderStrong,
              },
            ]}
          />
        </View>

        <View style={{ gap: 10 }}>
          <Text style={[TYPE.h4, { color: theme.colors.text }]}>Session mode</Text>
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

        {mode !== 'lab_exam' && (
          <Card key={mode} animateIn style={{ gap: 14 }}>
            {mode === 'deep_work' && (
              <>
                <View style={{ gap: 8 }}>
                  <ChoiceHeading
                    title="Pomodoro · focus block"
                    expanded={moreFocus}
                    toggle={() => setMoreFocus((open) => !open)}
                  />
                  <View>
                    {minuteButtons(focusChoices, focus, selectFocus)}
                    <DisclosurePanel expanded={moreFocus}>
                      <View style={{ paddingTop: 6 }}>
                        {minuteButtons([25, 30, 40, 45, 50, 60, 75, 90], focus, selectFocus)}
                      </View>
                    </DisclosurePanel>
                  </View>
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
              </>
            )}
            {mode === 'hackathon_overnight' &&
              options('Check in every', [0, 5, 10, 15], check, setCheck)}
            <ChoiceHeading
              title="Background sound"
              expanded={moreSounds}
              toggle={() => setMoreSounds((open) => !open)}
            />
            <View>
              {soundRow(firstSounds)}
              <DisclosurePanel expanded={moreSounds}>
                <View style={{ gap: 6, paddingTop: 6 }}>
                  {soundRow(sounds.slice(3, 6))}
                  {soundRow(sounds.slice(6))}
                </View>
              </DisclosurePanel>
            </View>
          </Card>
        )}
        {/* CLI / Webhook Command Box */}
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
                    color: theme.mode === 'dark' ? theme.colors.amber : theme.colors.primaryPressed,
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

        {/* Timing Configuration */}
        <Card style={{ gap: 16 }}>
          <View style={{ gap: 8 }}>
            <Text style={[TYPE.h4, { color: theme.colors.text }]}>Target duration</Text>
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

          <View style={{ gap: 8 }}>
            <Text style={[TYPE.h4, { color: theme.colors.text }]}>Escalating wake-up lead</Text>
            <SegmentedControl
              value={leadPreset}
              onChange={setLeadPreset}
              options={[
                { value: 'standard', label: '10m · 5m · 1m' },
                { value: 'tight', label: '5m · 2m · 1m' },
              ]}
            />
          </View>
        </Card>

        {/* Clean Summary + Primary CTA */}
        <View style={{ gap: 10 }}>
          <Card tone="tinted" style={styles.summaryRow}>
            <Ionicons name="options-outline" size={18} color={theme.colors.primary} />
            <Text style={[styles.summaryText, { color: theme.colors.text }]}>
              {sessionName || tr(`mode.${mode}`)} · {durationMinutes} min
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
    gap: 20,
  },
  input: {
    minHeight: 48,
    borderRadius: RADII.button,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontFamily: FONTS.medium,
    fontSize: 16,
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
    padding: 14,
    gap: 8,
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
    lineHeight: 16,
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
    minHeight: 40,
    paddingVertical: 4,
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
