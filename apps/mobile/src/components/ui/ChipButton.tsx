import { Text, type StyleProp, type ViewStyle } from 'react-native';
import { AppIcon, type AppIconName } from '../icons';
import { webDataSet } from '../../theme/responsive';
import { useAppTheme } from './hooks';
import { styles } from './styles';
import { TactilePressable } from './TactilePressable';

export function ChipButton({
  label,
  active,
  onPress,
  icon,
  uppercase = false,
  style,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  icon?: AppIconName;
  uppercase?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useAppTheme();
  return (
    <TactilePressable
      {...webDataSet({ glass: 'control', ...(active ? { motion: 'selected' } : {}) })}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      hitSlop={4}
      onPress={onPress}
      style={[
        styles.chip,
        style,
        {
          backgroundColor: active ? theme.colors.primary : theme.colors.primarySoft,
        },
      ]}
    >
      {icon ? (
        <AppIcon
          name={icon}
          size={13}
          color={active ? theme.colors.primaryTextOn : theme.colors.actionText}
        />
      ) : null}
      <Text
        style={[
          styles.chipText,
          uppercase && styles.chipTextUppercase,
          { color: active ? theme.colors.primaryTextOn : theme.colors.actionText },
        ]}
      >
        {label}
      </Text>
    </TactilePressable>
  );
}
