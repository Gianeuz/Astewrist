import React, { useCallback, useEffect, useRef, type PointerEvent } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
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

type TouchDrag = {
  x: number;
  y: number;
  horizontal: boolean;
};

type WebPointerDrag = {
  id: number;
  x: number;
  y: number;
  horizontal: boolean;
  element: HTMLDivElement;
};

const DRAG_LOCK_DISTANCE = 10;
const INTERACTIVE_SELECTOR =
  'input, textarea, select, button, a, [role="button"], [contenteditable="true"]';
const NATIVE_CARD_ENTER = FadeIn.duration(MOTION_DURATION.fast).easing(MOTION_EASING.out);

export function SwipeCard({
  children,
  revealed,
  onSwipe,
  sorting = false,
}: {
  children: React.ReactNode;
  revealed: boolean;
  onSwipe?: (left: boolean) => void;
  sorting?: boolean;
}) {
  const { colors } = useAppTheme();
  const reduced = Boolean(useReducedMotion());

  const offsetX = useSharedValue(0);
  const cardOpacity = useSharedValue(1);

  const touchDragRef = useRef<TouchDrag | null>(null);
  const pointerDragRef = useRef<WebPointerDrag | null>(null);
  const committingRef = useRef(false);
  const mountedRef = useRef(true);
  const commitTokenRef = useRef(0);
  const commitFallbackRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onSwipeRef = useRef(onSwipe);
  onSwipeRef.current = onSwipe;
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;
  const revealedRef = useRef(revealed);
  revealedRef.current = revealed;
  const sortingRef = useRef(sorting);
  sortingRef.current = sorting;

  const clearTimers = useCallback(() => {
    if (commitFallbackRef.current) {
      clearTimeout(commitFallbackRef.current);
      commitFallbackRef.current = null;
    }
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  }, []);

  const releaseWebCapture = useCallback(() => {
    const active = pointerDragRef.current;
    pointerDragRef.current = null;
    if (active && active.element.hasPointerCapture?.(active.id)) {
      try {
        active.element.releasePointerCapture(active.id);
      } catch {
        // Ignore release errors if the pointer already ended.
      }
    }
  }, []);

  const snapBack = useCallback(() => {
    if (committingRef.current) return;
    if (reducedRef.current) {
      offsetX.value = 0;
      cardOpacity.value = 1;
      return;
    }
    offsetX.value = withSpring(0, MOTION_SPRING.tactile);
    cardOpacity.value = 1;
  }, [offsetX, cardOpacity]);

  const completeExit = useCallback(
    (commitId: number, left: boolean) => {
      if (!mountedRef.current || commitTokenRef.current !== commitId) return;
      commitTokenRef.current += 1;
      if (commitFallbackRef.current) {
        clearTimeout(commitFallbackRef.current);
        commitFallbackRef.current = null;
      }
      onSwipeRef.current?.(left);
      // Reset cleanly only if the parent keeps this SwipeCard instance mounted.
      resetTimerRef.current = setTimeout(() => {
        resetTimerRef.current = null;
        if (!mountedRef.current) return;
        offsetX.value = 0;
        cardOpacity.value = 1;
        committingRef.current = false;
      }, 32);
    },
    [offsetX, cardOpacity],
  );

  const commitSwipe = useCallback(
    (left: boolean) => {
      if (committingRef.current) return;
      if (reducedRef.current) {
        offsetX.value = 0;
        cardOpacity.value = 1;
        onSwipeRef.current?.(left);
        return;
      }
      // Unrevealed flashcards reveal the answer in place instead of advancing.
      if (!revealedRef.current && !sortingRef.current) {
        snapBack();
        onSwipeRef.current?.(left);
        return;
      }
      committingRef.current = true;
      const commitId = ++commitTokenRef.current;
      const targetX = left ? -SWIPE_EXIT_DISTANCE : SWIPE_EXIT_DISTANCE;

      if (commitFallbackRef.current) clearTimeout(commitFallbackRef.current);
      commitFallbackRef.current = setTimeout(() => {
        completeExit(commitId, left);
      }, MOTION_DURATION.swipeExit + 80);

      offsetX.value = withTiming(targetX, {
        duration: MOTION_DURATION.swipeExit,
        easing: MOTION_EASING.out,
      });
      cardOpacity.value = withTiming(
        0,
        {
          duration: MOTION_DURATION.swipeExit,
          easing: MOTION_EASING.out,
        },
        (finished) => {
          if (finished) {
            scheduleOnRN(completeExit, commitId, left);
          }
        },
      );
    },
    [offsetX, cardOpacity, snapBack, completeExit],
  );

  const cancelWebDrag = useCallback(() => {
    const wasHorizontal = pointerDragRef.current?.horizontal ?? false;
    releaseWebCapture();
    if (wasHorizontal) snapBack();
  }, [releaseWebCapture, snapBack]);

  const cancelTouchDrag = useCallback(() => {
    const wasHorizontal = touchDragRef.current?.horizontal ?? false;
    touchDragRef.current = null;
    if (wasHorizontal) snapBack();
  }, [snapBack]);

  useEffect(() => {
    mountedRef.current = true;
    if (Platform.OS !== 'web' || typeof window === 'undefined') {
      return () => {
        mountedRef.current = false;
        clearTimers();
      };
    }
    const handleBlur = () => cancelWebDrag();
    window.addEventListener('blur', handleBlur);
    return () => {
      mountedRef.current = false;
      window.removeEventListener('blur', handleBlur);
      releaseWebCapture();
      clearTimers();
    };
  }, [cancelWebDrag, releaseWebCapture, clearTimers]);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (committingRef.current) return;
    if (!e.isPrimary) {
      cancelWebDrag();
      return;
    }
    if (
      e.pointerType === 'mouse' &&
      (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)
    ) {
      return;
    }
    const target = e.target as Element | null;
    if (target?.closest?.(INTERACTIVE_SELECTOR)) return;

    pointerDragRef.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      horizontal: false,
      element: e.currentTarget,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const drag = pointerDragRef.current;
    if (!drag || e.pointerId !== drag.id || committingRef.current) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.horizontal) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < DRAG_LOCK_DISTANCE) return;
      if (Math.abs(dy) >= Math.abs(dx)) {
        cancelWebDrag();
        return;
      }
      drag.horizontal = true;
      cancelAnimation(offsetX);
      try {
        drag.element.setPointerCapture(e.pointerId);
      } catch {
        // Synthetic or detached pointers may not support capture.
      }
    }
    if (!reducedRef.current) {
      offsetX.value = applySwipeResistance(dx);
    }
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const drag = pointerDragRef.current;
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    const locked = drag.horizontal;
    releaseWebCapture();
    if (committingRef.current) return;
    if (locked && canCommitSwipe(dx, dy)) {
      commitSwipe(dx < 0);
    } else if (locked) {
      snapBack();
    }
  };

  const handleLostPointerCapture = (e: PointerEvent<HTMLDivElement>) => {
    const drag = pointerDragRef.current;
    if (drag && e.pointerId === drag.id) {
      cancelWebDrag();
    }
  };

  const cardStyle = useAnimatedStyle(() => {
    const tilt = swipeTiltDeg(offsetX.value);
    return {
      opacity: cardOpacity.value,
      transform: [{ translateX: offsetX.value }, { rotateZ: `${tilt}deg` }],
    };
  });

  const leftCueStyle = useAnimatedStyle(() => {
    const { leftOpacity, leftScale } = swipeCueProgress(offsetX.value);
    return {
      opacity: leftOpacity * cardOpacity.value,
      transform: [{ scale: leftScale }],
    };
  });

  const rightCueStyle = useAnimatedStyle(() => {
    const { rightOpacity, rightScale } = swipeCueProgress(offsetX.value);
    return {
      opacity: rightOpacity * cardOpacity.value,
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
  const leftColor = sorting
    ? colors.focusRing
    : !revealed
      ? colors.primary
      : colors.amber;
  const rightColor = sorting
    ? colors.focusRing
    : !revealed
      ? colors.primary
      : colors.successText;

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
          {Platform.OS === 'web' ? (
            <div
              style={{
                touchAction: 'pan-y pinch-zoom',
                userSelect: 'none',
                WebkitUserSelect: 'none',
              }}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={cancelWebDrag}
              onLostPointerCapture={handleLostPointerCapture}
              onDragStart={(e) => e.preventDefault()}
            >
              <Animated.View {...webDataSet({ swipeCard: 'true' })} style={cardStyle}>
                {children}
              </Animated.View>
            </div>
          ) : (
            <Animated.View
              {...webDataSet({ swipeCard: 'true' })}
              style={cardStyle}
              onTouchStart={({ nativeEvent: e }) => {
                if (committingRef.current) return;
                if (e.touches.length !== 1) return cancelTouchDrag();
                const touch = e.touches[0];
                touchDragRef.current = { x: touch.pageX, y: touch.pageY, horizontal: false };
              }}
              onTouchMove={({ nativeEvent: e }) => {
                const start = touchDragRef.current;
                if (!start || committingRef.current) return;
                if (e.touches.length !== 1) return cancelTouchDrag();
                const dx = e.touches[0].pageX - start.x;
                const dy = e.touches[0].pageY - start.y;
                if (!start.horizontal) {
                  if (Math.max(Math.abs(dx), Math.abs(dy)) < DRAG_LOCK_DISTANCE) return;
                  if (Math.abs(dy) >= Math.abs(dx)) return cancelTouchDrag();
                  start.horizontal = true;
                  cancelAnimation(offsetX);
                }
                if (!reducedRef.current) {
                  offsetX.value = applySwipeResistance(dx);
                }
              }}
              onTouchCancel={cancelTouchDrag}
              onTouchEnd={({ nativeEvent: e }) => {
                const start = touchDragRef.current;
                if (!start) return;
                touchDragRef.current = null;
                const touch = e.changedTouches[0];
                if (committingRef.current || !touch || !start.horizontal || e.touches.length) {
                  if (start.horizontal) snapBack();
                  return;
                }
                const dx = touch.pageX - start.x;
                const dy = touch.pageY - start.y;
                if (canCommitSwipe(dx, dy)) {
                  commitSwipe(dx < 0);
                } else {
                  snapBack();
                }
              }}
            >
              {children}
            </Animated.View>
          )}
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
