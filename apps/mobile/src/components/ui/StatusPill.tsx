import React from 'react';
import { Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useAppTheme } from './hooks';
import { styles } from './styles';

export type PillVariant = 'success' | 'warning' | 'danger' | 'neutral' | 'primary';

export function StatusPill({
  label,
  variant,
  icon,
}: {
  label: string;
  variant: PillVariant;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const theme = useAppTheme();
  const map: Record<PillVariant, { bg: string; fg: string }> = {
    success: {
      bg: theme.colors.successBg,
      fg: theme.colors.successText,
    },
    warning: {
      bg: theme.colors.warningBg,
      fg: theme.colors.warningText,
    },
    danger: {
      bg: theme.colors.dangerBg,
      fg: theme.colors.dangerText,
    },
    primary: {
      bg: theme.colors.primarySoft,
      fg: theme.colors.actionText,
    },
    neutral: {
      bg: theme.colors.surfaceMuted,
      fg: theme.colors.textSecondary,
    },
  };
  const colors = map[variant];

  return (
    <View
      accessibilityRole="text"
      accessibilityLabel={label}
      style={[styles.pill, { backgroundColor: colors.bg }]}
    >
      {icon ? <Ionicons name={icon} size={11} color={colors.fg} /> : null}
      <Text numberOfLines={1} style={[styles.pillText, { color: colors.fg }]}>
        {label}
      </Text>
    </View>
  );
}
