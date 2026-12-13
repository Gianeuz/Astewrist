import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ORDERED_HAPTIC_PATTERNS,
  type AlertOutputMode,
  type HapticPatternId,
} from '@pabantay/core';
import { FONTS, SPACING, TYPE } from '../../src/theme/tokens';
import { useResponsiveLayout } from '../../src/theme/responsive';
import {
  ActionButton,
  AppHeader,
  Card,
  HairlineDivider,
  HapticPulseBanner,
  ScreenScrollView,
  SegmentedControl,
  ToastBanner,
  useAppTheme,
  useT,
} from '../../src/components/ui';
import { usePabantayStore } from '../../src/store/usePabantayStore';

export default function BuzzPatternsScreen() {
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const { isCompactWidth } = useResponsiveLayout();
  const alertOutputMode = usePabantayStore((s) => s.alertOutputMode);
  const setAlertOutputMode = usePabantayStore((s) => s.setAlertOutputMode);
  const previewPattern = usePabantayStore((s) => s.previewPattern);
  const completeOnboarding = usePabantayStore((s) => s.completeOnboarding);
  const [previewToast, setPreviewToast] = useState<string | null>(null);

  const handlePreview = async (id: HapticPatternId, toastKey: string) => {
    const modeLabel = tr(`output.${alertOutputMode}Short`);
    const msg = `${modeLabel} · ${tr(toastKey)}`;
    await previewPattern(id, 2, msg);
    setPreviewToast(msg);
  };

  const handleFinish = () => {
    completeOnboarding();
    router.replace('/(tabs)/home');
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader title="Step 4 of 4" showBack hideBell />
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
            Test patterns via wristband, phone motor, or earbud toot cues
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
                  <Text style={[styles.glyph, { color: theme.colors.amber }]}>
                    {pattern.glyph}
                  </Text>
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

        {previewToast ? <ToastBanner message={previewToast} /> : null}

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
  glyph: {
    fontFamily: FONTS.mono,
    fontSize: 12.5,
    letterSpacing: 1.4,
  },
});
