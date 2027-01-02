import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ORDERED_HAPTIC_PATTERNS,
  type AlertOutputMode,
  type HapticPatternId,
} from '@astewrist/core';
import { SPACING, TYPE } from '../../src/theme/tokens';
import { useResponsiveLayout } from '../../src/theme/responsive';
import {
  ActionButton,
  AppHeader,
  Card,
  HairlineDivider,
  HapticPulseBanner,
  HapticWaveformSvg,
  ScreenScrollView,
  SegmentedControl,
  ToastBanner,
  useAppTheme,
  useDeviceFeedback,
  useT,
} from '../../src/components/ui';
import { useAstewristStore } from '../../src/store/useAstewristStore';

export default function BuzzPatternsScreen() {
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const { isCompactWidth } = useResponsiveLayout();
  const alertOutputMode = useAstewristStore((s) => s.alertOutputMode);
  const setAlertOutputMode = useAstewristStore((s) => s.setAlertOutputMode);
  const previewPattern = useAstewristStore((s) => s.previewPattern);
  const completeOnboarding = useAstewristStore((s) => s.completeOnboarding);
  const activePatternId = useAstewristStore(
    (s) => s.activeHaptic?.patternId ?? s.localPlayback?.patternId ?? null,
  );
  const feedback = useDeviceFeedback();

  const handlePreview = async (id: HapticPatternId, toastKey: string) => {
    const modeLabel = tr(`output.${alertOutputMode}Short`);
    const msg = `${modeLabel} · ${tr(toastKey)}`;
    await feedback.run(previewPattern(id, 2, msg));
  };

  const handleFinish = () => {
    completeOnboarding();
    router.replace('/(tabs)/home');
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader title="Step 3 of 3" showBack hideBell />
      <View style={[styles.stepTrack, { backgroundColor: theme.colors.surfaceMuted }]}>
        <View style={[styles.stepFill, { width: '100%', backgroundColor: theme.colors.primary }]} />
      </View>
      <HapticPulseBanner />

      <ScreenScrollView
        bottomSafeArea
        contentContainerStyle={[styles.content, isCompactWidth && styles.contentCompact]}
      >
        <View style={{ gap: 6 }}>
          <Text style={[TYPE.h1, { color: theme.colors.text }]}>
            {tr('patterns.title')}
          </Text>
          <Text style={[TYPE.bodyM, { color: theme.colors.textSecondary }]}>
            {tr('patterns.subtitle')}
          </Text>
        </View>

        <Card style={{ gap: 10 }}>
          <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
            Test patterns via wristband, phone motor, or earbud chimes
          </Text>
          <SegmentedControl<AlertOutputMode>
            value={alertOutputMode}
            onChange={setAlertOutputMode}
            options={[
              { value: 'wristband', label: 'Band' },
              { value: 'phone_vibrate', label: 'Phone' },
              { value: 'earbuds_tone', label: 'Earbuds' },
              { value: 'phone_and_earbuds', label: 'Both' },
            ]}
          />
        </Card>

        <Card style={styles.groupedCard}>
          {ORDERED_HAPTIC_PATTERNS.map((pattern, idx) => (
            <React.Fragment key={pattern.id}>
              {idx > 0 ? <HairlineDivider /> : null}
              <View style={styles.row}>
                <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                  <Text style={[TYPE.h4, { color: theme.colors.text }]}>
                    {tr(pattern.titleKey)}
                  </Text>
                  <HapticWaveformSvg
                    patternId={pattern.id}
                    stage={2}
                    color={theme.colors.amber}
                    width={104}
                    height={20}
                    active={activePatternId === pattern.id}
                  />
                  <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
                    {tr(pattern.descriptionKey)}
                  </Text>
                </View>
                <ActionButton
                  label={tr('patterns.preview')}
                  variant="secondary"
                  compact
                  onPress={() => void handlePreview(pattern.id, pattern.previewToastKey)}
                />
              </View>
            </React.Fragment>
          ))}
        </Card>

        <ToastBanner {...feedback.notice} />

        <ActionButton
          label={tr('patterns.finishSetup')}
          icon="checkmark-circle-outline"
          onPress={handleFinish}
        />
      </ScreenScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  stepTrack: {
    height: 4,
    width: '100%',
  },
  stepFill: {
    height: '100%',
    borderRadius: 2,
  },
  content: {
    padding: SPACING.lg,
    gap: 18,
    paddingBottom: 32,
  },
  contentCompact: {
    padding: SPACING.md,
  },
  groupedCard: {
    paddingVertical: 4,
    paddingHorizontal: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
  },
});
