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
import { ReviewerShortcut } from '../../src/reviewer/ReviewerShortcut';
import { MiniTimer } from '../../src/learning/Dashboard';
import type { GuardMode } from '@astewrist/core';
import { FONTS, RADII, SPACING, TYPE } from '../../src/theme/tokens';
import { nativePressStyle } from '../../src/theme/responsive';
import { DURATION_OPTIONS, SESSION_MODES, type SelectableMode } from '../../src/sessionModes';
import {
  ActionButton,
  AppHeader,
  Card,
  HapticPulseBanner,
  OptionCard,
  ScreenScrollView,
  SegmentedControl,
  useAppTheme,
  useT,
} from '../../src/components/ui';
import { getModeIconName } from '../../src/components/GearIcons';
import { unlockEarbudAudio } from '../../src/services/audio-tones';
import { useAstewristStore } from '../../src/store/useAstewristStore';

const DEFAULT_MINUTES: Record<SelectableMode, number> = {
  deep_work: 50,
  lab_exam: 90,
  hackathon_overnight: 25,
  build_ml_watch: 120,
};

export default function StartSessionTab() {
  useTabReady();
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const startSession = useAstewristStore((s) => s.startSession);

  const [mode, setMode] = useState<SelectableMode>('deep_work');
  const [title, setTitle] = useState('');
  const sessionName = title.trim();
  const [durationMinutes, setDurationMinutes] = useState(DEFAULT_MINUTES.deep_work);
  const [guardMode, setGuardMode] = useState<GuardMode>('leave_behind');
  const [leadPreset, setLeadPreset] = useState<'standard' | 'tight'>('standard');
  const [watchedCmd, setWatchedCmd] = useState('python train.py --epochs 50');

  const [focus, setFocus] = useState(0);
  const [rest, setRest] = useState(5);
  const [check, setCheck] = useState(10);
  const [sound, setSound] = useState<'Off' | 'Rain' | 'Café' | 'Brown noise' | 'Pink noise' | 'White noise'>('Off');
  const options = (label: string, values: number[], current: number, set: (v: number) => void) => (
    <View style={{ gap: 8 }}>
      <Text style={[TYPE.bodyM, { color: theme.colors.text }]}>{label}</Text>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {values.map((n) => (
          <ActionButton
            compact
            key={n}
            label={n ? n + 'm' : 'Off'}
            style={{ flex: 1 }}
            variant={current === n ? 'primary' : 'secondary'}
            onPress={() => set(n)}
          />
        ))}
      </View>
    </View>
  );
  const handleModeChange = (next: SelectableMode) => {
    setMode(next);
    setDurationMinutes(DEFAULT_MINUTES[next]);
    setGuardMode(next === 'lab_exam' || next === 'deep_work' ? 'leave_behind' : 'nap_away');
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
      autoGuardMode: guardMode,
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
      <AppHeader />
      <HapticPulseBanner />
      <MiniTimer />

      <ScreenScrollView tabScreen contentContainerStyle={styles.content}>
        <View style={{ gap: 4 }}>
          <Text style={[TYPE.h1, { color: theme.colors.text }]}>Start a session</Text>
          <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
            {tr('session.instructions')}
          </Text>
        </View>

        <ReviewerShortcut />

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
                {options('Pomodoro · focus block', [0, 15, 25, 40], focus, setFocus)}
                {!!focus && (
                  <>
                    {options('Rest between blocks', [3, 5, 10, 15], rest, setRest)}
                    <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
                      {Math.floor((durationMinutes - 1) / focus)} breaks ·{' '}
                      {durationMinutes + Math.floor((durationMinutes - 1) / focus) * rest} min
                      including rests
                    </Text>
                  </>
                )}
              </>
            )}
            {mode === 'hackathon_overnight' &&
              options('Check in every', [0, 5, 10, 15], check, setCheck)}
            <Text style={[TYPE.bodyM, { color: theme.colors.text }]}>Background sound</Text>
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
              {(['Off', 'Rain', 'Café', 'Brown noise', 'Pink noise', 'White noise'] as const).map((v) => (
                <ActionButton
                  key={v}
                  compact
                  label={v}
                  variant={sound === v ? 'primary' : 'secondary'}
                  onPress={() => setSound(v)}
                />
              ))}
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
              onChange={(val) => setDurationMinutes(Number(val))}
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

        {/* Setup Guard Mode Radio Cards (Figma Subscription Plans style) */}
        <View style={{ gap: 10 }}>
          <Text style={[TYPE.h4, { color: theme.colors.text }]}>Gear guard during session</Text>
          <OptionCard
            title="Leave-Behind Mode"
            subtitle="Alerts if you walk away from your desk leaving gear behind"
            icon="walk-outline"
            selected={guardMode === 'leave_behind'}
            onPress={() => setGuardMode('leave_behind')}
          />
          <OptionCard
            title="Nap / Away Mode"
            subtitle="Instant anti-theft buzz if your laptop or bag moves"
            icon="shield-outline"
            selected={guardMode === 'nap_away'}
            onPress={() => setGuardMode('nap_away')}
          />
        </View>

        {/* Clean Summary + Primary CTA */}
        <View style={{ gap: 10 }}>
          <Card tone="tinted" style={styles.summaryRow}>
            <Ionicons name="options-outline" size={18} color={theme.colors.primary} />
            <Text style={[styles.summaryText, { color: theme.colors.text }]}>
              {sessionName || tr(`mode.${mode}`)} · {durationMinutes} min ·{' '}
              {guardMode === 'nap_away' ? 'Nap/Away Guard' : 'Leave-Behind Guard'}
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
