import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Image,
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
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HAPTIC_PATTERNS, t } from '@pabantay/core';
import { FONTS, MIN_TOUCH_TARGET, RADII, SPACING, getTheme } from '../theme/tokens';
import { nativePressStyle, useResponsiveLayout, webDataSet } from '../theme/responsive';
import { selectTopAlert, usePabantayStore } from '../store/usePabantayStore';

export function useAppTheme() {
  const themeMode = usePabantayStore((s) => s.themeMode);
  return getTheme(themeMode);
}

export function useT() {
  const locale = usePabantayStore((s) => s.locale);
  return (key: string) => t(locale, key);
}

export function ScreenScrollView({
  children,
  bottomSafeArea = false,
  contentContainerStyle,
  ...rest
}: ScrollViewProps & {
  bottomSafeArea?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const nativeExtraBottom = bottomSafeArea && Platform.OS !== 'web' ? insets.bottom : 0;

  return (
    <ScrollView
      {...webDataSet({ scroll: 'vertical' })}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        contentContainerStyle,
        nativeExtraBottom > 0 ? { paddingBottom: 24 + nativeExtraBottom } : null,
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

export function Card({
  children,
  style,
  tone = 'default',
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  tone?: 'default' | 'warm' | 'danger' | 'primary';
}) {
  const theme = useAppTheme();
  const bg =
    tone === 'warm'
      ? theme.colors.warmSurface
      : tone === 'danger'
        ? theme.colors.dangerBg
        : tone === 'primary'
          ? theme.colors.primary
          : theme.colors.surface;
  const border =
    tone === 'warm'
      ? theme.colors.warmBorder
      : tone === 'danger'
        ? theme.colors.dangerBorder
        : tone === 'primary'
          ? theme.colors.primary
          : theme.colors.border;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: bg,
          borderColor: border,
          shadowColor: theme.mode === 'dark' ? '#000' : '#10354A',
        },
        style,
      ]}
    >
      {children}
    </View>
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
  const map: Record<PillVariant, { bg: string; fg: string; dot: string }> = {
    success: {
      bg: theme.colors.successBg,
      fg: theme.colors.successText,
      dot: theme.colors.success,
    },
    warning: {
      bg: theme.colors.warningBg,
      fg: theme.colors.warningText,
      dot: theme.colors.warning,
    },
    danger: {
      bg: theme.colors.dangerBg,
      fg: theme.colors.dangerText,
      dot: theme.colors.danger,
    },
    primary: {
      bg: theme.colors.primarySoft,
      fg: theme.colors.primary,
      dot: theme.colors.primary,
    },
    neutral: {
      bg: theme.colors.surfaceMuted,
      fg: theme.colors.textSecondary,
      dot: theme.colors.textMuted,
    },
  };
  const colors = map[variant];

  return (
    <View
      accessibilityRole="text"
      accessibilityLabel={label}
      style={[styles.pill, { backgroundColor: colors.bg }]}
    >
      {icon ? (
        <Ionicons name={icon} size={12} color={colors.fg} />
      ) : (
        <View style={[styles.pillDot, { backgroundColor: colors.dot }]} />
      )}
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
  compact = false,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'amber' | 'secondary' | 'danger' | 'ghost';
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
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
    },
    amber: {
      bg: theme.colors.amber,
      pressed: theme.colors.amberPressed,
      fg: theme.colors.amberTextOn,
      border: 'transparent',
    },
    secondary: {
      bg: theme.colors.surfaceMuted,
      pressed: theme.colors.border,
      fg: theme.colors.primary,
      border: theme.colors.border,
    },
    danger: {
      bg: theme.colors.danger,
      pressed: '#9F1D1D',
      fg: '#FFFFFF',
      border: 'transparent',
    },
    ghost: {
      bg: 'transparent',
      pressed: theme.colors.surfaceMuted,
      fg: theme.colors.primary,
      border: 'transparent',
    },
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        compact && styles.buttonCompact,
        {
          backgroundColor: pressed ? palette.pressed : palette.bg,
          borderColor: palette.border,
          borderWidth: variant === 'secondary' ? 1 : 0,
          opacity: disabled ? 0.5 : 1,
        },
        nativePressStyle(pressed),
        Platform.OS === 'web' && ({ outlineColor: theme.colors.focusRing } as ViewStyle),
        style,
      ]}
    >
      {icon ? <Ionicons name={icon} size={17} color={palette.fg} /> : null}
      <Text style={[styles.buttonText, { color: palette.fg }]}>{label}</Text>
    </Pressable>
  );
}

export function AppHeader({
  showBack = false,
  onBack,
  hideBell = false,
}: {
  showBack?: boolean;
  onBack?: () => void;
  hideBell?: boolean;
}) {
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isCompactWidth, isUltraNarrow } = useResponsiveLayout();
  const demoModeEnabled = usePabantayStore((s) => s.demoModeEnabled);
  const setDemoDrawerOpen = usePabantayStore((s) => s.setDemoDrawerOpen);
  const topAlert = usePabantayStore(selectTopAlert);

  const handleBellPress = () => {
    if (!topAlert) {
      router.push('/alerts/session-alert');
      return;
    }
    if (topAlert.sourceType === 'gear') {
      router.push('/alerts/gear-alert');
    } else if (topAlert.sourceType === 'safety_net') {
      router.push('/alerts/safety-net');
    } else {
      router.push('/alerts/session-alert');
    }
  };

  const nativeTopPadding = Platform.OS === 'web' ? 10 : Math.max(10, insets.top + 6);

  return (
    <View
      {...webDataSet({ safeArea: 'header' })}
      style={[
        styles.header,
        {
          backgroundColor: theme.colors.surface,
          borderBottomColor: theme.colors.border,
          paddingTop: nativeTopPadding,
        },
      ]}
    >
      <View style={styles.brandRow}>
        <Image
          source={require('../../assets/pabantay_app_icon.png')}
          accessibilityLabel="Pabantay Logo"
          style={styles.brandBadge}
          resizeMode="cover"
        />
        <View style={styles.brandCopy}>
          <Text numberOfLines={1} style={[styles.brandTitle, { color: theme.colors.primary }]}>
            {tr('brand.name')}
          </Text>
          {!isUltraNarrow ? (
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              style={[styles.brandSub, { color: theme.colors.textMuted }]}
            >
              {tr('brand.subtitle')}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.headerActions}>
        {demoModeEnabled ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open Demo Mode Controls"
            hitSlop={6}
            onPress={() => setDemoDrawerOpen(true)}
            style={({ pressed }) => [
              styles.demoChip,
              {
                backgroundColor: theme.mode === 'dark' ? '#3B2F12' : '#FEEE95',
                borderColor: theme.colors.amber,
                opacity: pressed ? 0.8 : 1,
              },
              nativePressStyle(pressed),
            ]}
          >
            <View style={[styles.demoDot, { backgroundColor: theme.colors.amber }]} />
            <Text
              numberOfLines={1}
              style={[
                styles.demoChipText,
                { color: theme.mode === 'dark' ? '#FDE68A' : '#5B3A00' },
              ]}
            >
              {isCompactWidth || showBack ? 'Demo' : 'Demo mode'}
            </Text>
          </Pressable>
        ) : null}

        {showBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={onBack ?? (() => router.back())}
            style={({ pressed }) => [
              styles.iconBtn,
              {
                backgroundColor: pressed ? theme.colors.border : theme.colors.surfaceMuted,
                borderColor: theme.colors.border,
              },
              nativePressStyle(pressed),
            ]}
          >
            <Ionicons name="arrow-back" size={18} color={theme.colors.text} />
          </Pressable>
        ) : null}

        {!hideBell ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="View active alerts"
            onPress={handleBellPress}
            style={({ pressed }) => [
              styles.iconBtn,
              {
                backgroundColor: pressed ? theme.colors.border : theme.colors.surfaceMuted,
                borderColor: theme.colors.border,
              },
              nativePressStyle(pressed),
            ]}
          >
            <Ionicons
              name={topAlert ? 'notifications' : 'notifications-outline'}
              size={18}
              color={topAlert ? theme.colors.amber : theme.colors.text}
            />
            {topAlert ? (
              <View style={[styles.bellBadge, { backgroundColor: theme.colors.danger }]} />
            ) : null}
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export function HapticPulseBanner() {
  const theme = useAppTheme();
  const activeHaptic = usePabantayStore((s) => s.activeHaptic);
  const topAlert = usePabantayStore(selectTopAlert);
  const simulateWristbandTap = usePabantayStore((s) => s.simulateWristbandTap);
  const pulse = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    if (!activeHaptic) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 280, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.45, duration: 280, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [activeHaptic, pulse]);

  if (!activeHaptic) return null;

  const spec = HAPTIC_PATTERNS[activeHaptic.patternId];
  const hexFrame = activeHaptic.frameBytes
    .map((b) => `0x${b.toString(16).padStart(2, '0')}`)
    .join(' ');

  return (
    <View
      style={[
        styles.hapticBanner,
        {
          backgroundColor: theme.mode === 'dark' ? '#2A1E0C' : '#FFF4E0',
          borderBottomColor: theme.colors.amber,
        },
      ]}
    >
      <Animated.View
        style={[
          styles.hapticPulseDot,
          { backgroundColor: theme.colors.amber, opacity: pulse },
        ]}
      />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[styles.hapticTitle, { color: theme.colors.text }]} numberOfLines={1}>
          Band buzzing · {spec.glyph} · {activeHaptic.intensityPct}% (Stage {activeHaptic.stage})
        </Text>
        <Text style={[styles.hapticMeta, { color: theme.colors.textMuted }]} numberOfLines={1}>
          {topAlert ? topAlert.title : activeHaptic.patternId} · GATT [{hexFrame}]
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Simulate wristband tap to confirm"
        onPress={simulateWristbandTap}
        style={({ pressed }) => [
          styles.hapticTapBtn,
          { backgroundColor: pressed ? theme.colors.amberPressed : theme.colors.amber },
          nativePressStyle(pressed),
        ]}
      >
        <Text style={[styles.hapticTapText, { color: theme.colors.amberTextOn }]}>
          Tap Band
        </Text>
      </Pressable>
    </View>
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
  if (!message) return null;
  const bg = tone === 'warning' ? theme.colors.warningBg : theme.colors.successBg;
  const fg = tone === 'warning' ? theme.colors.warningText : theme.colors.successText;
  const border = tone === 'warning' ? theme.colors.warningBorder : theme.colors.successBorder;

  return (
    <View style={[styles.toast, { backgroundColor: bg, borderColor: border }]}>
      <Ionicons
        name={tone === 'warning' ? 'alert-circle-outline' : 'checkmark-circle-outline'}
        size={16}
        color={fg}
      />
      <Text style={[styles.toastText, { color: fg }]}>{message}</Text>
    </View>
  );
}

export function ChipButton({
  label,
  active,
  onPress,
  icon,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const theme = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: active
            ? pressed
              ? theme.colors.primaryPressed
              : theme.colors.primary
            : pressed
              ? theme.colors.surfaceMuted
              : theme.colors.surface,
          borderColor: active ? theme.colors.primary : theme.colors.borderStrong,
        },
        nativePressStyle(pressed),
      ]}
    >
      {icon ? (
        <Ionicons
          name={icon}
          size={14}
          color={active ? '#FFFFFF' : theme.colors.textSecondary}
        />
      ) : null}
      <Text
        style={[
          styles.chipText,
          { color: active ? '#FFFFFF' : theme.colors.text },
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
  card: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: SPACING.md,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    flexShrink: 0,
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  pillDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  pillText: {
    fontFamily: FONTS.semibold,
    fontSize: 12,
    lineHeight: 15,
  },
  button: {
    minHeight: 48,
    borderRadius: RADII.button,
    paddingHorizontal: 18,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonCompact: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  buttonText: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    lineHeight: 18,
    flexShrink: 1,
    textAlign: 'center',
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
  brandBadge: {
    width: 36,
    height: 36,
    borderRadius: 11,
    overflow: 'hidden',
    flexShrink: 0,
  },
  brandTitle: {
    fontFamily: FONTS.extrabold,
    fontSize: 14,
    letterSpacing: 0.8,
  },
  brandSub: {
    fontFamily: FONTS.regular,
    fontSize: 11,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  demoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    minHeight: 36,
    borderRadius: RADII.pill,
    borderWidth: 1,
  },
  demoDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  demoChipText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
  },
  iconBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellBadge: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  hapticBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  hapticPulseDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  hapticTitle: {
    fontFamily: FONTS.bold,
    fontSize: 12,
  },
  hapticMeta: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    marginTop: 1,
  },
  hapticTapBtn: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: 12,
    borderRadius: 12,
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
    borderRadius: 13,
    borderWidth: 1,
  },
  toastText: {
    fontFamily: FONTS.semibold,
    fontSize: 12,
    flex: 1,
  },
  chip: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADII.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chipText: {
    fontFamily: FONTS.semibold,
    fontSize: 13,
  },
});
