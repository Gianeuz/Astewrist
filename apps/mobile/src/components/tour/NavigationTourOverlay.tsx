import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  BackHandler,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';
import { MOTION_DURATION, MOTION_EASING, useMotionDuration } from '../../theme/motion';
import { nativePressStyle } from '../../theme/responsive';
import { MIN_TOUCH_TARGET, RADII, TYPE } from '../../theme/tokens';
import { useAppTheme, useT } from '../ui';
import { relativeTarget, TOUR_STEPS, type Box, type TourState } from './navigationTour';

type Node = React.ComponentRef<typeof View>;
type Props = {
  state: TourState;
  anchors: React.RefObject<Map<string, Node>>;
  onSkip: () => void;
  onAdvance: () => void;
  onFailure: () => void;
};

// Move the cutout and pointer together. Overscan keeps the whole frame dimmed
// even on the long trip from Settings back to Home.
function Spotlight({ target, frame }: { target: Box; frame: Box }) {
  const { colors } = useAppTheme();
  const duration = useMotionDuration(MOTION_DURATION.normal);
  const offset = useSharedValue(target.x);
  useEffect(() => {
    offset.value = withTiming(target.x, { duration, easing: MOTION_EASING.inOut });
  }, [target.x, offset, duration]);
  const motion = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }));
  const { width: w, height: h, y } = target;
  const x = frame.width;
  const span = 2 * x + w;
  const r = Math.min(16, w / 2, h / 2);
  const cutout = `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${2 * r - w}q${-r} 0 ${-r} ${-r}v${2 * r - h}q0 ${-r} ${r} ${-r}Z`;
  return (
    <Animated.View pointerEvents="none" style={[styles.mask, { left: -x, width: span }, motion]}>
      <Svg width={span} height={frame.height}>
        <Path
          d={`M0 0H${span}V${frame.height}H0Z ${cutout}`}
          fillRule="evenodd"
          fill="rgba(2, 8, 24, 0.72)"
        />
        <Rect
          x={x}
          y={y}
          width={w}
          height={h}
          rx={r}
          stroke={colors.secondary}
          strokeWidth={3}
          fill="none"
        />
        <Path d={`M${x + w / 2 - 10} ${y - 21}l10 11 10 -11Z`} fill={colors.surfaceElevated} />
      </Svg>
    </Animated.View>
  );
}

export function NavigationTourOverlay({ state, anchors, onSkip, onAdvance, onFailure }: Props) {
  const { colors } = useAppTheme();
  const tr = useT();
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const root = useRef<Node>(null);
  const action = useRef<Node>(null);
  const skipButton = useRef<Node>(null);
  const [layout, setLayout] = useState(0);
  const [boxes, setBoxes] = useState<{ target: Box; frame: Box; tab: string } | null>(null);
  const index = Math.max(0, state.index);
  const { tab, label } = TOUR_STEPS[index];
  const enabled = !state.waiting && boxes?.tab === tab;
  const title = tr('tour.tap').replace('{tab}', tr(label));
  const tip = tr('tour.' + tab);
  const count = tr('tour.progress')
    .replace('{step}', String(index + 1))
    .replace('{total}', String(TOUR_STEPS.length));
  const announcement = [count, title, tip].join('. ');

  useLayoutEffect(() => {
    let disposed = false;
    let request = 0;
    const retry = () => {
      if (!disposed) request = requestAnimationFrame(measure);
    };
    const timeout = setTimeout(onFailure, 1500);
    function measure() {
      const anchor = anchors.current.get(tab);
      if (!root.current || !anchor) return retry();
      root.current.measureInWindow((x, y, width, height) => {
        if (disposed) return;
        const frame = { x, y, width, height };
        anchor.measureInWindow((x, y, width, height) => {
          if (disposed) return;
          const target = relativeTarget(frame, { x, y, width, height });
          if (!target) return retry();
          clearTimeout(timeout);
          setBoxes({ frame, target, tab });
        });
      });
    }
    retry();
    return () => {
      disposed = true;
      cancelAnimationFrame(request);
      clearTimeout(timeout);
    };
  }, [anchors, tab, layout, width, height, fontScale, insets.bottom, onFailure]);

  useEffect(() => {
    if (Platform.OS === 'web') {
      const handleKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          onSkip();
        }
        if (e.key === 'Tab') {
          e.preventDefault();
          const onSkipButton =
            document.activeElement === (skipButton.current as unknown as HTMLElement);
          const next = enabled && onSkipButton ? action : skipButton;
          next.current?.focus();
        }
        if ((e.key === 'Enter' || e.key === ' ') && e.repeat) e.preventDefault();
      };
      window.addEventListener('keydown', handleKey);
      return () => window.removeEventListener('keydown', handleKey);
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onSkip();
      return true;
    });
    return () => subscription.remove();
  }, [enabled, onSkip]);

  useEffect(() => {
    if (!enabled) return;
    if (Platform.OS === 'web') action.current?.focus();
    else AccessibilityInfo.announceForAccessibility(announcement);
  }, [enabled, announcement]);

  const skip = (
    <Pressable
      ref={skipButton}
      accessibilityRole="button"
      onPress={onSkip}
      style={({ pressed }) => [styles.skip, nativePressStyle(pressed)]}
    >
      <Text style={[TYPE.h4, { color: colors.actionText }]}>{tr('tour.skip')}</Text>
    </Pressable>
  );

  return (
    <View
      ref={root}
      collapsable={false}
      accessibilityViewIsModal
      onLayout={() => setLayout((n) => n + 1)}
      style={styles.overlay}
    >
      {boxes ? (
        <>
          <Spotlight target={boxes.target} frame={boxes.frame} />
          <View
            style={[
              styles.card,
              {
                bottom: boxes.frame.height - boxes.target.y + 20,
                maxHeight: Math.max(64, boxes.target.y - insets.top - 32),
                backgroundColor: colors.surfaceElevated,
              },
            ]}
          >
            <View style={styles.row}>
              <View style={styles.progress}>
                <Text style={[TYPE.h5, { color: colors.textSecondary }]}>{count}</Text>
                <View style={styles.dots}>
                  {TOUR_STEPS.map((step, i) => (
                    <View
                      key={step.tab}
                      style={[
                        styles.dot,
                        {
                          width: i === index ? 16 : 6,
                          backgroundColor: i <= index ? colors.primary : colors.borderStrong,
                        },
                      ]}
                    />
                  ))}
                </View>
              </View>
              {skip}
            </View>
            <ScrollView style={styles.copy} key={tab} bounces={false}>
              <Text style={[TYPE.h2, { color: colors.text }]}>{title}</Text>
              <Text style={[TYPE.bodyM, { color: colors.textSecondary, marginTop: 4 }]}>{tip}</Text>
            </ScrollView>
          </View>
          <Pressable
            ref={action}
            accessibilityRole="button"
            accessibilityLabel={announcement}
            disabled={!enabled}
            onPress={onAdvance}
            style={({ pressed }) => [
              styles.action,
              {
                left: boxes.target.x,
                top: boxes.target.y,
                width: boxes.target.width,
                height: boxes.target.height,
                backgroundColor: pressed ? colors.primarySoft : 'transparent',
                opacity: pressed ? 0.45 : 1,
              },
            ]}
          />
        </>
      ) : (
        <View
          style={[
            styles.loading,
            { top: insets.top + 16, backgroundColor: colors.surfaceElevated },
          ]}
        >
          {skip}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, overflow: 'hidden', zIndex: 10 },
  mask: { position: 'absolute', top: 0, bottom: 0 },
  card: {
    position: 'absolute',
    left: 12,
    right: 12,
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 18,
    borderRadius: RADII.lg,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  progress: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, flexShrink: 1 },
  dots: { flexDirection: 'row', gap: 4 },
  dot: { height: 6, borderRadius: 3 },
  copy: { flexGrow: 0, flexShrink: 1 },
  skip: { minHeight: MIN_TOUCH_TARGET, justifyContent: 'center', flexShrink: 1 },
  action: { position: 'absolute', borderRadius: RADII.card },
  loading: { position: 'absolute', right: 16, paddingHorizontal: 16, borderRadius: RADII.card },
});
