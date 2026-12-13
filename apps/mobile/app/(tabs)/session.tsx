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
import type { GuardMode, SessionMode } from '@pabantay/core';
import { FONTS, RADII, SPACING } from '../../src/theme/tokens';
import { nativePressStyle, useResponsiveLayout } from '../../src/theme/responsive';
import {
  ActionButton,
  AppHeader,
  Card,
  ChipButton,
  HapticPulseBanner,
  ScreenScrollView,
  useAppTheme,
  useT,
} from '../../src/components/ui';
import { getModeIconName } from '../../src/components/GearIcons';
import { usePabantayStore } from '../../src/store/usePabantayStore';

const MODES: SessionMode[] = [
  'deep_work',
  'lab_exam',
  'hackathon_overnight',
  'build_ml_watch',
];

const DURATIONS = [25, 50, 90, 120];

const DEFAULT_TITLES: Record<SessionMode, string> = {
  deep_work: 'Algorithms Problem Set',
  lab_exam: 'CS 140 Lab Practical Exam',
  hackathon_overnight: 'Hackathon Power Nap',
  build_ml_watch: 'ResNet50 Fine-tune Watch',
};

export default function StartSessionTab() {
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const { isUltraNarrow } = useResponsiveLayout();
  const startSession = usePabantayStore((s) => s.startSession);

  const [mode, setMode] = useState<SessionMode>('deep_work');
  const [title, setTitle] = useState(DEFAULT_TITLES.deep_work);
  const [durationMinutes, setDurationMinutes] = useState(50);
  const [guardMode, setGuardMode] = useState<GuardMode>('leave_behind');
  const [leadPreset, setLeadPreset] = useState<'standard' | 'tight'>('standard');
  const [watchedCmd, setWatchedCmd] = useState('python train.py --epochs 50');

  const handleModeChange = (next: SessionMode) => {
    setMode(next);
    setTitle(DEFAULT_TITLES[next]);
    if (next === 'hackathon_overnight') {
      setDurationMinutes(25);
      setGuardMode('nap_away');
      setLeadPreset('tight');
    } else if (next === 'lab_exam') {
      setDurationMinutes(90);
      setGuardMode('leave_behind');
      setLeadPreset('standard');
    } else if (next === 'build_ml_watch') {
      setDurationMinutes(120);
      setGuardMode('nap_away');
    } else {
      setDurationMinutes(50);
      setGuardMode('leave_behind');
    }
  };

  const handleStart = () => {
    const id = startSession({
      mode,
      title: title.trim() || DEFAULT_TITLES[mode],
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
    router.push(`/active-session/${id}` as never);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: theme.colors.canvas }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <AppHeader />
      <HapticPulseBanner />

      <ScreenScrollView contentContainerStyle={styles.content}>
        <View style={{ gap: 4 }}>
          <Text style={[styles.kicker, { color: theme.colors.primary }]}>START SESSION</Text>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            What are you working on?
          </Text>
        </View>

        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Session or project name"
          placeholderTextColor={theme.colors.textMuted}
          returnKeyType="done"
          style={[
            styles.searchInput,
            {
              color: theme.colors.text,
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.borderStrong,
            },
          ]}
        />

        {/* Mode Cards */}
        <View style={{ gap: 8 }}>
          <Text style={[styles.sectionLabel, { color: theme.colors.text }]}>Session mode</Text>
          <Text style={[styles.helper, { color: theme.colors.textSecondary }]}>
            Escalating wristband patterns adapt automatically to your study or coding context.
          </Text>
          <View style={styles.modeGrid}>
            {MODES.map((m) => {
              const active = mode === m;
              return (
                <Pressable
                  key={m}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => handleModeChange(m)}
                  style={({ pressed }) => [
                    styles.modeCard,
                    isUltraNarrow && styles.modeCardFull,
                    {
                      backgroundColor: active
                        ? pressed
                          ? theme.colors.primaryPressed
                          : theme.colors.primary
                        : pressed
                          ? theme.colors.surfaceMuted
                          : theme.colors.surface,
                      borderColor: active ? theme.colors.primary : theme.colors.border,
                    },
                    nativePressStyle(pressed),
                  ]}
                >
                  <Ionicons
                    name={getModeIconName(m)}
                    size={20}
                    color={active ? '#FFFFFF' : theme.colors.primary}
                  />
                  <Text
                    style={[
                      styles.modeTitle,
                      { color: active ? '#FFFFFF' : theme.colors.text },
                    ]}
                  >
                    {tr(`mode.${m}`)}
                  </Text>
                  <Text
                    style={[
                      styles.modeDesc,
                      { color: active ? 'rgba(255,255,255,0.85)' : theme.colors.textSecondary },
                    ]}
                  >
                    {tr(`mode.${m}.desc`)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Build / ML Watch CLI command field */}
        {mode === 'build_ml_watch' ? (
          <Card style={{ gap: 8 }}>
            <Text style={[styles.sectionLabel, { color: theme.colors.text }]}>
              CLI / Webhook command to watch
            </Text>
            <View
              style={[
                styles.codeBox,
                { backgroundColor: theme.colors.surfaceMuted, borderColor: theme.colors.border },
              ]}
            >
              <Text style={[styles.codePrefix, { color: theme.colors.amber }]}>
                $ pabantay run
              </Text>
              <TextInput
                value={watchedCmd}
                onChangeText={setWatchedCmd}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="done"
                placeholder="python train.py --epochs 50"
                placeholderTextColor={theme.colors.textMuted}
                style={[styles.codeInput, { color: theme.colors.text }]}
              />
            </View>
            <Text style={[styles.helper, { color: theme.colors.textMuted }]}>
              Alerts on finishing, exit 0, CUDA OOM crash (triple pulse), or lost SSH heartbeat.
            </Text>
          </Card>
        ) : null}

        {/* Duration & Escalation Timing */}
        <Card style={{ gap: 14 }}>
          <View style={{ gap: 8 }}>
            <Text style={[styles.sectionLabel, { color: theme.colors.text }]}>
              Target duration
            </Text>
            <View style={styles.chipRow}>
              {DURATIONS.map((mins) => (
                <ChipButton
                  key={mins}
                  label={`${mins} min`}
                  active={durationMinutes === mins}
                  onPress={() => setDurationMinutes(mins)}
                />
              ))}
            </View>
          </View>

          <View style={{ gap: 8 }}>
            <Text style={[styles.sectionLabel, { color: theme.colors.text }]}>
              Escalating wake-up / checkpoint lead
            </Text>
            <View style={styles.chipRow}>
              <ChipButton
                label="10m · 5m · 1m"
                active={leadPreset === 'standard'}
                onPress={() => setLeadPreset('standard')}
              />
              <ChipButton
                label="5m · 2m · 1m"
                active={leadPreset === 'tight'}
                onPress={() => setLeadPreset('tight')}
              />
            </View>
          </View>

          <View style={{ gap: 8 }}>
            <Text style={[styles.sectionLabel, { color: theme.colors.text }]}>
              Laptop & Bag Guard Mode during session
            </Text>
            <View style={styles.chipRow}>
              <ChipButton
                label="Leave-Behind"
                icon="walk-outline"
                active={guardMode === 'leave_behind'}
                onPress={() => setGuardMode('leave_behind')}
              />
              <ChipButton
                label="Nap / Away (Anti-Theft)"
                icon="shield-outline"
                active={guardMode === 'nap_away'}
                onPress={() => setGuardMode('nap_away')}
              />
            </View>
          </View>
        </Card>

        {/* Warm Summary Card (Pagising Route Summary style) */}
        <Card tone="warm" style={styles.summaryRow}>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={[styles.sectionLabel, { color: theme.colors.text }]}>Session summary</Text>
            <Text style={[styles.helper, { color: theme.colors.textSecondary }]}>
              {title || DEFAULT_TITLES[mode]} · {durationMinutes} min ·{' '}
              {guardMode === 'nap_away' ? 'Nap/Away Guard' : 'Leave-Behind Guard'}
            </Text>
          </View>
          <Ionicons name="options-outline" size={22} color={theme.colors.amber} />
        </Card>

        <ActionButton
          label={tr('action.startSession')}
          icon="play"
          onPress={handleStart}
        />
      </ScreenScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    padding: SPACING.md,
    gap: 16,
    paddingBottom: 32,
  },
  kicker: {
    fontFamily: FONTS.extrabold,
    fontSize: 11,
    letterSpacing: 0.9,
  },
  title: {
    fontFamily: FONTS.extrabold,
    fontSize: 22,
  },
  searchInput: {
    minHeight: 50,
    borderRadius: RADII.button,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontFamily: FONTS.medium,
    fontSize: 16,
  },
  sectionLabel: {
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
  helper: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
  },
  modeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  modeCard: {
    flexBasis: '47%',
    minWidth: 138,
    flexGrow: 1,
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
  modeCardFull: {
    flexBasis: '100%',
    minWidth: 0,
  },
  modeTitle: {
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
  modeDesc: {
    fontFamily: FONTS.regular,
    fontSize: 11,
    lineHeight: 16,
  },
  codeBox: {
    borderRadius: 12,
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
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
});
