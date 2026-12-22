import React, { useEffect } from 'react';
import { Platform, View } from 'react-native';
import Reanimated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { MOTION_DURATION, MOTION_EASING, resolveDuration } from '../../theme/motion';
import { webDataSet } from '../../theme/responsive';
import { useAppTheme } from './hooks';

function NativeProgressBar({
  clamped,
  fillColor,
  trackColor,
}: {
  clamped: number;
  fillColor: string;
  trackColor: string;
}) {
  const reduced = Boolean(useReducedMotion());
  const trackWidth = useSharedValue(0);
  const progress = useSharedValue(clamped);

  useEffect(() => {
    const duration = resolveDuration(MOTION_DURATION.normal, reduced);
    progress.value =
      duration === 0 ? clamped : withTiming(clamped, { duration, easing: MOTION_EASING.out });
  }, [clamped, reduced, progress]);

  const fillStyle = useAnimatedStyle(() => ({
    opacity: trackWidth.value > 0 ? 1 : 0,
    transform: [{ translateX: ((progress.value - 100) / 100) * trackWidth.value }],
  }));

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: clamped }}
      onLayout={({ nativeEvent }) => {
        const nextWidth = nativeEvent.layout.width;
        if (nextWidth > 0 && nextWidth !== trackWidth.value) {
          trackWidth.value = nextWidth;
        }
      }}
      style={{ height: 7, borderRadius: 4, overflow: 'hidden', backgroundColor: trackColor }}
    >
      <Reanimated.View
        style={[
          {
            width: '100%',
            height: '100%',
            borderRadius: 4,
            backgroundColor: fillColor,
          },
          fillStyle,
        ]}
      />
    </View>
  );
}

export function ProgressBar({
  value,
  color,
  crashed = false,
}: {
  value: number;
  color?: string;
  crashed?: boolean;
}) {
  const { colors } = useAppTheme();
  const clamped = Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0));
  const fillColor = crashed ? colors.danger : (color ?? colors.primary);
  if (Platform.OS !== 'web') {
    return (
      <NativeProgressBar clamped={clamped} fillColor={fillColor} trackColor={colors.surfaceMuted} />
    );
  }
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: clamped }}
      style={{
        height: 7,
        borderRadius: 4,
        overflow: 'hidden',
        backgroundColor: colors.surfaceMuted,
      }}
    >
      <View
        {...webDataSet({ motion: 'progress' })}
        style={{
          height: '100%',
          borderRadius: 4,
          backgroundColor: fillColor,
          transform: [{ translateX: `${clamped - 100}%` }],
        }}
      />
    </View>
  );
}

export function SessionProgress({ percent, crashed }: { percent: number; crashed: boolean }) {
  return <ProgressBar value={percent} crashed={crashed} />;
}
