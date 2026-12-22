import React from 'react';
import { Text, type PressableProps } from 'react-native';
import { TYPE } from '../../theme/tokens';
import { useResponsiveLayout } from '../../theme/responsive';

export function formatRelativeTime(timestampMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return 'Yesterday';
}

export function Countdown({ seconds, color }: { seconds: number; color: string }) {
  const { isCompactWidth } = useResponsiveLayout();
  return (
    <Text
      accessibilityRole="timer"
      numberOfLines={1}
      adjustsFontSizeToFit
      style={[
        TYPE.countdown,
        { color, textAlign: 'center' },
        seconds >= 3600 && isCompactWidth && { fontSize: 40 },
      ]}
    >
      {formatDuration(seconds)}
    </Text>
  );
}

export function formatDuration(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export type FocusPressableProps = PressableProps;
