import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Platform, View, type DimensionValue } from 'react-native';
import { webDataSet } from '../theme/responsive';
import { useAppTheme, useT } from './ui';

type Shape = 'header' | 'profile' | 'settingsProfile' | 'rows' | 'pairing' | 'form' | 'button';

export function LoadingSkeleton({ shape, count = 3 }: { shape: Shape; count?: number }) {
  const { colors } = useAppTheme();
  const tr = useT();
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    // CSS handles the web pulse without running JS on every frame.
    if (Platform.OS === 'web') return;
    const timing = (toValue: number) =>
      Animated.timing(opacity, {
        toValue,
        duration: 750,
        useNativeDriver: true,
        isInteraction: false,
      });
    const pulse = Animated.loop(Animated.sequence([timing(0.5), timing(1)]));
    let active = true;
    const update = (reduced: boolean) => {
      if (!active) return;
      pulse.reset();
      opacity.setValue(1);
      if (!reduced) pulse.start();
    };
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', update);
    void AccessibilityInfo.isReduceMotionEnabled()
      .then(update)
      .catch(() => {});
    return () => {
      active = false;
      subscription?.remove();
      pulse.stop();
    };
  }, [opacity]);

  const block = (width: DimensionValue, height: number, borderRadius = 8) => (
    <View style={{ width, height, borderRadius, backgroundColor: colors.borderStrong }} />
  );
  return (
    <Animated.View
      {...webDataSet({ motion: 'skeleton' })}
      accessible
      accessibilityLabel={tr('auth.pending')}
      aria-busy={true}
      pointerEvents="none"
      style={{
        opacity,
        width: '100%',
        gap: 12,
        alignItems: shape === 'profile' || shape === 'settingsProfile' ? 'center' : 'stretch',
      }}
    >
      {shape === 'header' && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {block(36, 36, 11)}
          <View style={{ flex: 1, gap: 7 }}>
            {block('54%', 15)}
            {block('80%', 10)}
          </View>
          {block(38, 38, 12)}
          {block(38, 38, 12)}
        </View>
      )}
      {shape === 'settingsProfile' && (
        <>
          {block(96, 96, 32)}
          {block('54%', 20)}
          <View style={{ alignItems: 'center', gap: 8 }}>
            {block(136, 44, 12)}
            {block(94, 22, 12)}
          </View>
        </>
      )}
      {shape === 'profile' && (
        <>
          {block(80, 80, 26)}
          {block('45%', 21)}
          {block('60%', 13)}
          {block(94, 22, 12)}
        </>
      )}
      {shape === 'rows' &&
        Array.from({ length: count }, (_, i) => (
          <View
            key={i}
            style={{
              padding: 14,
              gap: 12,
              backgroundColor: colors.surface,
              borderRadius: 16,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            {block(38, 38, 12)}
            <View style={{ flex: 1, gap: 9 }}>
              {block(i % 2 ? '68%' : '50%', 14)}
              {block(i % 2 ? '80%' : '94%', 11)}
            </View>
            {block(42, 18, 10)}
          </View>
        ))}
      {shape === 'pairing' && (
        <>
          {block(114, 23)}
          {block('93%', 10)}
          {block('38%', 10)}
        </>
      )}
      {shape === 'form' && (
        <>
          {block('38%', 13)}
          {block('100%', 48, 12)}
          {block('54%', 13)}
          {block('100%', 48, 12)}
          {block('100%', 48, 12)}
        </>
      )}
      {shape === 'button' && block('100%', 40, 12)}
    </Animated.View>
  );
}
