import React, { useEffect } from 'react';
import { AccessibilityInfo, Platform, Text } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { pendingSessionEnd, useAstewristStore } from '../store/useAstewristStore';
import { MOTION_DURATION, MOTION_EASING, useMotionDuration } from '../theme/motion';

export function useEndAlert(id: string) {
  const alertId = useAstewristStore((s) => pendingSessionEnd(s, id));
  if (!alertId) return undefined;
  return () => {
    // Recheck after a simultaneous wrist tap or a session replacement.
    const state = useAstewristStore.getState();
    if (pendingSessionEnd(state, id) === alertId) state.confirmAlertById(alertId, 'phone_ui');
  };
}

export function CompletionMark({
  animate,
  size,
  color,
  announcement,
}: {
  animate: boolean;
  size: number;
  color: string;
  announcement: string;
}) {
  const duration = useMotionDuration(MOTION_DURATION.normal);
  const progress = useSharedValue(animate && duration ? 0 : 1);
  const [message, setMessage] = React.useState('');
  useEffect(() => {
    if (!animate) return;
    progress.set(duration ? withTiming(1, { duration, easing: MOTION_EASING.out }) : 1);
    if (Platform.OS === 'web') setMessage(announcement);
    else AccessibilityInfo.announceForAccessibility(announcement);
    // Announce once on the transition, never on acknowledgement or locale changes.
  }, []);
  const style = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ scale: 0.9 + 0.1 * progress.get() }],
  }));
  return (
    <Animated.View style={style}>
      <Ionicons name="checkmark-circle" size={size} color={color} />
      {Platform.OS === 'web' && (
        <Text
          aria-live="polite"
          style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 }}
        >
          {message}
        </Text>
      )}
    </Animated.View>
  );
}
