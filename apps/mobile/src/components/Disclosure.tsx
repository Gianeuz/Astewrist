import React, { useEffect } from 'react';
import { Platform } from 'react-native';
import Animated, {
  cubicBezier,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { AppIcon } from './icons';
import {
  MOTION_DURATION,
  MOTION_EASING,
  resolveDuration,
  useMotionDuration,
} from '../theme/motion';

const WEB_EASE_OUT = cubicBezier(0.22, 1, 0.36, 1);

interface DisclosureArrowProps {
  expanded: boolean;
  size: number;
  color: string;
}

function WebDisclosureArrow({ expanded, size, color }: DisclosureArrowProps) {
  const duration = useMotionDuration(
    expanded ? MOTION_DURATION.panelOpen : MOTION_DURATION.panelClose,
  );
  return (
    <Animated.View
      style={{
        transitionProperty: 'transform',
        transitionDuration: duration,
        transitionTimingFunction: WEB_EASE_OUT,
        transform: [{ rotate: expanded ? '180deg' : '0deg' }],
      }}
    >
      <AppIcon name="chevron-down" size={size} color={color} />
    </Animated.View>
  );
}

function NativeDisclosureArrow({ expanded, size, color }: DisclosureArrowProps) {
  const duration = useMotionDuration(
    expanded ? MOTION_DURATION.panelOpen : MOTION_DURATION.panelClose,
  );
  const rotation = useSharedValue(expanded ? 180 : 0);

  useEffect(() => {
    const target = expanded ? 180 : 0;
    rotation.set(
      duration === 0
        ? target
        : withTiming(target, { duration, easing: MOTION_EASING.out }),
    );
  }, [expanded, duration, rotation]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.get()}deg` }],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <AppIcon name="chevron-down" size={size} color={color} />
    </Animated.View>
  );
}

export function DisclosureArrow(props: DisclosureArrowProps) {
  return Platform.OS === 'web' ? (
    <WebDisclosureArrow {...props} />
  ) : (
    <NativeDisclosureArrow {...props} />
  );
}

function WebDisclosurePanel({
  expanded,
  children,
}: React.PropsWithChildren<{ expanded: boolean }>) {
  return (
    <div
      className="disclosure-panel"
      data-expanded={expanded ? 'true' : 'false'}
      inert={!expanded}
      aria-hidden={!expanded}
    >
      <div className="disclosure-inner">{children}</div>
    </div>
  );
}

function NativeDisclosurePanel({
  expanded,
  children,
}: React.PropsWithChildren<{ expanded: boolean }>) {
  const reduced = Boolean(useReducedMotion());
  const duration = resolveDuration(
    expanded ? MOTION_DURATION.panelOpen : MOTION_DURATION.panelClose,
    reduced,
  );
  const measuredHeight = useSharedValue(0);
  const progress = useSharedValue(expanded ? 1 : 0);

  useEffect(() => {
    const target = expanded ? 1 : 0;
    progress.set(
      duration === 0
        ? target
        : withTiming(target, { duration, easing: MOTION_EASING.out }),
    );
  }, [expanded, duration, progress]);

  const containerStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      height: p * measuredHeight.get(),
      opacity: p,
    };
  });

  const contentStyle = useAnimatedStyle(
    () => ({
      transform: [{ translateY: reduced ? 0 : (1 - progress.get()) * -4 }],
    }),
    [reduced],
  );

  return (
    <Animated.View
      aria-hidden={!expanded}
      accessibilityElementsHidden={!expanded}
      importantForAccessibility={expanded ? 'auto' : 'no-hide-descendants'}
      pointerEvents={expanded ? 'auto' : 'none'}
      style={[{ overflow: 'hidden' }, containerStyle]}
    >
      {/* Keep the full content measured when closed and when the screen width changes. */}
      <Animated.View
        onLayout={({ nativeEvent }) => {
          const nextHeight = nativeEvent.layout.height;
          if (nextHeight >= 0 && nextHeight !== measuredHeight.get()) {
            measuredHeight.set(nextHeight);
          }
        }}
        style={[{ position: 'absolute', top: 0, left: 0, right: 0 }, contentStyle]}
      >
        {children}
      </Animated.View>
    </Animated.View>
  );
}

export function DisclosurePanel(props: React.PropsWithChildren<{ expanded: boolean }>) {
  return Platform.OS === 'web' ? (
    <WebDisclosurePanel {...props} />
  ) : (
    <NativeDisclosurePanel {...props} />
  );
}
