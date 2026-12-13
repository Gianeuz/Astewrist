import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  isDesktopChassisViewport,
  useResponsiveLayout,
  webDataSet,
} from '../theme/responsive';
import { useAppTheme } from './ui';

export { isDesktopChassisViewport, useResponsiveLayout };

/**
 * On wide, tall desktop browsers (>=768x640), frames Pabantay cleanly in a mobile prototype chassis
 * inspired by the Pagising showcase deck. On phones (portrait or landscape) & smaller viewports,
 * fills 100% edge-to-edge so AppHeader/Tabs own top & bottom safe areas cleanly.
 */
export function MobileFrame({ children }: { children: React.ReactNode }) {
  const theme = useAppTheme();
  const { viewportHeight, isDesktopChassis } = useResponsiveLayout();

  if (!isDesktopChassis) {
    if (Platform.OS === 'web') {
      return (
        <View
          {...webDataSet({ safeArea: 'root' })}
          style={[styles.nativeRoot, { backgroundColor: theme.colors.canvas }]}
        >
          {children}
        </View>
      );
    }

    return (
      <SafeAreaView
        edges={['left', 'right']}
        style={[styles.nativeRoot, { backgroundColor: theme.colors.canvas }]}
      >
        {children}
      </SafeAreaView>
    );
  }

  return (
    <View style={[styles.webBackdrop, { backgroundColor: theme.colors.webBackdrop }]}>
      <View
        {...webDataSet({ desktopChassis: 'true' })}
        style={[
          styles.phoneChassis,
          {
            backgroundColor: theme.colors.canvas,
            borderColor: theme.colors.borderStrong,
            height: Math.min(860, Math.max(480, viewportHeight - 32)),
          },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  nativeRoot: {
    flex: 1,
    width: '100%',
  },
  webBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  phoneChassis: {
    width: 412,
    maxWidth: '100%',
    maxHeight: '100%',
    borderRadius: 32,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#092230',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.22,
    shadowRadius: 38,
    elevation: 14,
  },
});
