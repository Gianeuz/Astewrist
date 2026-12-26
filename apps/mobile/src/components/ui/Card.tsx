import React from 'react';
import { Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { TYPE } from '../../theme/tokens';
import { nativePressStyle, webDataSet } from '../../theme/responsive';
import { useAppTheme } from './hooks';
import { styles } from './styles';

export function HairlineDivider({ inset = 0 }: { inset?: number }) {
  const theme = useAppTheme();
  return (
    <View
      style={[
        styles.divider,
        {
          backgroundColor: theme.colors.border,
          marginLeft: inset,
        },
      ]}
    />
  );
}

export function Card({
  children,
  style,
  tone = 'default',
  outlined = false,
  animateIn = false,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  tone?: 'default' | 'tinted' | 'warm' | 'danger' | 'primary';
  outlined?: boolean;
  animateIn?: boolean;
}) {
  const theme = useAppTheme();
  const bg =
    tone === 'warm'
      ? theme.colors.warmSurface
      : tone === 'danger'
        ? theme.colors.dangerBg
        : tone === 'primary'
          ? theme.colors.primary
          : tone === 'tinted'
            ? theme.colors.primarySoft
            : outlined
              ? theme.colors.canvas
              : theme.colors.surface;

  const borderColor =
    tone === 'warm'
      ? theme.colors.warmBorder
      : tone === 'danger'
        ? theme.colors.dangerBorder
        : tone === 'primary'
          ? theme.colors.primary
          : tone === 'tinted'
            ? 'transparent'
            : outlined
              ? theme.colors.borderStrong
              : theme.mode === 'dark'
                ? theme.colors.border
                : 'transparent';

  return (
    <View
      {...webDataSet({ surface: 'card', ...(animateIn ? { motion: 'panel' } : {}) })}
      style={[
        styles.card,
        {
          backgroundColor: bg,
          borderColor,
          // Reserve the same space when the light theme uses a transparent border.
          borderWidth: 1,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function SectionHeader({
  title,
  actionLabel,
  onAction,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const theme = useAppTheme();
  return (
    <View style={styles.sectionHeader}>
      <Text style={[TYPE.h3, { color: theme.colors.text, flex: 1 }]}>{title}</Text>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          hitSlop={8}
          style={({ pressed }) => [styles.sectionAction, pressed && { opacity: 0.7 }]}
        >
          <Text style={[styles.sectionActionText, { color: theme.colors.primary }]}>
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function ListRow({
  title,
  subtitle,
  leading,
  trailing,
  showChevron = false,
  onPress,
  destructive = false,
}: {
  title: string;
  subtitle?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  showChevron?: boolean;
  onPress?: () => void;
  destructive?: boolean;
}) {
  const theme = useAppTheme();
  const content = (
    <View style={styles.listRowInner}>
      {leading ? <View style={styles.listRowLeading}>{leading}</View> : null}
      <View style={styles.listRowCopy}>
        <Text
          style={[
            styles.listRowTitle,
            { color: destructive ? theme.colors.danger : theme.colors.text },
          ]}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.listRowSub, { color: theme.colors.textSecondary }]}>{subtitle}</Text>
        ) : null}
      </View>
      {trailing ? <View style={styles.listRowTrailing}>{trailing}</View> : null}
      {showChevron ? (
        <Ionicons name="chevron-forward" size={16} color={theme.colors.textMuted} />
      ) : null}
    </View>
  );

  if (!onPress) {
    return <View style={styles.listRowWrap}>{content}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.listRowWrap,
        pressed && { backgroundColor: theme.colors.surfaceMuted },
        nativePressStyle(pressed),
      ]}
    >
      {content}
    </Pressable>
  );
}

export function OptionCard({
  title,
  subtitle,
  selected,
  onPress,
  trailing,
  icon,
}: {
  title: string;
  subtitle?: string;
  selected: boolean;
  onPress: () => void;
  trailing?: React.ReactNode;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const theme = useAppTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      aria-checked={selected}
      onPress={onPress}
      style={({ pressed }) => [
        styles.optionCard,
        {
          backgroundColor: selected
            ? theme.colors.primarySoft
            : theme.mode === 'dark'
              ? theme.colors.surface
              : theme.colors.canvas,
          borderColor: selected ? theme.colors.primary : theme.colors.borderStrong,
          borderWidth: selected ? 1.5 : 1,
        },
        nativePressStyle(pressed),
      ]}
    >
      {icon ? (
        <Ionicons
          name={icon}
          size={18}
          color={selected ? theme.colors.actionText : theme.colors.textSecondary}
        />
      ) : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.optionTitle, { color: theme.colors.text }]}>{title}</Text>
        {subtitle ? (
          <Text
            style={[
              styles.optionSub,
              { color: selected ? theme.colors.actionText : theme.colors.textSecondary },
            ]}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing}
      {selected ? (
        <View style={[styles.optionCheck, { backgroundColor: theme.colors.primary }]}>
          <Ionicons name="checkmark" size={12} color="#FFFFFF" />
        </View>
      ) : null}
    </Pressable>
  );
}
