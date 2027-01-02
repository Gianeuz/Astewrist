import React, { useCallback, useEffect, useMemo, useRef, type ReactElement } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import {
  cancelAnimation,
  useReducedMotion,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { MOTION_SPRING } from '../theme/motion';

export type SlideTrackProps = {
  children: ReactElement;
  selected: number;
  count: number;
  tabs?: boolean;
  onSelect: (index: number) => void | boolean;
  /** Optional UI-thread continuous slot position (0..count-1) driven while dragging. */
  slidePosition?: SharedValue<number>;
  /** Optional UI-thread target index set on drag commit so router sync avoids restarting the spring. */
  pendingTarget?: SharedValue<number>;
  /** Optional UI-thread flag indicating an active horizontal scrub gesture. */
  isDragging?: SharedValue<boolean>;
  /** Horizontal inner track inset in px (e.g. pill dock padding). */
  inset?: number;
  /** Disables pan scrubbing (e.g. while a custom tour overlay owns tab buttons). */
  disabled?: boolean;
};

const VERTICAL_CANCEL_SLOP = 32;
const MAX_SLOT_VELOCITY = 24;

export function SlideTrack({
  children,
  selected,
  count,
  onSelect,
  slidePosition,
  pendingTarget,
  isDragging,
  inset = 4,
  disabled = false,
}: SlideTrackProps) {
  const reduced = Boolean(useReducedMotion());
  const trackWidth = useSharedValue(0);
  const trackHeight = useSharedValue(0);
  const selectedSV = useSharedValue(selected);
  const didActivate = useSharedValue(false);

  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  useEffect(() => {
    selectedSV.set(selected);
  }, [selected, selectedSV]);

  const commitSelect = useCallback(
    (nextIndex: number) => {
      const result = onSelectRef.current(nextIndex);
      if (result === false) {
        pendingTarget?.set(-1);
        if (slidePosition) {
          const fallback = selectedRef.current;
          slidePosition.set(
            reducedRef.current ? fallback : withSpring(fallback, MOTION_SPRING.segment),
          );
        }
      }
    },
    [pendingTarget, slidePosition],
  );

  const handleLayout = useCallback(
    ({ nativeEvent }: LayoutChangeEvent) => {
      const { width, height } = nativeEvent.layout;
      if (width > 0) trackWidth.set(width);
      if (height > 0) trackHeight.set(height);
    },
    [trackWidth, trackHeight],
  );

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .enabled(!disabled && count > 1)
        .maxPointers(1)
        .activeOffsetX([-8, 8])
        .failOffsetY([-10, 10])
        .onStart((e) => {
          const w = trackWidth.get();
          const h = trackHeight.get();
          const innerW = w - inset * 2;
          if (innerW <= 0 || count <= 1) return;

          didActivate.set(true);
          isDragging?.set(true);

          if (slidePosition) {
            cancelAnimation(slidePosition);
            const slotW = innerW / count;
            const outside = h > 0 && (e.y < -VERTICAL_CANCEL_SLOP || e.y > h + VERTICAL_CANCEL_SLOP);
            const raw = (e.x - inset) / slotW - 0.5;
            const clamped = Math.max(0, Math.min(count - 1, raw));
            const nextSlot = outside ? selectedSV.get() : reduced ? Math.round(clamped) : clamped;
            slidePosition.set(nextSlot);
          }
        })
        .onUpdate((e) => {
          if (!didActivate.get() || !slidePosition) return;
          const w = trackWidth.get();
          const h = trackHeight.get();
          const innerW = w - inset * 2;
          if (innerW <= 0 || count <= 1) return;

          const slotW = innerW / count;
          const outside = h > 0 && (e.y < -VERTICAL_CANCEL_SLOP || e.y > h + VERTICAL_CANCEL_SLOP);
          const raw = (e.x - inset) / slotW - 0.5;
          const clamped = Math.max(0, Math.min(count - 1, raw));
          const nextSlot = outside ? selectedSV.get() : reduced ? Math.round(clamped) : clamped;
          slidePosition.set(nextSlot);
        })
        .onEnd((e, success) => {
          if (!didActivate.get()) return;
          didActivate.set(false);
          isDragging?.set(false);

          const w = trackWidth.get();
          const h = trackHeight.get();
          const innerW = w - inset * 2;
          const current = selectedSV.get();

          if (innerW <= 0 || count <= 1) {
            if (slidePosition) {
              slidePosition.set(
                reduced ? current : withSpring(current, MOTION_SPRING.segment),
              );
            }
            return;
          }

          const slotW = innerW / count;
          const outside = h > 0 && (e.y < -VERTICAL_CANCEL_SLOP || e.y > h + VERTICAL_CANCEL_SLOP);
          const raw = (e.x - inset) / slotW - 0.5;
          const clamped = Math.max(0, Math.min(count - 1, raw));
          const target = !success || outside ? current : Math.round(clamped);

          if (slidePosition) {
            const slotVelocity =
              slotW > 0
                ? Math.max(-MAX_SLOT_VELOCITY, Math.min(MAX_SLOT_VELOCITY, e.velocityX / slotW))
                : 0;
            slidePosition.set(
              reduced
                ? target
                : withSpring(target, { ...MOTION_SPRING.segment, velocity: slotVelocity }),
            );
          }

          if (target !== current) {
            pendingTarget?.set(target);
            scheduleOnRN(commitSelect, target);
          }
        })
        .onFinalize(() => {
          if (!didActivate.get()) return;
          didActivate.set(false);
          isDragging?.set(false);
          if (slidePosition) {
            const current = selectedSV.get();
            slidePosition.set(
              reduced ? current : withSpring(current, MOTION_SPRING.segment),
            );
          }
        }),
    [
      disabled,
      count,
      inset,
      reduced,
      trackWidth,
      trackHeight,
      selectedSV,
      didActivate,
      slidePosition,
      pendingTarget,
      isDragging,
      commitSelect,
    ],
  );

  return (
    <GestureDetector gesture={pan}>
      <View collapsable={false} onLayout={handleLayout}>
        {children}
      </View>
    </GestureDetector>
  );
}
