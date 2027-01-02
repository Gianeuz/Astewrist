import React, { createContext, useContext, useEffect, useLayoutEffect, useState } from 'react';
import { useNavigationTour } from './tour/NavigationTourProvider';
import { useIsFocused, useRoute } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import {
  MOTION_DURATION,
  MOTION_EASING,
  resolveDuration,
  useDelayedUnmount,
} from '../theme/motion';
import { webDataSet } from '../theme/responsive';
import { LoadingSkeleton } from './LoadingSkeleton';
import { useAppTheme } from './ui';

const TabReady = createContext<((ready: boolean) => void) | null>(null);

function SkeletonOverlayContent({ name }: { name: string }) {
  return (
    <>
      <LoadingSkeleton shape="header" />
      {name === 'settings' && <LoadingSkeleton shape="settingsProfile" />}
      <LoadingSkeleton
        shape={name === 'session' ? 'form' : 'rows'}
        count={name === 'study' || name === 'log' ? 5 : 3}
      />
    </>
  );
}

function NativeSkeletonOverlay({
  name,
  exiting,
  backgroundColor,
}: {
  name: string;
  exiting: boolean;
  backgroundColor: string;
}) {
  const reduced = Boolean(useReducedMotion());
  const opacity = useSharedValue(exiting ? 0 : 1);

  useEffect(() => {
    const target = exiting ? 0 : 1;
    const duration = resolveDuration(MOTION_DURATION.fast, reduced);
    opacity.set(
      duration === 0
        ? target
        : withTiming(target, { duration, easing: MOTION_EASING.out }),
    );
  }, [exiting, reduced, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        { backgroundColor, padding: 16, gap: 24 },
        animatedStyle,
      ]}
    >
      <SkeletonOverlayContent name={name} />
    </Animated.View>
  );
}

// Expo Router renders an empty scene while downloading a tab's web bundle.
// The layout stays mounted outside that boundary, even on the first visit.
export function TabLoading({
  name,
  children,
  onReady,
}: {
  name: string;
  children: React.ReactNode;
  onReady: (ready: boolean) => void;
}) {
  const focused = useIsFocused();
  const [ready, setReady] = useState(false);
  const { colors } = useAppTheme();
  // With `<Tabs activityEnabled>`, React 19 `<Activity mode="hidden">` defers
  // `useTabReady()` on pre-warmed unvisited tabs until focused. Gate the
  // skeleton overlay on `focused` so hidden tabs never leak pulsing skeletons.
  const { mounted, phase } = useDelayedUnmount(focused && !ready, MOTION_DURATION.fast);
  useEffect(() => {
    if (ready && focused) React.startTransition(() => onReady(true));
  }, [ready, focused, onReady]);
  return (
    <TabReady.Provider value={setReady}>
      <View style={{ flex: 1 }} {...webDataSet({ tabVisible: String(focused && ready) })}>
        {children}
      </View>
      {mounted &&
        (Platform.OS === 'web' ? (
          <View
            pointerEvents="none"
            {...webDataSet(phase === 'closing' ? { skeletonOverlay: 'exiting' } : {})}
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: colors.canvas, padding: 16, gap: 24 },
            ]}
          >
            <SkeletonOverlayContent name={name} />
          </View>
        ) : (
          <NativeSkeletonOverlay
            name={name}
            exiting={phase === 'closing'}
            backgroundColor={colors.canvas}
          />
        ))}
    </TabReady.Provider>
  );
}

export function useTabReady() {
  const signal = useContext(TabReady);
  const { ready } = useNavigationTour();
  const { name } = useRoute();
  const focused = useIsFocused();
  useLayoutEffect(() => {
    if (focused) ready(name);
  }, [focused, name, ready]);
  useLayoutEffect(() => {
    signal?.(true);
  }, [signal]);
}
