import React from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  Text,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { nativePressStyle, webDataSet } from '../../theme/responsive';
import { useAppTheme } from './hooks';
import { styles } from './styles';

export function ActionButton({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  loading = false,
  compact = false,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'amber' | 'secondary' | 'outline' | 'danger' | 'ghost';
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  loading?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useAppTheme();

  const palette = {
    primary: {
      bg: theme.colors.primary,
      pressed: theme.colors.primaryPressed,
      fg: theme.colors.primaryTextOn,
      border: 'transparent',
      borderWidth: 0,
    },
    amber: {
      bg: theme.colors.amber,
      pressed: theme.colors.amberPressed,
      fg: theme.colors.amberTextOn,
      border: 'transparent',
      borderWidth: 0,
    },
    secondary: {
      bg: theme.colors.primarySoft,
      pressed: theme.colors.surfaceMuted,
      fg: theme.colors.actionText,
      border: theme.mode === 'dark' ? theme.colors.border : 'transparent',
      borderWidth: 1,
    },
    outline: {
      bg: 'transparent',
      pressed: theme.colors.surfaceMuted,
      fg: theme.colors.actionText,
      border: theme.colors.primary,
      borderWidth: 1.5,
    },
    danger: {
      bg: theme.colors.danger,
      pressed: '#C22230',
      fg: '#FFFFFF',
      border: 'transparent',
      borderWidth: 0,
    },
    ghost: {
      bg: 'transparent',
      pressed: theme.colors.surfaceMuted,
      fg: theme.colors.actionText,
      border: 'transparent',
      borderWidth: 0,
    },
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      {...(variant !== 'ghost' ? webDataSet({ glass: 'control' }) : {})}
      accessibilityLabel={label}
      accessibilityState={{ busy: loading }}
      aria-busy={loading}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        compact && styles.buttonCompact,
        {
          backgroundColor: pressed ? palette.pressed : palette.bg,
          borderColor: palette.border,
          borderWidth: palette.borderWidth,
          opacity: disabled && !loading ? 0.5 : 1,
        },
        nativePressStyle(pressed),
        Platform.OS === 'web' && ({ outlineColor: theme.colors.focusRing } as ViewStyle),
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={palette.fg} />
      ) : icon ? (
        <Ionicons name={icon} size={16} color={palette.fg} />
      ) : null}
      <Text style={[styles.buttonText, compact && styles.buttonTextCompact, { color: palette.fg }]}>
        {label}
      </Text>
    </Pressable>
  );
}
