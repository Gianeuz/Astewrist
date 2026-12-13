import React, { useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FONTS, MIN_TOUCH_TARGET, RADII, SPACING } from '../../src/theme/tokens';
import { nativePressStyle, useResponsiveLayout, webDataSet } from '../../src/theme/responsive';
import { ActionButton, AppHeader, ScreenScrollView, useAppTheme, useT } from '../../src/components/ui';
import { usePabantayStore } from '../../src/store/usePabantayStore';

const SLIDES = [
  {
    icon: 'alarm-outline' as const,
    kickerKey: 'onboarding.slide1.kicker',
    titleKey: 'onboarding.slide1.title',
    bodyKey: 'onboarding.slide1.body',
    badge: 'Deep Work · Lab/Exam · Hackathon · ML Watch',
  },
  {
    icon: 'briefcase-outline' as const,
    kickerKey: 'onboarding.slide2.kicker',
    titleKey: 'onboarding.slide2.title',
    bodyKey: 'onboarding.slide2.body',
    badge: 'Leave-Behind Mode · Nap / Away Anti-Theft',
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
  const completeOnboarding = usePabantayStore((s) => s.completeOnboarding);
  const locale = usePabantayStore((s) => s.locale);
  const setLocale = usePabantayStore((s) => s.setLocale);

  const slide = SLIDES[slideIdx];
  const isLast = slideIdx === SLIDES.length - 1;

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
      <AppHeader hideBell />
      <LinearGradient
        colors={theme.colors.onboardingBgGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientFill}
      >
        <ScreenScrollView
          contentContainerStyle={[
            styles.content,
            isCompactWidth && styles.contentCompact,
          ]}
        >
          <View style={styles.topRow}>
            <View
              style={[
                styles.emblemCard,
                {
                  backgroundColor: theme.mode === 'dark' ? '#0D1E26' : '#FFFFFF',
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <Image
                source={
                  theme.mode === 'dark'
                    ? require('../../assets/pabantay_dark.png')
                    : require('../../assets/pabantay_main_logo.png')
                }
                accessibilityLabel="Pabantay Brand Logo"
                style={styles.emblemLogo}
                resizeMode="contain"
              />
            </View>

            <View
              style={[
                styles.langToggle,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
              ]}
            >
              {(['en', 'fil'] as const).map((code) => (
                <Pressable
                  key={code}
                  accessibilityRole="button"
                  hitSlop={6}
                  onPress={() => setLocale(code)}
                  style={({ pressed }) => [
                    styles.langBtn,
                    locale === code && { backgroundColor: theme.colors.primary },
                    pressed && locale !== code && { backgroundColor: theme.colors.surfaceMuted },
                    nativePressStyle(pressed),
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
          </View>

          <Text style={[styles.filipinoQuote, { color: theme.colors.primary }]}>
            {tr('brand.filipinoLine')}
          </Text>

          {/* Hero Visual Card (Pagising signature teal-to-amber gradient card with decorative ring) */}
          <LinearGradient
            colors={theme.colors.heroGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.heroCard, isShortHeight && styles.heroCardShort]}
          >
            <View style={styles.heroRing} />
            <View style={styles.heroIconWrap}>
              <Ionicons name={slide.icon} size={38} color="#FFFFFF" />
            </View>
            <View style={styles.heroChip}>
              <Text style={styles.heroChipText}>{slide.badge}</Text>
            </View>
          </LinearGradient>

          <View style={styles.copyBlock}>
            <Text style={[styles.kicker, { color: theme.colors.primary }]}>
              {tr(slide.kickerKey)}
            </Text>
            <Text style={[styles.title, { color: theme.colors.text }]}>
              {tr(slide.titleKey)}
            </Text>
            <Text style={[styles.body, { color: theme.colors.textSecondary }]}>
              {tr(slide.bodyKey)}
            </Text>
          </View>

          {/* Pill progress indicators */}
          <View style={styles.dotsRow}>
            {SLIDES.map((_, idx) => {
              const active = idx === slideIdx;
              return (
                <Pressable
                  key={idx}
                  accessibilityRole="button"
                  accessibilityLabel={`Slide ${idx + 1}`}
                  hitSlop={10}
                  onPress={() => setSlideIdx(idx)}
                  style={styles.dotHitbox}
                >
                  <View
                    style={[
                      styles.dot,
                      {
                        width: active ? 24 : 8,
                        backgroundColor: active ? theme.colors.amber : theme.colors.secondary,
                        opacity: active ? 1 : 0.45,
                      },
                    ]}
                  />
                </Pressable>
              );
            })}
          </View>
        </ScreenScrollView>

        <View
          {...webDataSet({ safeArea: 'footer' })}
          style={[
            styles.footer,
            isCompactWidth && styles.footerCompact,
            Platform.OS !== 'web' && {
              paddingBottom: Math.max(SPACING.lg, insets.bottom + 12),
            },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            onPress={handleSkip}
            style={({ pressed }) => [
              styles.skipBtn,
              { opacity: pressed ? 0.7 : 1 },
              nativePressStyle(pressed),
            ]}
          >
            <Text style={[styles.skipText, { color: theme.colors.primary }]}>
              {tr('onboarding.skip')}
            </Text>
          </Pressable>
          <ActionButton
            label={isLast ? tr('onboarding.getStarted') : tr('onboarding.continue')}
            icon="arrow-forward"
            onPress={handleNext}
            style={{ flex: 1 }}
          />
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  gradientFill: { flex: 1 },
  content: {
    padding: SPACING.lg,
    gap: 16,
    flexGrow: 1,
  },
  contentCompact: {
    padding: SPACING.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  emblemCard: {
    width: 72,
    height: 72,
    borderRadius: 18,
    borderWidth: 1,
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  emblemLogo: {
    width: 62,
    height: 62,
  },
  langToggle: {
    flexDirection: 'row',
    borderRadius: RADII.pill,
    borderWidth: 1,
    padding: 3,
  },
  langBtn: {
    minWidth: 42,
    minHeight: 36,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  langText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
  },
  filipinoQuote: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    fontStyle: 'italic',
  },
  heroCard: {
    minHeight: 188,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
    padding: 20,
    gap: 14,
  },
  heroCardShort: {
    minHeight: 146,
    padding: 16,
    gap: 10,
  },
  heroRing: {
    position: 'absolute',
    top: -42,
    right: -36,
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 14,
    borderColor: 'rgba(254, 238, 149, 0.35)',
  },
  heroIconWrap: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroChip: {
    backgroundColor: 'rgba(8, 20, 27, 0.34)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.pill,
  },
  heroChipText: {
    color: '#FFFFFF',
    fontFamily: FONTS.semibold,
    fontSize: 11,
    textAlign: 'center',
  },
  copyBlock: {
    gap: 8,
    marginTop: 4,
  },
  kicker: {
    fontFamily: FONTS.extrabold,
    fontSize: 11,
    letterSpacing: 0.9,
  },
  title: {
    fontFamily: FONTS.extrabold,
    fontSize: 22,
    lineHeight: 28,
  },
  body: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 21,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginTop: 4,
  },
  dotHitbox: {
    minHeight: MIN_TOUCH_TARGET,
    minWidth: 32,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.lg,
    paddingTop: 8,
    gap: 12,
  },
  footerCompact: {
    paddingHorizontal: SPACING.md,
  },
  skipBtn: {
    minHeight: 48,
    minWidth: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
});
