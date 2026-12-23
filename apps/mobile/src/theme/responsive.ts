import { AccessibilityInfo, Platform, useWindowDimensions, type ViewStyle } from 'react-native';

export function isDesktopChassisViewport(width: number, height: number): boolean {
  // Require both tablet/desktop width AND tall enough height so phones in landscape
  // (e.g. 844x390) and short browser windows stay edge-to-edge without vertical clipping.
  return Platform.OS === 'web' && width >= 768 && height >= 640;
}

export function useResponsiveLayout() {
  const { width, height } = useWindowDimensions();
  const isDesktopChassis = isDesktopChassisViewport(width, height);
  const effectiveWidth = isDesktopChassis ? 404 : width;
  const effectiveHeight = isDesktopChassis ? Math.min(860, height - 32) : height;

  return {
    width: effectiveWidth,
    height: effectiveHeight,
    viewportWidth: width,
    viewportHeight: height,
    isDesktopChassis,
    isUltraNarrow: effectiveWidth < 350,
    isCompactWidth: effectiveWidth < 390,
    isShortHeight: effectiveHeight < 520,
  };
}

/**
 * Attaches React Native Web `dataSet` attributes (`data-*`) on web only, no-op on native.
 */
export function webDataSet(attrs: Record<string, string>): Record<string, unknown> {
  if (Platform.OS !== 'web') return {};
  return { dataSet: attrs };
}

// Share one native accessibility listener across all press callbacks.
let reducePressMotion = false;
if (Platform.OS !== 'web') {
  void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
    reducePressMotion = value;
  });
  AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => {
    reducePressMotion = value;
  });
}

/**
 * Immediate scale feedback on native press; web uses CSS `:active` for 0ms pointer-down response.
 */
export function nativePressStyle(pressed: boolean): ViewStyle | undefined {
  if (!pressed || Platform.OS === 'web') return undefined;
  return reducePressMotion ? { opacity: 0.75 } : { transform: [{ scale: 0.97 }] };
}
