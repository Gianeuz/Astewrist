import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeInLeft,
  FadeInRight,
  cubicBezier,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppIcon } from '../../src/components/icons';
import { MOTION_DURATION, MOTION_EASING, MOTION_SPRING, resolveDuration } from '../../src/theme/motion';
import { FONTS, MIN_TOUCH_TARGET, RADII, SPACING, TYPE } from '../../src/theme/tokens';
import { nativePressStyle, useResponsiveLayout, webDataSet } from '../../src/theme/responsive';
import { ActionButton, BrandMark, ScreenScrollView, ThemeToggleIcon, useAppTheme, useT } from '../../src/components/ui';
import { SlideTrack } from '../../src/components/SlideTrack';
import { useAstewristStore } from '../../src/store/useAstewristStore';

const LANGUAGES = ['en', 'fil'] as const;

function NativeLangIndicator({
  index,
  count,
  color,
}: {
  index: number;
  count: number;
  color: string;
}) {
  const reduced = Boolean(useReducedMotion());
  const trackWidth = useSharedValue(0);
  const translateX = useSharedValue(0);

  useEffect(() => {
    const width = trackWidth.get();
    if (count <= 0 || width <= 0) return;
    const target = index * (width / count);
    translateX.set(reduced ? target : withSpring(target, MOTION_SPRING.segment));
  }, [index, count, reduced, trackWidth, translateX]);

  const indicatorStyle = useAnimatedStyle(() => {
    const slotWidth = count > 0 ? trackWidth.get() / count : 0;
    return {
      width: slotWidth,
      opacity: slotWidth > 0 ? 1 : 0,
      transform: [{ translateX: translateX.get() }],
    };
  }, [count]);

  return (
    <View
      pointerEvents="none"
      onLayout={({ nativeEvent }) => {
        const nextWidth = nativeEvent.layout.width;
        if (nextWidth > 0 && nextWidth !== trackWidth.get()) {
          trackWidth.set(nextWidth);
          const slotWidth = count > 0 ? nextWidth / count : 0;
          translateX.set(index * slotWidth);
        }
      }}
      style={{ position: 'absolute', top: 3, right: 3, bottom: 3, left: 3 }}
    >
      <Animated.View
        style={[
          { height: '100%', borderRadius: RADII.pill, backgroundColor: color },
          indicatorStyle,
        ]}
      />
    </View>
  );
}
const DOT_EASE_OUT = cubicBezier(0.22, 1, 0.36, 1);
const SLIDE_NEXT_ENTER = FadeInRight.duration(200)
  .easing(MOTION_EASING.out)
  .withInitialValues({
    opacity: 0.45,
    transform: [{ translateX: 14 }],
  });
const SLIDE_PREV_ENTER = FadeInLeft.duration(200)
  .easing(MOTION_EASING.out)
  .withInitialValues({
    opacity: 0.45,
    transform: [{ translateX: -14 }],
  });

const SLIDES = [
  {
    icon: 'alarm-outline' as const,
    kickerKey: 'onboarding.slide1.kicker',
    titleKey: 'onboarding.slide1.title',
    bodyKey: 'onboarding.slide1.body',
    badge: 'Deep Work · Quiz/Exam · Overnight · Build',
  },
  {
    icon: 'book-outline' as const,
    kickerKey: 'onboarding.slide2.kicker',
    titleKey: 'onboarding.slide2.title',
    bodyKey: 'onboarding.slide2.body',
    badge: 'Flashcards · Quizzes · Mock exams',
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
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const [hasNavigated, setHasNavigated] = useState(false);
  const reduced = Boolean(useReducedMotion());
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
  const dotDuration = resolveDuration(MOTION_DURATION.normal, reduced);
  const slideMotion = !hasNavigated
    ? 'step'
    : direction === 'next'
      ? 'step-next'
      : 'step-prev';
  const nativeSlideEnter =
    Platform.OS !== 'web' && hasNavigated && !reduced
      ? direction === 'next'
        ? SLIDE_NEXT_ENTER
        : SLIDE_PREV_ENTER
      : undefined;

  const goToSlide = (nextIdx: number) => {
    if (nextIdx === slideIdx || nextIdx < 0 || nextIdx >= SLIDES.length) return;
    setDirection(nextIdx > slideIdx ? 'next' : 'prev');
    setHasNavigated(true);
    setSlideIdx(nextIdx);
  };

  const handleNext = () => {
    if (isLast) {
      router.push('/(onboarding)/permissions');
    } else {
      goToSlide(slideIdx + 1);
    }
  };

  const handleSkip = () => {
    completeOnboarding({ skipTour: true });
    router.replace('/(tabs)/home');
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <ScreenScrollView contentContainerStyle={styles.scrollContent}>
        <View
          style={[
            styles.heroCanvas,
            isCompactWidth && styles.heroCanvasCompact,
            isShortHeight && styles.heroCanvasShort,
            { paddingTop: topInset, backgroundColor: theme.colors.primarySoft },
          ]}
        >
          {/* Floating Minimal Top Controls */}
          <View {...webDataSet({ safeArea: 'header' })} style={styles.topControls}>
            <SlideTrack
              selected={LANGUAGES.indexOf(locale)}
              count={LANGUAGES.length}
              onSelect={(index) => setLocale(LANGUAGES[index])}
            >
              <View
                {...webDataSet({ segments: 'true' })}
                style={[
                  styles.langToggle,
                  { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
                ]}
              >
                {Platform.OS === 'web' ? (
                  <View pointerEvents="none" style={{ position: 'absolute', inset: 3 }}>
                    <View
                      {...webDataSet({ segmentIndicator: 'true' })}
                      style={{
                        width: '50%',
                        height: '100%',
                        borderRadius: RADII.pill,
                        backgroundColor: theme.colors.primary,
                        transform: [{ translateX: locale === 'en' ? '0%' : '100%' }],
                      }}
                    />
                  </View>
                ) : (
                  <NativeLangIndicator
                    index={LANGUAGES.indexOf(locale)}
                    count={LANGUAGES.length}
                    color={theme.colors.primary}
                  />
                )}
                {LANGUAGES.map((code) => (
                  <Pressable
                    key={code}
                    accessibilityRole="button"
                    accessibilityState={{ selected: locale === code }}
                    aria-pressed={locale === code}
                    onPress={() => setLocale(code)}
                    style={styles.langBtn}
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
            </SlideTrack>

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
                  { backgroundColor: theme.colors.surfaceMuted },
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
                <Text style={[styles.skipTopText, { color: theme.colors.actionText }]}>
                  {tr('onboarding.skip')}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Centered Brand + Feature Visual */}
          <View style={styles.visualCenter}>
            <View style={styles.emblem}>
              <BrandMark canvasTile size={isShortHeight ? 76 : 112} />
              <View style={styles.brandCopy}>
                <Text style={[TYPE.h3, { color: theme.colors.text, letterSpacing: 1.5 }]}>
                  {tr('brand.name')}
                </Text>
                <Text style={[styles.tagline, { color: theme.colors.actionText }]}>
                  {tr('brand.tagline')}
                </Text>
              </View>
            </View>

            <Animated.View
              key={slideIdx}
              entering={nativeSlideEnter}
              {...webDataSet({ motion: slideMotion })}
              style={[
                styles.featurePill,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <View style={[styles.featureIconDot, { backgroundColor: theme.colors.primary }]}>
                <AppIcon name={slide.icon} size={14} color="#FFFFFF" />
              </View>
              <Text style={[styles.featurePillText, { color: theme.colors.text }]}>
                {slide.badge}
              </Text>
            </Animated.View>
          </View>
        </View>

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
                    onPress={() => goToSlide(idx)}
                    style={styles.barHitbox}
                  >
                    <Animated.View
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
                        Platform.OS !== 'web' && {
                          transitionProperty: 'transform',
                          transitionDuration: dotDuration,
                          transitionTimingFunction: DOT_EASE_OUT,
                        },
                      ]}
                    />
                  </Pressable>
                );
              })}
            </View>

            <Animated.View
              key={slideIdx}
              entering={nativeSlideEnter}
              {...webDataSet({ motion: slideMotion })}
              style={{ gap: 12 }}
            >
              <Text style={[TYPE.h1, { color: theme.colors.text }]}>{tr(slide.titleKey)}</Text>
              <Text style={[TYPE.bodyM, { color: theme.colors.textSecondary }]}>
                {tr(slide.bodyKey)}
              </Text>
            </Animated.View>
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
    width: 36,
    minHeight: 30,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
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
  emblem: {
    alignItems: 'center',
    gap: 10,
  },
  brandCopy: {
    alignItems: 'center',
    gap: 4,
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
  tagline: {
    fontFamily: FONTS.semibold,
    fontSize: 13,
    textAlign: 'center',
  },
  footerActions: {
    gap: 10,
  },
});
