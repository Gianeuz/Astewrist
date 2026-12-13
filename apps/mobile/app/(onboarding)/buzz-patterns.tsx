import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ORDERED_HAPTIC_PATTERNS, type HapticPatternId } from '@pabantay/core';
import { FONTS, SPACING } from '../../src/theme/tokens';
import { useResponsiveLayout } from '../../src/theme/responsive';
import {
  ActionButton,
  AppHeader,
  Card,
  HapticPulseBanner,
  ScreenScrollView,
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
  const previewPattern = usePabantayStore((s) => s.previewPattern);
  const completeOnboarding = usePabantayStore((s) => s.completeOnboarding);
  const [previewToast, setPreviewToast] = useState<string | null>(null);

  const handlePreview = async (id: HapticPatternId, toastKey: string) => {
    const msg = tr(toastKey);
    await previewPattern(id, 2, msg);
    setPreviewToast(msg);
  };

  const handleFinish = () => {
    completeOnboarding();
    router.replace('/(tabs)/home');
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader showBack hideBell />
      <HapticPulseBanner />
      <ScreenScrollView
        bottomSafeArea
        contentContainerStyle={[styles.content, isCompactWidth && styles.contentCompact]}
      >
        <View style={{ gap: 6 }}>
          <Text style={[styles.kicker, { color: theme.colors.primary }]}>
            {tr('patterns.kicker')}
          </Text>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            {tr('patterns.title')}
          </Text>
          <Text style={[styles.sub, { color: theme.colors.textSecondary }]}>
            {tr('patterns.subtitle')}
          </Text>
        </View>

        <Card style={{ paddingVertical: 6 }}>
          {ORDERED_HAPTIC_PATTERNS.map((pattern, idx) => (
            <View
              key={pattern.id}
              style={[
                styles.row,
                idx > 0 && { borderTopWidth: 1, borderTopColor: theme.colors.border },
              ]}
            >
              <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
                  {tr(pattern.titleKey)}
                </Text>
                <Text style={[styles.glyph, { color: theme.colors.amber }]}>
                  {pattern.glyph}
                </Text>
                <Text style={[styles.rowDesc, { color: theme.colors.textSecondary }]}>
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
  content: {
    padding: SPACING.lg,
    gap: 16,
    paddingBottom: 32,
  },
  contentCompact: {
    padding: SPACING.md,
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
  sub: {
    fontFamily: FONTS.regular,
    fontSize: 13,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  rowTitle: {
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
  glyph: {
    fontFamily: FONTS.mono,
    fontSize: 13,
    letterSpacing: 1.5,
  },
  rowDesc: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
  },
});
