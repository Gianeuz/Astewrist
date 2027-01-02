import React, { useEffect, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import Reanimated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { AppIcon } from '../icons';
import { useIsFocused } from 'expo-router';
import {
  MOTION_DURATION,
  MOTION_EASING,
  resolveDuration,
  useDelayedUnmount,
  type OverlayPhase,
} from '../../theme/motion';
import { webDataSet } from '../../theme/responsive';
import { useAstewristStore } from '../../store/useAstewristStore';
import { useAppTheme } from './hooks';
import { styles } from './styles';

function NativeToastView({
  phase,
  bg,
  border,
  children,
}: React.PropsWithChildren<{ phase: OverlayPhase; bg: string; border: string }>) {
  const reduced = Boolean(useReducedMotion());
  const progress = useSharedValue(reduced ? 1 : 0);

  useEffect(() => {
    const target = phase === 'open' ? 1 : 0;
    const duration = resolveDuration(MOTION_DURATION.fast, reduced);
    progress.set(
      duration === 0 ? target : withTiming(target, { duration, easing: MOTION_EASING.out }),
    );
  }, [phase, reduced, progress]);

  const animatedStyle = useAnimatedStyle(
    () => {
      const value = progress.get();
      return {
        opacity: value,
        transform: [
          {
            translateY: reduced ? 0 : (1 - value) * (phase === 'closing' ? -4 : 5),
          },
        ],
      };
    },
    [reduced, phase],
  );

  return (
    <Reanimated.View
      pointerEvents={phase === 'closing' ? 'none' : 'auto'}
      style={[styles.toast, { backgroundColor: bg, borderColor: border }, animatedStyle]}
    >
      {children}
    </Reanimated.View>
  );
}

export function ToastBanner({
  message,
  tone = 'success',
}: {
  message: string | null;
  tone?: 'success' | 'warning';
}) {
  const theme = useAppTheme();
  const focused = useIsFocused();
  const isGlobalToast = useAstewristStore((s) => !!message && s.lastToastMessage === message);
  const clearToast = useAstewristStore((s) => s.clearToast);
  const { mounted, phase } = useDelayedUnmount(Boolean(message), MOTION_DURATION.fast);
  const [rendered, setRendered] = useState<{
    message: string;
    tone: 'success' | 'warning';
  } | null>(() => (message ? { message, tone } : null));

  if (message && (rendered?.message !== message || rendered?.tone !== tone)) {
    setRendered({ message, tone });
  }

  useEffect(() => {
    if (!focused || !isGlobalToast) return;
    const timer = setTimeout(clearToast, 4000);
    return () => {
      clearTimeout(timer);
      if (useAstewristStore.getState().lastToastMessage === message) clearToast();
    };
  }, [focused, isGlobalToast, message, clearToast]);

  const active = message ? { message, tone } : rendered;
  if (!mounted || !active) return null;

  const bg = active.tone === 'warning' ? theme.colors.warningBg : theme.colors.successBg;
  const fg = active.tone === 'warning' ? theme.colors.warningText : theme.colors.successText;
  const border =
    active.tone === 'warning' ? theme.colors.warningBorder : theme.colors.successBorder;

  const content = (
    <>
      <AppIcon
        name={active.tone === 'warning' ? 'alert-circle-outline' : 'checkmark-circle-outline'}
        size={16}
        color={fg}
      />
      <Text
        accessibilityLiveRegion="polite"
        accessibilityRole={active.tone === 'warning' ? 'alert' : undefined}
        style={[styles.toastText, { color: fg }]}
      >
        {active.message}
      </Text>
    </>
  );

  if (Platform.OS !== 'web') {
    return (
      <NativeToastView phase={phase} bg={bg} border={border}>
        {content}
      </NativeToastView>
    );
  }

  return (
    <View
      {...webDataSet({ motion: phase === 'closing' ? 'notice-out' : 'notice' })}
      style={[styles.toast, { backgroundColor: bg, borderColor: border }]}
    >
      {content}
    </View>
  );
}
