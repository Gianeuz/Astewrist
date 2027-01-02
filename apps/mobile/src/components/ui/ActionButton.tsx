import {
  ActivityIndicator,
  Platform,
  Text,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { AppIcon, type AppIconName } from '../icons';
import { webDataSet } from '../../theme/responsive';
import { useAppTheme } from './hooks';
import { styles } from './styles';
import { TactilePressable } from './TactilePressable';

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
  icon?: AppIconName;
  disabled?: boolean;
  loading?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useAppTheme();

  const palette = {
    primary: {
      bg: theme.colors.primary,
      fg: theme.colors.primaryTextOn,
      border: 'transparent',
      borderWidth: 0,
    },
    amber: {
      bg: theme.colors.amber,
      fg: theme.colors.amberTextOn,
      border: 'transparent',
      borderWidth: 0,
    },
    secondary: {
      bg: theme.colors.primarySoft,
      fg: theme.colors.actionText,
      border: theme.mode === 'dark' ? theme.colors.border : 'transparent',
      borderWidth: 1,
    },
    outline: {
      bg: 'transparent',
      fg: theme.colors.actionText,
      border: theme.colors.primary,
      borderWidth: 1.5,
    },
    danger: {
      bg: theme.colors.danger,
      fg: '#FFFFFF',
      border: 'transparent',
      borderWidth: 0,
    },
    ghost: {
      bg: 'transparent',
      fg: theme.colors.actionText,
      border: 'transparent',
      borderWidth: 0,
    },
  }[variant];

  return (
    <TactilePressable
      accessibilityRole="button"
      {...(variant !== 'ghost' ? webDataSet({ glass: 'control' }) : {})}
      accessibilityLabel={label}
      accessibilityState={{ busy: loading }}
      aria-busy={loading}
      disabled={disabled || loading}
      onPress={onPress}
      style={[
        styles.button,
        compact && styles.buttonCompact,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
          borderWidth: palette.borderWidth,
          opacity: disabled && !loading ? 0.5 : 1,
        },
        Platform.OS === 'web' && ({ outlineColor: theme.colors.focusRing } as ViewStyle),
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={palette.fg} />
      ) : icon ? (
        <AppIcon name={icon} size={16} color={palette.fg} />
      ) : null}
      <Text style={[styles.buttonText, compact && styles.buttonTextCompact, { color: palette.fg }]}>
        {label}
      </Text>
    </TactilePressable>
  );
}
