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
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';
import { MOTION_SPRING } from '../../theme/motion';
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

const SCRIM_COLOR = 'rgba(2, 8, 24, 0.72)';
const STROKE_BLEED = 2;

// Four GPU-composited scrim rects surround a compact target-sized cutout SVG
// (~0.2 MB vs 25–40 MB full-screen SVG bitmap) and glide together at 120Hz.
function Spotlight({ target, frame }: { target: Box; frame: Box }) {
  const { colors } = useAppTheme();
  const reduced = Boolean(useReducedMotion());
  const offset = useSharedValue(target.x);

  useEffect(() => {
    offset.set(reduced ? target.x : withSpring(target.x, MOTION_SPRING.segment));
  }, [target.x, offset, reduced]);

  const motion = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.get() }],
  }));

  const frameW = Math.ceil(frame.width);
  const topY = Math.round(target.y);
  const w = Math.round(target.width);
  const h = Math.round(target.height);
  const bottomY = topY + h;
  const span = 2 * frameW + w;
  const r = Math.min(16, w / 2, h / 2);
  const pad = STROKE_BLEED;
  const svgW = w + pad * 2;
  const svgH = h + pad * 2;
  const cutout = `M${pad + r} ${pad}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${2 * r - w}q${-r} 0 ${-r} ${-r}v${2 * r - h}q0 ${-r} ${r} ${-r}Z`;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View style={[styles.scrimRect, { top: 0, left: 0, right: 0, height: topY }]} />
      <Animated.View style={[styles.scrimRect, { top: bottomY, left: 0, right: 0, bottom: 0 }]} />
      <Animated.View
        pointerEvents="none"
        style={[styles.mask, { left: -frameW, width: span }, motion]}
      >
        <Animated.View
          style={[styles.scrimRect, { top: topY, left: 0, width: frameW, height: h }]}
        />
        <Animated.View
          style={[styles.scrimRect, { top: topY, left: frameW + w, width: frameW, height: h }]}
        />
        <Svg
          width={svgW}
          height={svgH}
          viewBox={`0 0 ${svgW} ${svgH}`}
          style={{ position: 'absolute', top: topY - pad, left: frameW - pad }}
        >
          <Path
            d={`M${pad} ${pad}H${pad + w}V${pad + h}H${pad}Z ${cutout}`}
            fillRule="evenodd"
            fill={SCRIM_COLOR}
          />
          <Rect
            x={pad}
            y={pad}
            width={w}
            height={h}
            rx={r}
            stroke={colors.secondary}
            strokeWidth={3}
            fill="none"
          />
        </Svg>
        <Svg
          width={20}
          height={12}
          viewBox="0 0 20 12"
          style={{ position: 'absolute', top: topY - 21, left: frameW + w / 2 - 10 }}
        >
          <Path d="M0 0l10 11 10 -11Z" fill={colors.surfaceElevated} />
        </Svg>
      </Animated.View>
    </View>
  );
}

function TourProgressDot({
  active,
  reached,
  activeColor,
  inactiveColor,
}: {
  active: boolean;
  reached: boolean;
  activeColor: string;
  inactiveColor: string;
}) {
  const reduced = Boolean(useReducedMotion());
  const dotWidth = useSharedValue(active ? 16 : 6);

  useEffect(() => {
    const target = active ? 16 : 6;
    dotWidth.set(reduced ? target : withSpring(target, MOTION_SPRING.segment));
  }, [active, reduced, dotWidth]);

  const animStyle = useAnimatedStyle(() => ({
    width: dotWidth.get(),
  }));

  return (
    <Animated.View
      style={[
        styles.dot,
        { backgroundColor: reached ? activeColor : inactiveColor },
        animStyle,
      ]}
    />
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
                    <TourProgressDot
                      key={step.tab}
                      active={i === index}
                      reached={i <= index}
                      activeColor={colors.primary}
                      inactiveColor={colors.borderStrong}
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
  scrimRect: { position: 'absolute', backgroundColor: SCRIM_COLOR },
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
