import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Platform, StyleSheet } from 'react-native';
import Animated, {
  FadeIn,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useAppTheme } from '../components/ui';
import { MOTION_DURATION, MOTION_EASING, MOTION_SPRING } from '../theme/motion';
import { webDataSet } from '../theme/responsive';
import {
  SWIPE_EXIT_DISTANCE,
  applySwipeResistance,
  canCommitSwipe,
  swipeCueProgress,
  swipeTiltDeg,
} from './swipeMath';

const NATIVE_CARD_ENTER = FadeIn.duration(MOTION_DURATION.fast).easing(MOTION_EASING.out);

export function SwipeCard({
  children,
  revealed,
  onSwipe,
  sorting = false,
  graded = false,
}: {
  children: React.ReactNode;
  revealed: boolean;
  onSwipe?: (left: boolean) => void;
  sorting?: boolean;
  graded?: boolean;
}) {
  if (graded) return <>{children}</>;
  return (
    <PracticeCard revealed={revealed} sorting={sorting} onSwipe={onSwipe}>
      {children}
    </PracticeCard>
  );
}

function PracticeCard({
  children,
  revealed,
  onSwipe,
  sorting,
}: React.ComponentProps<typeof SwipeCard>) {
  const { colors } = useAppTheme();
  const reduced = Boolean(useReducedMotion());
  const offsetX = useSharedValue(0);
  const origin = useSharedValue(0);
  const cardOpacity = useSharedValue(1);
  const exiting = useSharedValue(false);
  const callback = useRef(onSwipe);
  callback.current = onSwipe;
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const commit = useCallback(
    (left: boolean) => {
      if (!mounted.current) return;
      callback.current?.(left);
      // Sorting boards can reuse a mounted card between turns.
      if (sorting && exiting.get()) {
        offsetX.set(0);
        cardOpacity.set(1);
        exiting.set(false);
      }
    },
    [cardOpacity, exiting, offsetX, sorting],
  );

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .maxPointers(1)
        .activeOffsetX([-10, 10])
        .failOffsetY([-10, 10])
        .onStart(() => {
          if (exiting.get()) return;
          cancelAnimation(offsetX);
          origin.set(offsetX.get());
        })
        .onUpdate(({ translationX }) => {
          if (!reduced && !exiting.get()) {
            offsetX.set(applySwipeResistance(origin.get() + translationX));
          }
        })
        .onEnd(({ translationX: dx, translationY: dy, velocityX }, success) => {
          if (exiting.get()) return;
          const velocity = Math.max(-2000, Math.min(2000, velocityX));
          const accepted = success && canCommitSwipe(dx, dy, undefined, sorting ? 0 : velocity);
          const left = dx < 0;
          if (!accepted || (!revealed && !sorting) || reduced) {
            offsetX.set(reduced ? 0 : withSpring(0, { ...MOTION_SPRING.swipe, velocity }));
            if (accepted) scheduleOnRN(commit, left);
            return;
          }
          exiting.set(true);
          offsetX.set(
            withSpring(left ? -SWIPE_EXIT_DISTANCE : SWIPE_EXIT_DISTANCE, {
              ...MOTION_SPRING.swipe,
              velocity,
              overshootClamping: true,
            }),
          );
          cardOpacity.set(
            withTiming(
              0,
              {
                duration: MOTION_DURATION.fast,
                easing: MOTION_EASING.out,
              },
              (finished) => {
                if (finished) scheduleOnRN(commit, left);
              },
            ),
          );
        }),
    [offsetX, origin, cardOpacity, exiting, reduced, revealed, sorting, commit],
  );

  const cardStyle = useAnimatedStyle(() => {
    const tilt = swipeTiltDeg(offsetX.get());
    return {
      opacity: cardOpacity.get(),
      transform: [{ translateX: offsetX.get() }, { rotateZ: `${tilt}deg` }],
    };
  });

  const leftCueStyle = useAnimatedStyle(() => {
    const { leftOpacity, leftScale } = swipeCueProgress(offsetX.get());
    return {
      opacity: leftOpacity * cardOpacity.get(),
      transform: [{ scale: leftScale }],
    };
  });

  const rightCueStyle = useAnimatedStyle(() => {
    const { rightOpacity, rightScale } = swipeCueProgress(offsetX.get());
    return {
      opacity: rightOpacity * cardOpacity.get(),
      transform: [{ scale: rightScale }],
    };
  });

  const leftIcon: keyof typeof Ionicons.glyphMap = sorting
    ? 'arrow-back-circle'
    : !revealed
      ? 'eye-outline'
      : 'refresh';
  const rightIcon: keyof typeof Ionicons.glyphMap = sorting
    ? 'arrow-forward-circle'
    : !revealed
      ? 'eye-outline'
      : 'checkmark-circle';
  const leftColor = sorting ? colors.focusRing : !revealed ? colors.primary : colors.amber;
  const rightColor = sorting ? colors.focusRing : !revealed ? colors.primary : colors.successText;

  return (
    <Animated.View
      entering={Platform.OS !== 'web' && !reduced ? NATIVE_CARD_ENTER : undefined}
      {...webDataSet({ studyCard: 'true' })}
    >
      {!onSwipe ? (
        children
      ) : (
        <>
          <Animated.View
            pointerEvents="none"
            aria-hidden
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[styles.cueBadge, styles.cueLeftSwipe, leftCueStyle]}
          >
            <Ionicons name={leftIcon} size={28} color={leftColor} />
          </Animated.View>
          <Animated.View
            pointerEvents="none"
            aria-hidden
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[styles.cueBadge, styles.cueRightSwipe, rightCueStyle]}
          >
            <Ionicons name={rightIcon} size={28} color={rightColor} />
          </Animated.View>
          <GestureDetector gesture={pan} touchAction="pan-y" userSelect="none">
            <Animated.View {...webDataSet({ swipeCard: 'true' })} style={cardStyle}>
              {children}
            </Animated.View>
          </GestureDetector>
        </>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cueBadge: {
    position: 'absolute',
    top: 18,
  },
  cueLeftSwipe: {
    right: 14,
  },
  cueRightSwipe: {
    left: 14,
  },
});
