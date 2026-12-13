import React from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme } from './ui';

/**
 * On wide desktop browsers (>560px), frames Pabantay cleanly in a mobile prototype chassis
 * inspired by the Pagising showcase deck. On phones & narrow viewports, fills 100% edge-to-edge.
 */
export function MobileFrame({ children }: { children: React.ReactNode }) {
  const theme = useAppTheme();
  const { width, height } = useWindowDimensions();
  const isDesktopWeb = Platform.OS === 'web' && width > 560;

  if (!isDesktopWeb) {
    return (
      <SafeAreaView
        edges={['top', 'left', 'right']}
        style={[styles.nativeRoot, { backgroundColor: theme.colors.canvas }]}
      >
        {children}
      </SafeAreaView>
    );
  }

  return (
    <View style={[styles.webBackdrop, { backgroundColor: theme.colors.webBackdrop }]}>
      <View
        style={[
          styles.phoneChassis,
          {
            backgroundColor: theme.colors.canvas,
            borderColor: theme.colors.borderStrong,
            height: Math.min(860, Math.max(660, height - 40)),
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
