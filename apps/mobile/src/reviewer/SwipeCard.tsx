import React, { useRef, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../components/ui';
import { Animated, Platform, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { webDataSet } from '../theme/responsive';

const threshold = 64;
const canCommit = (dx: number, dy: number) =>
  Math.abs(dx) > threshold && Math.abs(dx) > Math.abs(dy);

type Drag = { x: number; y: number; horizontal: boolean };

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
  const [cue, setCue] = useState<'left' | 'right' | null>(null);
  const drag = useRef<Drag | null>(null);
  const offset = useRef(new Animated.Value(0)).current;
  const reduced = useReducedMotion();
  const leftCue = cue === 'left';
  const icon = sorting
    ? leftCue
      ? 'arrow-back-circle'
      : 'arrow-forward-circle'
    : !revealed
      ? 'eye-outline'
      : leftCue
        ? 'refresh'
        : 'checkmark-circle';
  const cueColor = sorting
    ? colors.focusRing
    : !revealed
      ? colors.primary
      : leftCue
        ? colors.amber
        : colors.successText;

  const reset = () => {
    drag.current = null;
    setCue(null);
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
      {cue && (
        <View
          pointerEvents="none"
          aria-hidden
          style={{ position: 'absolute', top: 18, [cue === 'left' ? 'right' : 'left']: 14 }}
        >
          <Ionicons name={icon} size={28} color={cueColor} />
        </View>
      )}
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
              setCue(canCommit(dx, dy) ? (dx < 0 ? 'left' : 'right') : null);
              const distance = Math.abs(dx);
              offset.setValue(
                distance <= threshold
                  ? dx
                  : Math.sign(dx) * (threshold + Math.sqrt(distance - threshold) * 2),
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
            if (canCommit(dx, touch.pageY - start.y)) {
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
