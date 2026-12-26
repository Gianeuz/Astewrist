import React from 'react';
import { Pressable, Text, type StyleProp, type ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { nativePressStyle, webDataSet } from '../../theme/responsive';
import { useAppTheme } from './hooks';
import { styles } from './styles';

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
  icon?: keyof typeof Ionicons.glyphMap;
  uppercase?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useAppTheme();
  return (
    <Pressable
      {...webDataSet({ glass: 'control', ...(active ? { motion: 'selected' } : {}) })}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        style,
        {
          backgroundColor: active
            ? pressed
              ? theme.colors.primaryPressed
              : theme.colors.primary
            : pressed
              ? theme.colors.surfaceMuted
              : theme.colors.primarySoft,
        },
        nativePressStyle(pressed),
      ]}
    >
      {icon ? (
        <Ionicons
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
    </Pressable>
  );
}
