import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Line, Rect } from 'react-native-svg';
import {
  HAPTIC_PATTERNS,
  getWaveformDurationMs,
  type EscalationStage,
  type HapticPatternId,
} from '@astewrist/core';
import { useAppTheme } from './hooks';

export interface HapticWaveformSvgProps {
  patternId: HapticPatternId;
  stage?: EscalationStage;
  color?: string;
  trackColor?: string;
  width?: number;
  height?: number;
  /** Runs a 120Hz GPU-composited playback sweep synchronized to the pattern's ON/OFF rhythm. */
  active?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export interface WaveformBar {
  x: number;
  y: number;
  width: number;
  height: number;
  rx: number;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function buildWaveformBars(
  waveformMs: readonly number[],
  width: number,
  height: number,
  intensityPct: number,
  escalating: boolean,
): { padX: number; baselineY: number; bars: WaveformBar[] } {
  const padX = Math.max(2, Math.round(height * 0.15));
  const usableWidth = Math.max(1, width - padX * 2);
  const totalMs = Math.max(1, getWaveformDurationMs(waveformMs));
  const baselineY = round2(height / 2);
  const maxBarH = Math.max(4, height - 4);
  const intensityNorm = Math.max(0.45, Math.min(1, intensityPct / 100));

  let pulseCount = 0;
  for (let i = 0; i < waveformMs.length; i += 2) {
    if ((waveformMs[i] ?? 0) > 0) pulseCount += 1;
  }

  const bars: WaveformBar[] = [];
  let cursorMs = 0;
  let pulseIdx = 0;

  for (let i = 0; i < waveformMs.length; i++) {
    const segMs = Math.max(0, waveformMs[i] ?? 0);
    if (i % 2 === 0 && segMs > 0) {
      const rawX = padX + (cursorMs / totalMs) * usableWidth;
      const rawW = (segMs / totalMs) * usableWidth;
      const barW = Math.max(3, Math.min(usableWidth, rawW));
      const clampedX = Math.min(rawX, width - padX - barW);
      const escalationScale =
        escalating && pulseCount > 1
          ? 0.78 + (0.22 * pulseIdx) / (pulseCount - 1)
          : 1;
      const barH = Math.max(4, maxBarH * (0.45 + 0.55 * intensityNorm) * escalationScale);
      const y = (height - barH) / 2;
      const rx = Math.min(barW / 2, barH / 2, 3);

      bars.push({
        x: round2(clampedX),
        y: round2(y),
        width: round2(barW),
        height: round2(barH),
        rx: round2(rx),
      });
      pulseIdx += 1;
    }
    cursorMs += segMs;
  }

  return { padX, baselineY, bars };
}

function PlaybackSweep({
  width,
  padX,
  color,
  cycleMs,
  repeatGapMs,
}: {
  width: number;
  padX: number;
  color: string;
  cycleMs: number;
  repeatGapMs: number;
}) {
  const progress = useSharedValue(0);
  const beamWidth = Math.max(6, Math.min(16, Math.round(width * 0.14)));
  const travelStart = padX - beamWidth;
  const travelEnd = width - padX;
  const activeDuration = Math.max(180, cycleMs);
  const gapDuration = Math.max(120, Math.min(repeatGapMs, 950));

  useEffect(() => {
    cancelAnimation(progress);
    progress.set(0);
    progress.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: activeDuration, easing: Easing.linear }),
          withTiming(1, { duration: gapDuration }),
          withTiming(0, { duration: 0 }),
        ),
        -1,
        false,
      ),
    );
    return () => {
      cancelAnimation(progress);
    };
  }, [activeDuration, gapDuration, progress]);

  const beamStyle = useAnimatedStyle(() => {
    const p = progress.get();
    const tx = travelStart + p * (travelEnd - travelStart);
    const fadeIn = p < 0.08 ? p / 0.08 : 1;
    const fadeOut = p > 0.9 ? (1 - p) / 0.1 : 1;
    return {
      opacity: Math.max(0, Math.min(1, fadeIn * fadeOut)),
      transform: [{ translateX: tx }],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.sweepWrap,
        { width: beamWidth },
        beamStyle,
      ]}
    >
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: color, opacity: 0.28, borderRadius: beamWidth / 2 },
        ]}
      />
      <View style={[styles.sweepNeedle, { backgroundColor: color }]} />
    </Animated.View>
  );
}

/**
 * Lossless vector pulse waveform driven directly by `@astewrist/core`'s
 * `HAPTIC_PATTERNS[patternId].waveformsMs[stage]` timing array.
 */
export const HapticWaveformSvg = React.memo(function HapticWaveformSvg({
  patternId,
  stage = 2,
  color,
  trackColor,
  width = 88,
  height = 20,
  active = false,
  style,
  accessibilityLabel,
}: HapticWaveformSvgProps) {
  const theme = useAppTheme();
  const reduced = Boolean(useReducedMotion());
  const spec = HAPTIC_PATTERNS[patternId];
  const waveformMs = spec.waveformsMs[stage];
  const intensityPct = spec.baseIntensityPct[stage];
  const cycleMs = getWaveformDurationMs(waveformMs);
  const repeatGapMs = spec.repeatGapMs[stage];

  const resolvedColor = color ?? theme.colors.amber;
  const resolvedTrack = trackColor ?? resolvedColor;

  const { padX, baselineY, bars } = useMemo(
    () => buildWaveformBars(waveformMs, width, height, intensityPct, spec.escalating),
    [waveformMs, width, height, intensityPct, spec.escalating],
  );

  return (
    <View
      accessible={Boolean(accessibilityLabel)}
      accessibilityLabel={accessibilityLabel}
      style={[styles.container, { width, height }, style]}
    >
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <Line
          x1={padX}
          y1={baselineY}
          x2={width - padX}
          y2={baselineY}
          stroke={resolvedTrack}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeOpacity={0.28}
        />
        {bars.map((bar, index) => (
          <Rect
            key={index}
            x={bar.x}
            y={bar.y}
            width={bar.width}
            height={bar.height}
            rx={bar.rx}
            ry={bar.rx}
            fill={resolvedColor}
          />
        ))}
      </Svg>
      {active && !reduced ? (
        <PlaybackSweep
          width={width}
          padX={padX}
          color={resolvedColor}
          cycleMs={cycleMs}
          repeatGapMs={repeatGapMs}
        />
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  sweepWrap: {
    position: 'absolute',
    left: 0,
    top: 1,
    bottom: 1,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  sweepNeedle: {
    width: 2,
    height: '100%',
    borderRadius: 1,
    opacity: 0.95,
  },
});
