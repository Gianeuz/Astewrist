import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { DARK_THEME, LIGHT_THEME } from '../../theme/tokens';
import { webDataSet } from '../../theme/responsive';
import { useAppTheme } from './hooks';

export function ThemeToggleIcon({ size = 18 }: { size?: number }) {
  const dark = useAppTheme().mode === 'dark';
  const sun = <Ionicons name="sunny-outline" size={size} color={DARK_THEME.colors.amber} />;
  const moon = <Ionicons name="moon-outline" size={size} color={LIGHT_THEME.colors.primary} />;
  if (Platform.OS !== 'web') return dark ? sun : moon;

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
