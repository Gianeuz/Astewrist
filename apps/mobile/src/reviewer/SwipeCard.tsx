import React, { useRef } from 'react';
import { Animated, Platform, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { webDataSet } from '../theme/responsive';

type Drag = { x: number; y: number; horizontal: boolean };

export function SwipeCard({
  children,
  onSwipe,
}: {
  children: React.ReactNode;
  onSwipe?: (left: boolean) => void;
}) {
  const drag = useRef<Drag | null>(null);
  const offset = useRef(new Animated.Value(0)).current;
  const reduced = useReducedMotion();

  const reset = () => {
    drag.current = null;
    if (reduced) return offset.setValue(0);
    Animated.spring(offset, {
      toValue: 0,
      stiffness: 400,
      damping: 40,
      mass: 1,
      useNativeDriver: Platform.OS !== 'web',
      isInteraction: false,
    }).start();
  };

  return (
    <View {...webDataSet({ studyCard: 'true' })}>
      {!onSwipe ? (
        children
      ) : (
        <Animated.View
          {...webDataSet({ swipeCard: 'true' })}
          style={{ transform: [{ translateX: offset }] }}
          onTouchStart={({ nativeEvent: e }) => {
            if (e.touches.length !== 1) return reset();
            const touch = e.touches[0];
            drag.current = { x: touch.pageX, y: touch.pageY, horizontal: false };
          }}
          onTouchMove={({ nativeEvent: e }) => {
            const start = drag.current;
            if (!start) return;
            if (e.touches.length !== 1) return reset();
            const dx = e.touches[0].pageX - start.x;
            const dy = e.touches[0].pageY - start.y;
            if (!start.horizontal) {
              if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) return;
              if (Math.abs(dy) >= Math.abs(dx)) return reset();
              start.horizontal = true;
            }
            // Follow the finger to the grading threshold, then soften the pull.
            if (!reduced) {
              const distance = Math.abs(dx);
              offset.setValue(
                distance <= 64 ? dx : Math.sign(dx) * (64 + Math.sqrt(distance - 64) * 2),
              );
            }
          }}
          onTouchCancel={reset}
          onTouchEnd={({ nativeEvent: e }) => {
            const start = drag.current;
            if (!start) return;
            const touch = e.changedTouches[0];
            reset();
            if (!touch || !start.horizontal || e.touches.length) return;
            const dx = touch.pageX - start.x;
            if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(touch.pageY - start.y)) {
              onSwipe(dx < 0);
            }
          }}
        >
          {children}
        </Animated.View>
      )}
    </View>
  );
}
