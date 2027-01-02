import { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { AppIcon } from '../icons';
import { MOTION_DURATION, MOTION_EASING, resolveDuration } from '../../theme/motion';
import { DARK_THEME, LIGHT_THEME } from '../../theme/tokens';
import { webDataSet } from '../../theme/responsive';
import { useAppTheme } from './hooks';

function NativeThemeToggleIcon({
  dark,
  size,
  sun,
  moon,
}: {
  dark: boolean;
  size: number;
  sun: React.ReactNode;
  moon: React.ReactNode;
}) {
  const reduced = Boolean(useReducedMotion());
  const transformProgress = useSharedValue(dark ? 1 : 0);
  const opacityProgress = useSharedValue(dark ? 1 : 0);

  useEffect(() => {
    const target = dark ? 1 : 0;
    const transformDuration = resolveDuration(MOTION_DURATION.theme, reduced);
    const opacityDuration = resolveDuration(160, reduced);

    if (transformDuration === 0) {
      transformProgress.set(target);
      opacityProgress.set(target);
      return;
    }

    transformProgress.set(
      withTiming(target, {
        duration: transformDuration,
        easing: MOTION_EASING.inOut,
      }),
    );
    opacityProgress.set(
      withTiming(target, {
        duration: opacityDuration,
        easing: MOTION_EASING.out,
      }),
    );
  }, [dark, reduced, transformProgress, opacityProgress]);

  const sunStyle = useAnimatedStyle(() => {
    const p = transformProgress.get();
    return {
      opacity: opacityProgress.get(),
      transform: [
        { rotate: `${interpolate(p, [0, 1], [70, 0])}deg` },
        { scale: interpolate(p, [0, 1], [0.45, 1]) },
      ],
    };
  });

  const moonStyle = useAnimatedStyle(() => {
    const p = transformProgress.get();
    return {
      opacity: 1 - opacityProgress.get(),
      transform: [
        { rotate: `${interpolate(p, [0, 1], [0, -55])}deg` },
        { scale: interpolate(p, [0, 1], [1, 0.45]) },
      ],
    };
  });

  return (
    <View aria-hidden pointerEvents="none" style={{ width: size, height: size }}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.layer, sunStyle]}>
        {sun}
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, styles.layer, moonStyle]}>
        {moon}
      </Animated.View>
    </View>
  );
}

export function ThemeToggleIcon({ size = 18 }: { size?: number }) {
  const dark = useAppTheme().mode === 'dark';
  const sun = <AppIcon name="sunny-outline" size={size} color={DARK_THEME.colors.amber} />;
  const moon = <AppIcon name="moon-outline" size={size} color={LIGHT_THEME.colors.primary} />;

  if (Platform.OS !== 'web') {
    return <NativeThemeToggleIcon dark={dark} size={size} sun={sun} moon={moon} />;
  }

  // Keep both layers mounted so a second tap can reverse the motion in place.
  return (
    <View aria-hidden pointerEvents="none" style={{ width: size, height: size }}>
      <View {...webDataSet({ themeIcon: 'sun' })} style={StyleSheet.absoluteFill}>
        {sun}
      </View>
      <View {...webDataSet({ themeIcon: 'moon' })} style={StyleSheet.absoluteFill}>
        {moon}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
