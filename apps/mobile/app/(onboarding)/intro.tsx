import React, { useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FONTS, MIN_TOUCH_TARGET, RADII, SPACING, TYPE } from '../../src/theme/tokens';
import { nativePressStyle, useResponsiveLayout, webDataSet } from '../../src/theme/responsive';
import { ActionButton, ScreenScrollView, ThemeToggleIcon, useAppTheme, useT } from '../../src/components/ui';
import { useAstewristStore } from '../../src/store/useAstewristStore';

const SLIDES = [
  {
    icon: 'alarm-outline' as const,
    kickerKey: 'onboarding.slide1.kicker',
    titleKey: 'onboarding.slide1.title',
    bodyKey: 'onboarding.slide1.body',
    badge: 'Deep Work · Quiz/Exam · Overnight · Build',
  },
  {
    icon: 'briefcase-outline' as const,
    kickerKey: 'onboarding.slide2.kicker',
    titleKey: 'onboarding.slide2.title',
    bodyKey: 'onboarding.slide2.body',
    badge: 'Leave-Behind · Nap / Away Anti-Theft',
  },
  {
    icon: 'shield-checkmark-outline' as const,
    kickerKey: 'onboarding.slide3.kicker',
    titleKey: 'onboarding.slide3.title',
    bodyKey: 'onboarding.slide3.body',
    badge: 'Band Link · Battery Watch · SSH Heartbeat',
  },
];

export default function OnboardingIntroScreen() {
  const [slideIdx, setSlideIdx] = useState(0);
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isCompactWidth, isShortHeight } = useResponsiveLayout();
  const completeOnboarding = useAstewristStore((s) => s.completeOnboarding);
  const locale = useAstewristStore((s) => s.locale);
  const setLocale = useAstewristStore((s) => s.setLocale);
  const themeMode = useAstewristStore((s) => s.themeMode);
  const setThemeMode = useAstewristStore((s) => s.setThemeMode);

  const slide = SLIDES[slideIdx];
  const isLast = slideIdx === SLIDES.length - 1;
  const topInset = Platform.OS === 'web' ? 14 : Math.max(14, insets.top + 8);
  const bottomInset = Platform.OS === 'web' ? 20 : Math.max(20, insets.bottom + 12);

  const handleNext = () => {
    if (isLast) {
      router.push('/(onboarding)/permissions');
    } else {
      setSlideIdx((prev) => prev + 1);
    }
  };

  const handleSkip = () => {
    completeOnboarding();
    router.replace('/(tabs)/home');
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <ScreenScrollView contentContainerStyle={styles.scrollContent}>
        {/* Top Full-Bleed Visual Canvas (Figma Onboarding 240:6278 layout) */}
        <LinearGradient
          colors={
            theme.mode === 'dark'
              ? ['#0E1C3D', '#132752', '#17326B']
              : ['#EAF2FF', '#F2F7FF', '#E3EEFF']
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.heroCanvas,
            isCompactWidth && styles.heroCanvasCompact,
            isShortHeight && styles.heroCanvasShort,
            { paddingTop: topInset },
          ]}
        >
          {/* Floating Minimal Top Controls */}
          <View {...webDataSet({ safeArea: 'header' })} style={styles.topControls}>
            <View
              style={[
                styles.langToggle,
                {
                  backgroundColor:
                    theme.mode === 'dark' ? 'rgba(10, 18, 36, 0.55)' : 'rgba(255, 255, 255, 0.85)',
                  borderColor:
                    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.12)' : theme.colors.border,
                },
              ]}
            >
              {(['en', 'fil'] as const).map((code) => (
                <Pressable
                  key={code}
                  accessibilityRole="button"
                  onPress={() => setLocale(code)}
                  style={[
                    styles.langBtn,
                    locale === code && { backgroundColor: theme.colors.primary },
                  ]}
                >
                  <Text
                    style={[
                      styles.langText,
                      { color: locale === code ? '#FFFFFF' : theme.colors.textSecondary },
                    ]}
                  >
                    {code.toUpperCase()}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.topRightActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  themeMode === 'dark' ? 'Switch to Light Mode' : 'Switch to Navy Dark Mode'
                }
                hitSlop={4}
                onPress={() => setThemeMode(themeMode === 'dark' ? 'light' : 'dark')}
                style={({ pressed }) => [
                  styles.themeCircle,
                  {
                    backgroundColor:
                      theme.mode === 'dark'
                        ? 'rgba(10, 18, 36, 0.55)'
                        : 'rgba(255, 255, 255, 0.85)',
                  },
                  nativePressStyle(pressed),
                ]}
              >
                <ThemeToggleIcon size={17} />
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={handleSkip}
                hitSlop={6}
                style={({ pressed }) => [styles.skipTopBtn, pressed && { opacity: 0.7 }]}
              >
                <Text style={[styles.skipTopText, { color: theme.colors.primary }]}>
                  {tr('onboarding.skip')}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Centered Brand + Feature Visual */}
          <View style={styles.visualCenter}>
            <View
              style={[
                styles.emblemShell,
                {
                  backgroundColor: theme.mode === 'dark' ? '#0A1224' : '#FFFFFF',
                  borderColor:
                    theme.mode === 'dark' ? 'rgba(111, 186, 255, 0.22)' : 'rgba(0, 111, 253, 0.1)',
                },
              ]}
            >
              <Image
                source={
                  theme.mode === 'dark'
                    ? require('../../assets/astewrist_dark.png')
                    : require('../../assets/astewrist_main_logo.png')
                }
                accessibilityLabel="Astewrist Brand Logo"
                style={styles.emblemLogo}
                resizeMode="contain"
              />
            </View>

            <View
              key={slideIdx}
              {...webDataSet({ motion: 'step' })}
              style={[
                styles.featurePill,
                {
                  backgroundColor:
                    theme.mode === 'dark' ? 'rgba(10, 18, 36, 0.65)' : 'rgba(255, 255, 255, 0.92)',
                  borderColor:
                    theme.mode === 'dark' ? 'rgba(111, 186, 255, 0.2)' : theme.colors.border,
                },
              ]}
            >
              <View style={[styles.featureIconDot, { backgroundColor: theme.colors.primary }]}>
                <Ionicons name={slide.icon} size={14} color="#FFFFFF" />
              </View>
              <Text style={[styles.featurePillText, { color: theme.colors.text }]}>
                {slide.badge}
              </Text>
            </View>
          </View>
        </LinearGradient>

        {/* Bottom Clean Copy + Pagination Dots + CTA */}
        <View
          style={[
            styles.lowerPanel,
            isCompactWidth && styles.lowerPanelCompact,
            { paddingBottom: bottomInset },
          ]}
        >
          <View style={styles.copyBlock}>
            {/* Clean Segmented Progress Bars */}
            <View style={styles.barsRow}>
              {SLIDES.map((_, idx) => {
                const active = idx === slideIdx;
                return (
                  <Pressable
                    key={idx}
                    accessibilityRole="button"
                    accessibilityLabel={`Slide ${idx + 1}`}
                    hitSlop={10}
                    onPress={() => setSlideIdx(idx)}
                    style={styles.barHitbox}
                  >
                    <View
                      {...webDataSet({ motion: 'dot' })}
                      style={[
                        styles.progressBar,
                        {
                          width: 28,
                          transform: [{ scaleX: active ? 1 : 0.5 }],
                          backgroundColor: active
                            ? theme.colors.primary
                            : theme.mode === 'dark'
                              ? 'rgba(168, 185, 220, 0.25)'
                              : 'rgba(31, 32, 36, 0.14)',
                        },
                      ]}
                    />
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.brandQuote, { color: theme.colors.primary }]}>
              {tr('brand.filipinoLine')}
            </Text>

            <View key={slideIdx} {...webDataSet({ motion: 'step' })} style={{ gap: 12 }}>
              <Text style={[TYPE.h1, { color: theme.colors.text }]}>{tr(slide.titleKey)}</Text>
              <Text style={[TYPE.bodyM, { color: theme.colors.textSecondary }]}>
                {tr(slide.bodyKey)}
              </Text>
            </View>
          </View>

          <View {...webDataSet({ safeArea: 'footer' })} style={styles.footerActions}>
            {isLast && (
              <ActionButton
                compact
                variant="ghost"
                label="How to use Astewrist"
                onPress={() => router.push('/learning?page=tour&deck=intro')}
              />
            )}
            <ActionButton
              label={isLast ? tr('onboarding.getStarted') : tr('onboarding.continue')}
              icon="arrow-forward"
              onPress={handleNext}
            />
          </View>
        </View>
      </ScreenScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  heroCanvas: {
    minHeight: 330,
    flex: 1,
    paddingHorizontal: SPACING.lg,
    paddingBottom: 28,
    justifyContent: 'space-between',
    gap: 24,
  },
  heroCanvasCompact: {
    paddingHorizontal: SPACING.md,
  },
  heroCanvasShort: {
    minHeight: 230,
    paddingBottom: 18,
    gap: 14,
  },
  topControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  langToggle: {
    flexDirection: 'row',
    borderRadius: RADII.pill,
    borderWidth: 1,
    padding: 3,
  },
  langBtn: {
    minWidth: 36,
    minHeight: 30,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 9,
  },
  langText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
  },
  themeCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipTopBtn: {
    minHeight: 36,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipTopText: {
    fontFamily: FONTS.semibold,
    fontSize: 13,
  },
  visualCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    paddingVertical: 12,
  },
  emblemShell: {
    width: 148,
    height: 148,
    borderRadius: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  emblemLogo: {
    width: 116,
    height: 116,
  },
  featurePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.pill,
    borderWidth: 1,
  },
  featureIconDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featurePillText: {
    fontFamily: FONTS.semibold,
    fontSize: 11.5,
  },
  lowerPanel: {
    paddingHorizontal: SPACING.lg,
    paddingTop: 28,
    gap: 28,
  },
  lowerPanelCompact: {
    paddingHorizontal: SPACING.md,
    paddingTop: 22,
    gap: 20,
  },
  copyBlock: {
    gap: 12,
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginBottom: 4,
  },
  barHitbox: {
    minHeight: MIN_TOUCH_TARGET,
    minWidth: 28,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  progressBar: {
    height: 4,
    borderRadius: 2,
  },
  brandQuote: {
    fontFamily: FONTS.semibold,
    fontSize: 13,
  },
  footerActions: {
    gap: 10,
  },
});
