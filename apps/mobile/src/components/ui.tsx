import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SlideTrack } from './SlideTrack';
import { LaunchTarget } from './launch/launchMotion';
import Reanimated, {
  FadeIn,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useIsFocused, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HAPTIC_PATTERNS, buildToneSchedule, t } from '@astewrist/core';
import {
  MOTION_DURATION,
  MOTION_EASING,
  MOTION_SPRING,
  resolveDuration,
  useDelayedUnmount,
  type OverlayPhase,
} from '../theme/motion';
import {
  DARK_THEME,
  FONTS,
  LIGHT_THEME,
  MIN_TOUCH_TARGET,
  RADII,
  SPACING,
  TYPE,
  getTheme,
} from '../theme/tokens';
import { nativePressStyle, useResponsiveLayout, webDataSet } from '../theme/responsive';
import { selectTopAlert, useAstewristStore } from '../store/useAstewristStore';
import { useJournalSelector } from '../learning/Journal';
import { day } from '../learning/journalCore';

export function useAppTheme() {
  const themeMode = useAstewristStore((s) => s.themeMode);
  return getTheme(themeMode);
}

export function useT() {
  const locale = useAstewristStore((s) => s.locale);
  return (key: string) => t(locale, key);
}

export function ScreenScrollView({
  ref,
  children,
  bottomSafeArea = false,
  tabScreen = false,
  animateStep = false,
  contentContainerStyle,
  ...rest
}: ScrollViewProps & {
  ref?: React.Ref<React.ComponentRef<typeof ScrollView>>;
  bottomSafeArea?: boolean;
  tabScreen?: boolean;
  animateStep?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const nativeExtraBottom = bottomSafeArea && Platform.OS !== 'web' ? insets.bottom : 0;

  return (
    <ScrollView
      ref={ref}
      {...webDataSet({
        scroll: 'vertical',
        ...(tabScreen ? { tabScreen: 'true' } : {}),
        ...(animateStep ? { motion: 'step' } : {}),
      })}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        contentContainerStyle,
        nativeExtraBottom > 0 ? { paddingBottom: 28 + nativeExtraBottom } : null,
      ]}
      {...rest}
    >
      {children}
      {bottomSafeArea && Platform.OS === 'web' ? (
        <View {...webDataSet({ safeArea: 'bottom-spacer' })} />
      ) : null}
    </ScrollView>
  );
}

function NativeProgressBar({
  clamped,
  fillColor,
  trackColor,
}: {
  clamped: number;
  fillColor: string;
  trackColor: string;
}) {
  const reduced = Boolean(useReducedMotion());
  const trackWidth = useSharedValue(0);
  const progress = useSharedValue(clamped);

  useEffect(() => {
    const duration = resolveDuration(MOTION_DURATION.normal, reduced);
    progress.value =
      duration === 0
        ? clamped
        : withTiming(clamped, { duration, easing: MOTION_EASING.out });
  }, [clamped, reduced, progress]);

  const fillStyle = useAnimatedStyle(() => ({
    opacity: trackWidth.value > 0 ? 1 : 0,
    transform: [{ translateX: ((progress.value - 100) / 100) * trackWidth.value }],
  }));

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: clamped }}
      onLayout={({ nativeEvent }) => {
        const nextWidth = nativeEvent.layout.width;
        if (nextWidth > 0 && nextWidth !== trackWidth.value) {
          trackWidth.value = nextWidth;
        }
      }}
      style={{ height: 7, borderRadius: 4, overflow: 'hidden', backgroundColor: trackColor }}
    >
      <Reanimated.View
        style={[
          {
            width: '100%',
            height: '100%',
            borderRadius: 4,
            backgroundColor: fillColor,
          },
          fillStyle,
        ]}
      />
    </View>
  );
}

export function ProgressBar({
  value,
  color,
  crashed = false,
}: {
  value: number;
  color?: string;
  crashed?: boolean;
}) {
  const { colors } = useAppTheme();
  const clamped = Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0));
  const fillColor = crashed ? colors.danger : (color ?? colors.primary);
  if (Platform.OS !== 'web') {
    return (
      <NativeProgressBar
        clamped={clamped}
        fillColor={fillColor}
        trackColor={colors.surfaceMuted}
      />
    );
  }
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: clamped }}
      style={{ height: 7, borderRadius: 4, overflow: 'hidden', backgroundColor: colors.surfaceMuted }}
    >
      <View
        {...webDataSet({ motion: 'progress' })}
        style={{
          height: '100%',
          borderRadius: 4,
          backgroundColor: fillColor,
          transform: [{ translateX: `${clamped - 100}%` }],
        }}
      />
    </View>
  );
}

export function SessionProgress({ percent, crashed }: { percent: number; crashed: boolean }) {
  return <ProgressBar value={percent} crashed={crashed} />;
}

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
          <Text
            style={[styles.listRowSub, { color: theme.colors.textSecondary }]}
          >
            {subtitle}
          </Text>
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

function NativeSegmentIndicator({
  count,
  index,
  selectionStyle,
}: {
  count: number;
  index: number;
  selectionStyle: ViewStyle;
}) {
  const reduced = Boolean(useReducedMotion());
  const trackWidth = useSharedValue(0);
  const translateX = useSharedValue(0);

  useEffect(() => {
    if (count <= 0 || trackWidth.value <= 0) return;
    const target = index * (trackWidth.value / count);
    translateX.value = reduced ? target : withSpring(target, MOTION_SPRING.segment);
  }, [index, count, reduced, trackWidth, translateX]);

  const indicatorStyle = useAnimatedStyle(() => {
    const slotWidth = count > 0 ? trackWidth.value / count : 0;
    return {
      width: slotWidth,
      opacity: slotWidth > 0 ? 1 : 0,
      transform: [{ translateX: translateX.value }],
    };
  }, [count]);

  return (
    <View
      pointerEvents="none"
      onLayout={({ nativeEvent }) => {
        const nextWidth = nativeEvent.layout.width;
        if (nextWidth > 0 && nextWidth !== trackWidth.value) {
          trackWidth.value = nextWidth;
          const slotWidth = count > 0 ? nextWidth / count : 0;
          translateX.value = index * slotWidth;
        }
      }}
      style={{ position: 'absolute', top: 4, right: 4, bottom: 4, left: 4 }}
    >
      <Reanimated.View style={[selectionStyle, { height: '100%' }, indicatorStyle]} />
    </View>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (next: T) => void;
}) {
  const theme = useAppTheme();
  const index = options.findIndex((option) => option.value === value);
  const slide = index >= 0 && options.length > 0;
  const selection = {
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.mode === 'dark' ? theme.colors.borderStrong : theme.colors.border,
    borderWidth: 1,
    borderRadius: RADII.button,
  };
  return (
    <SlideTrack
      selected={index}
      count={options.length}
      onSelect={(next) => onChange(options[next].value)}
    >
      <View
        {...webDataSet({ segments: 'true' })}
        style={[
          styles.segmentTrack,
          slide && { gap: 0 },
          {
            backgroundColor: theme.colors.surfaceMuted,
            borderColor: theme.mode === 'dark' ? theme.colors.border : 'transparent',
            borderWidth: 1,
          },
        ]}
      >
        {slide && Platform.OS === 'web' && (
          <View pointerEvents="none" style={{ position: 'absolute', inset: 4 }}>
            <View
              {...webDataSet({ segmentIndicator: 'true' })}
              style={[
                selection,
                {
                  height: '100%',
                  width: `${100 / options.length}%`,
                  transform: [{ translateX: `${index * 100}%` }],
                },
              ]}
            />
          </View>
        )}
        {slide && Platform.OS !== 'web' && (
          <NativeSegmentIndicator
            count={options.length}
            index={index}
            selectionStyle={selection}
          />
        )}
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <Pressable
              key={opt.value}
              accessibilityRole="button"
              aria-pressed={active}
              accessibilityState={{ selected: active }}
              onPress={() => onChange(opt.value)}
              style={({ pressed }) => [
                styles.segmentItem,
                active && !slide && selection,
                pressed && !active && { opacity: 0.75 },
              ]}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.segmentLabel,
                  {
                    color: active ? theme.colors.text : theme.colors.textSecondary,
                    fontFamily: active ? FONTS.bold : FONTS.semibold,
                  },
                ]}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SlideTrack>
  );
}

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

export function BrandMark({
  size = 34,
  layer = 'all',
  canvasTile = false,
}: {
  size?: number;
  layer?: 'all' | 'watch' | 'asterisk';
  canvasTile?: boolean;
}) {
  const { mode, colors } = useAppTheme();
  const dark = mode === 'dark';
  const navy = '#102653';
  const band = dark ? '#4195FF' : '#356DC2';
  const tile = dark ? navy : '#DFE8F7';

  // Ten extra units on each side keep the watch at 70% of the tile height.
  return (
    <Svg
      width={size}
      height={size}
      viewBox="-10 -10 120 120"
      style={{ flexShrink: 0 }}
      accessibilityRole="image"
      accessibilityLabel={layer === 'all' ? 'Astewrist Logo' : undefined}
      aria-hidden={layer !== 'all'}
    >
      {layer !== 'asterisk' && (
        <>
          <Rect
            x={-10} y={-10} width={120} height={120} rx={27}
            fill={canvasTile ? colors.canvas : tile}
          />
          <Path
            fill={band}
            d="M32 23 33.2 13Q33.8 8 38.6 8H61.4Q66.2 8 66.8 13L68 23ZM32 77 33.2 87Q33.8 92 38.6 92H61.4Q66.2 92 66.8 87L68 77Z"
          />
          <Path
            fill={navy}
            stroke={band}
            strokeWidth={7}
            strokeLinejoin="round"
            d="M36 22H64Q77 22 77 35V38Q77 45 87 50 77 55 77 62V65Q77 78 64 78H36Q23 78 23 65V62Q23 55 13 50 23 45 23 38V35Q23 22 36 22Z"
          />
        </>
      )}
      {layer !== 'watch' && (
        <Path
          stroke="#FFFFFF"
          strokeWidth={9}
          strokeLinecap="round"
          d="M50 36V64M37.88 43 62.12 57M37.88 57 62.12 43"
        />
      )}
    </Svg>
  );
}

function HeaderLogo({ size }: { size: number }) {
  const dark = useAppTheme().mode === 'dark';
  const reduced = useReducedMotion();
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Astewrist Logo">
      <BrandMark size={size} layer="watch" />
      <Reanimated.View
        {...webDataSet({ logoStar: 'true' })}
        style={[
          StyleSheet.absoluteFill,
          Platform.OS !== 'web' && {
            transform: [{ rotate: dark ? '0deg' : '120deg' }],
            transitionProperty: 'transform',
            transitionDuration: reduced ? 0 : 320,
            transitionTimingFunction: 'ease-in-out',
          },
        ]}
      >
        <BrandMark size={size} layer="asterisk" />
      </Reanimated.View>
    </View>
  );
}

class BellJournalBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

function HeaderBellPressable({
  topAlert,
  hasIndicator,
  onPress,
}: {
  topAlert: ReturnType<typeof selectTopAlert>;
  hasIndicator: boolean;
  onPress: () => void;
}) {
  const theme = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        topAlert
          ? 'View active alerts'
          : hasIndicator
            ? 'View notifications, items need attention'
            : 'View active alerts'
      }
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconBtn,
        {
          backgroundColor:
            Platform.OS === 'web'
              ? 'transparent'
              : pressed
                ? theme.colors.surfaceMuted
                : topAlert
                  ? theme.colors.warmSurface
                  : theme.colors.surface,
        },
        nativePressStyle(pressed),
      ]}
    >
      <Ionicons
        name={topAlert ? 'notifications' : 'notifications-outline'}
        size={18}
        color={topAlert ? theme.colors.amber : theme.colors.text}
      />
      {hasIndicator ? (
        <View
          pointerEvents="none"
          aria-hidden
          style={[
            styles.bellDot,
            {
              backgroundColor: topAlert ? theme.colors.amber : theme.colors.primary,
              borderColor: theme.colors.surface,
            },
          ]}
        />
      ) : null}
    </Pressable>
  );
}

function HeaderBellWithJournal({
  topAlert,
  onPress,
}: {
  topAlert: ReturnType<typeof selectTopAlert>;
  onPress: () => void;
}) {
  const hasStudyAttention = useJournalSelector((data) => {
    const now = Date.now();
    const today = day(now);
    const hasTodayDeadline = data.deadlines.some((item) => item.date === today);
    if (hasTodayDeadline) return true;
    return Object.values(data.marks).some((mark) => mark.due <= now);
  });
  const hasIndicator = Boolean(topAlert) || hasStudyAttention;
  return (
    <HeaderBellPressable
      topAlert={topAlert}
      hasIndicator={hasIndicator}
      onPress={onPress}
    />
  );
}

export function AppHeader({
  leadingAction,
  title,
  showBack = false,
  onBack,
  hideBell = false,
  hideThemeToggle = false,
}: {
  title?: string;
  leadingAction?: React.ReactNode;
  showBack?: boolean;
  onBack?: () => void;
  hideBell?: boolean;
  hideThemeToggle?: boolean;
}) {
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const themeMode = useAstewristStore((s) => s.themeMode);
  const setThemeMode = useAstewristStore((s) => s.setThemeMode);
  const topAlert = useAstewristStore(selectTopAlert);

  const handleBellPress = () => {
    if (!topAlert) {
      router.push('/learning?page=news');
      return;
    }
    if (topAlert.sourceType === 'safety_net') {
      router.push('/alerts/safety-net');
    } else {
      router.push('/alerts/session-alert');
    }
  };

  // On web the header rule in index.html includes the device's safe-area inset.
  const nativeTopPadding = Platform.OS === 'web' ? undefined : Math.max(10, insets.top + 6);
  const launchTarget = React.useContext(LaunchTarget);
  const focused = useIsFocused();

  return (
    <View
      {...webDataSet({ safeArea: 'header' })}
      style={[
        styles.header,
        {
          backgroundColor: theme.colors.canvas,
          borderBottomColor: theme.colors.border,
          paddingTop: nativeTopPadding,
        },
      ]}
    >
      <View style={styles.brandRow}>
        {leadingAction ?? (showBack && (
          <Pressable
            accessibilityRole="button"
            {...webDataSet({ glass: 'back' })}
            accessibilityLabel="Go back"
            onPress={onBack ?? (() => router.back())}
            hitSlop={6}
            style={({ pressed }) => [
              styles.backBtn,
              themeMode === 'light' && { borderWidth: 1, borderColor: theme.colors.borderStrong },
              { backgroundColor: pressed ? theme.colors.surfaceMuted : themeMode === 'light' ? theme.colors.surface : 'transparent' },
              nativePressStyle(pressed),
            ]}
          >
            <Ionicons name="chevron-back" size={22} color={theme.colors.primary} />
          </Pressable>
        ))}
        <View
          ref={focused ? launchTarget : null}
          collapsable={false}
          style={launchTarget && focused ? { opacity: 0 } : undefined}
        >
          <HeaderLogo size={showBack || leadingAction ? 28 : 34} />
        </View>
        <View style={styles.brandCopy}>
          <Text
            numberOfLines={showBack ? 2 : 1}
            style={[
              styles.brandTitle,
              { color: theme.colors.text },
            ]}
          >
            {title ?? tr('brand.name')}
          </Text>
        </View>
      </View>

      <View
        {...webDataSet({ glass: 'toolbar' })}
        style={styles.headerActions}
      >
        {!hideThemeToggle ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              themeMode === 'dark' ? 'Switch to Light Mode' : 'Switch to Navy Dark Mode'
            }
            hitSlop={4}
            onPress={() => setThemeMode(themeMode === 'dark' ? 'light' : 'dark')}
            style={({ pressed }) => [
              styles.iconBtn,
              {
                backgroundColor: pressed ? theme.colors.surfaceMuted : theme.colors.surface,
              },
              nativePressStyle(pressed),
            ]}
          >
            <ThemeToggleIcon />
          </Pressable>
        ) : null}

        {!hideBell ? (
          <BellJournalBoundary
            fallback={
              <HeaderBellPressable
                topAlert={topAlert}
                hasIndicator={Boolean(topAlert)}
                onPress={handleBellPress}
              />
            }
          >
            <HeaderBellWithJournal topAlert={topAlert} onPress={handleBellPress} />
          </BellJournalBoundary>
        ) : null}
      </View>
    </View>
  );
}

function NativePulseIcon({
  iconName,
  color,
  reduced,
}: {
  iconName: keyof typeof Ionicons.glyphMap;
  color: string;
  reduced: boolean;
}) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    cancelAnimation(pulse);
    pulse.value = 1;
    if (reduced) return;
    pulse.value = withRepeat(withTiming(0.45, { duration: 280 }), -1, true);
    return () => {
      cancelAnimation(pulse);
    };
  }, [reduced, pulse]);

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: pulse.value,
  }));

  return (
    <Reanimated.View style={pulseStyle}>
      <Ionicons name={iconName} size={18} color={color} />
    </Reanimated.View>
  );
}

export function HapticPulseBanner() {
  const theme = useAppTheme();
  const activeHaptic = useAstewristStore((s) => s.activeHaptic);
  const tr = useT();
  const vibrationStatus = useAstewristStore((s) => s.vibrationStatus);
  const localPlayback = useAstewristStore((s) => s.localPlayback);
  const topAlert = useAstewristStore(selectTopAlert);
  const simulateWristbandTap = useAstewristStore((s) => s.simulateWristbandTap);
  const confirmTopAlert = useAstewristStore((s) => s.confirmTopAlert);
  const stopActiveFeedback = useAstewristStore((s) => s.stopActiveFeedback);
  const reduced = Boolean(useReducedMotion());

  if (!activeHaptic && !localPlayback) return null;

  const isBand = Boolean(activeHaptic);
  const patternId = activeHaptic?.patternId ?? localPlayback!.patternId;
  const stage = activeHaptic?.stage ?? localPlayback!.stage;
  const intensityPct = activeHaptic?.intensityPct ?? localPlayback!.intensityPct;
  const spec = HAPTIC_PATTERNS[patternId];

  let iconName: keyof typeof Ionicons.glyphMap = 'pulse';
  let titlePrefix = 'Band buzzing';
  let detailSuffix = '';

  if (activeHaptic) {
    const hexFrame = activeHaptic.frameBytes
      .map((b) => `0x${b.toString(16).padStart(2, '0')}`)
      .join(' ');
    detailSuffix = `GATT [${hexFrame}]`;
  } else if (localPlayback) {
    const waveText = spec.waveformsMs[stage].join('-') + 'ms';
    if (localPlayback.outputMode === 'phone_vibrate') {
      iconName = 'phone-portrait-outline';
      titlePrefix = 'Phone vibration';
      detailSuffix = `Motor [${waveText}]`;
    } else if (localPlayback.outputMode === 'earbuds_tone') {
      const sched = buildToneSchedule(
        patternId,
        stage,
        intensityPct,
        localPlayback.toneStyle,
      );
      iconName = 'headset-outline';
      titlePrefix = 'Earbuds Chime';
      detailSuffix = `${sched.primaryFrequencyHz} Hz · ${waveText}`;
    } else {
      const sched = buildToneSchedule(
        patternId,
        stage,
        intensityPct,
        localPlayback.toneStyle,
      );
      iconName = 'headset-outline';
      titlePrefix = 'Phone + Earbuds';
      detailSuffix = `Vibrate + ${sched.primaryFrequencyHz} Hz`;
    }
  }

  if (!isBand && localPlayback?.outputMode !== 'earbuds_tone' && vibrationStatus) {
    if (vibrationStatus === 'requested' && Platform.OS === 'web') {
      if (localPlayback?.outputMode === 'phone_vibrate') {
        titlePrefix = 'Phone vibration requested';
        detailSuffix = 'Browser request sent';
      } else {
        detailSuffix = detailSuffix.replace(/^Vibrate \+/, 'Vibrate requested +');
      }
    } else if (vibrationStatus === 'pulse') {
      detailSuffix = 'Single pulse requested';
    } else if (vibrationStatus !== 'requested') {
      if (localPlayback?.outputMode === 'phone_and_earbuds') {
        titlePrefix = 'Earbuds Chime (no vibration)';
        detailSuffix = tr(`vibration.${vibrationStatus}`);
      } else {
        titlePrefix =
          vibrationStatus === 'hidden' ? tr('vibration.hidden') : tr('vibration.failed');
        detailSuffix = tr(`vibration.${vibrationStatus}`);
      }
    }
  }

  const handleAction = () => {
    if (isBand) {
      simulateWristbandTap();
    } else if (topAlert) {
      confirmTopAlert('phone_ui');
    } else {
      stopActiveFeedback();
    }
  };

  const actionLabel = isBand ? 'Tap Band' : topAlert ? 'Confirm' : 'Stop';

  const bannerStyle = [
    styles.hapticBanner,
    {
      backgroundColor: theme.colors.warmSurface,
      borderBottomColor: theme.colors.warmBorder,
    },
  ];

  const bannerBody = (
    <>
      {Platform.OS === 'web' ? (
        <View {...webDataSet({ motion: 'alert-icon' })}>
          <Ionicons name={iconName} size={18} color={theme.colors.amber} />
        </View>
      ) : (
        <NativePulseIcon iconName={iconName} color={theme.colors.amber} reduced={reduced} />
      )}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[styles.hapticTitle, { color: theme.colors.text }]} numberOfLines={1}>
          {titlePrefix} · {spec.glyph} · {intensityPct}% (Stage {stage})
        </Text>
        <Text style={[styles.hapticMeta, { color: theme.colors.textSecondary }]} numberOfLines={1}>
          {topAlert ? topAlert.title : patternId} · {detailSuffix}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          isBand ? 'Simulate wristband tap to confirm' : 'Confirm or stop active alert output'
        }
        onPress={handleAction}
        style={({ pressed }) => [
          styles.hapticTapBtn,
          { backgroundColor: pressed ? theme.colors.amberPressed : theme.colors.amber },
          nativePressStyle(pressed),
        ]}
      >
        <Text style={[styles.hapticTapText, { color: theme.colors.amberTextOn }]}>
          {actionLabel}
        </Text>
      </Pressable>
    </>
  );

  if (Platform.OS === 'web') {
    return (
      <View {...webDataSet({ motion: 'panel' })} style={bannerStyle}>
        {bannerBody}
      </View>
    );
  }

  return (
    <Reanimated.View
      entering={
        !reduced ? FadeIn.duration(MOTION_DURATION.fast).easing(MOTION_EASING.out) : undefined
      }
      style={bannerStyle}
    >
      {bannerBody}
    </Reanimated.View>
  );
}

function NativeToastView({
  phase,
  bg,
  border,
  children,
}: React.PropsWithChildren<{ phase: OverlayPhase; bg: string; border: string }>) {
  const reduced = Boolean(useReducedMotion());
  const progress = useSharedValue(reduced ? 1 : 0);

  useEffect(() => {
    const target = phase === 'open' ? 1 : 0;
    const duration = resolveDuration(MOTION_DURATION.fast, reduced);
    progress.value =
      duration === 0
        ? target
        : withTiming(target, { duration, easing: MOTION_EASING.out });
  }, [phase, reduced, progress]);

  const animatedStyle = useAnimatedStyle(
    () => ({
      opacity: progress.value,
      transform: [
        {
          translateY: reduced ? 0 : (1 - progress.value) * (phase === 'closing' ? -4 : 5),
        },
      ],
    }),
    [reduced, phase],
  );

  return (
    <Reanimated.View
      pointerEvents={phase === 'closing' ? 'none' : 'auto'}
      style={[styles.toast, { backgroundColor: bg, borderColor: border }, animatedStyle]}
    >
      {children}
    </Reanimated.View>
  );
}

export function ToastBanner({
  message,
  tone = 'success',
}: {
  message: string | null;
  tone?: 'success' | 'warning';
}) {
  const theme = useAppTheme();
  const focused = useIsFocused();
  const isGlobalToast = useAstewristStore((s) => !!message && s.lastToastMessage === message);
  const clearToast = useAstewristStore((s) => s.clearToast);
  const { mounted, phase } = useDelayedUnmount(Boolean(message), MOTION_DURATION.fast);
  const [rendered, setRendered] = useState<{
    message: string;
    tone: 'success' | 'warning';
  } | null>(() => (message ? { message, tone } : null));

  if (message && (rendered?.message !== message || rendered?.tone !== tone)) {
    setRendered({ message, tone });
  }

  useEffect(() => {
    if (!focused || !isGlobalToast) return;
    const timer = setTimeout(clearToast, 4000);
    return () => {
      clearTimeout(timer);
      if (useAstewristStore.getState().lastToastMessage === message) clearToast();
    };
  }, [focused, isGlobalToast, message, clearToast]);

  const active = message ? { message, tone } : rendered;
  if (!mounted || !active) return null;

  const bg = active.tone === 'warning' ? theme.colors.warningBg : theme.colors.successBg;
  const fg = active.tone === 'warning' ? theme.colors.warningText : theme.colors.successText;
  const border =
    active.tone === 'warning' ? theme.colors.warningBorder : theme.colors.successBorder;

  const content = (
    <>
      <Ionicons
        name={active.tone === 'warning' ? 'alert-circle-outline' : 'checkmark-circle-outline'}
        size={16}
        color={fg}
      />
      <Text style={[styles.toastText, { color: fg }]}>{active.message}</Text>
    </>
  );

  if (Platform.OS !== 'web') {
    return (
      <NativeToastView phase={phase} bg={bg} border={border}>
        {content}
      </NativeToastView>
    );
  }

  return (
    <View
      {...webDataSet({ motion: phase === 'closing' ? 'notice-out' : 'notice' })}
      style={[styles.toast, { backgroundColor: bg, borderColor: border }]}
    >
      {content}
    </View>
  );
}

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

export function formatRelativeTime(timestampMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return 'Yesterday';
}

export function Countdown({ seconds, color }: { seconds: number; color: string }) {
  const { isCompactWidth } = useResponsiveLayout();
  return (
    <Text
      accessibilityRole="timer"
      numberOfLines={1}
      adjustsFontSizeToFit
      style={[
        TYPE.countdown,
        { color, textAlign: 'center' },
        seconds >= 3600 && isCompactWidth && { fontSize: 40 },
      ]}
    >
      {formatDuration(seconds)}
    </Text>
  );
}

export function formatDuration(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export type FocusPressableProps = PressableProps;

const styles = StyleSheet.create({
  divider: {
    height: StyleSheet.hairlineWidth > 0 ? Math.max(StyleSheet.hairlineWidth, 1) : 1,
    alignSelf: 'stretch',
  },
  card: {
    borderRadius: RADII.card,
    padding: SPACING.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectionAction: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  sectionActionText: {
    fontFamily: FONTS.semibold,
    fontSize: 12,
  },
  listRowWrap: {
    borderRadius: RADII.sm,
  },
  listRowInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 2,
    minHeight: 52,
  },
  listRowLeading: {
    flexShrink: 0,
  },
  listRowCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  listRowTitle: {
    fontFamily: FONTS.semibold,
    fontSize: 14,
    lineHeight: 19,
  },
  listRowSub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 16,
  },
  listRowTrailing: {
    flexShrink: 0,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: RADII.card,
    minHeight: 56,
  },
  optionCheck: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  optionTitle: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    lineHeight: 19,
  },
  optionSub: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    lineHeight: 16,
  },
  segmentTrack: {
    flexDirection: 'row',
    borderRadius: RADII.card,
    padding: 4,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: RADII.button,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  segmentLabel: {
    fontVariant: ['tabular-nums'],
    fontSize: 12,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    flexShrink: 0,
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  pillText: {
    fontFamily: FONTS.semibold,
    fontSize: 11,
    lineHeight: 14,
  },
  button: {
    minHeight: 48,
    borderRadius: RADII.button,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonCompact: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  buttonText: {
    fontFamily: FONTS.semibold,
    fontSize: 14,
    lineHeight: 18,
    flexShrink: 1,
    textAlign: 'center',
  },
  buttonTextCompact: {
    fontSize: 12.5,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingBottom: 10,
    borderBottomWidth: 1,
    gap: 8,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  brandCopy: {
    flex: 1,
    minWidth: 0,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -6,
  },
  brandTitle: {
    fontFamily: FONTS.extrabold,
    fontSize: 16,
    letterSpacing: -0.2,
  },
  headerActions: {
    flexDirection: 'row',
    // Keep the Welcome logo aligned with Home even without toolbar buttons.
    minHeight: Platform.OS === 'web' ? 46 : 44,
    alignItems: 'center',
    gap: 0,
    flexShrink: 0,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellDot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
  },
  hapticBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  hapticTitle: {
    fontFamily: FONTS.bold,
    fontSize: 12,
  },
  hapticMeta: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    marginTop: 1,
  },
  hapticTapBtn: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: 12,
    borderRadius: RADII.button,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  hapticTapText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: RADII.button,
    borderWidth: 1,
  },
  toastText: {
    fontFamily: FONTS.semibold,
    fontSize: 12,
    flex: 1,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADII.button,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chipText: {
    fontFamily: FONTS.semibold,
    fontSize: 12,
  },
  chipTextUppercase: {
    fontSize: 10.5,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
});
