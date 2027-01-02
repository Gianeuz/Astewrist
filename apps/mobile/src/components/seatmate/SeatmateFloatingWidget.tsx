import React, { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { AppIcon } from '../icons';
import { useIsFocused, useRouter } from 'expo-router';
import { useSeatmateCheckIn } from '../../learning/SeatmateProvider';
import { useNavigationTour } from '../tour/NavigationTourProvider';
import {
  MOTION_DURATION,
  MOTION_EASING,
  MOTION_SPRING,
  resolveDuration,
  useDelayedUnmount,
  type OverlayPhase,
} from '../../theme/motion';
import { RADII } from '../../theme/tokens';
import { nativePressStyle, webDataSet } from '../../theme/responsive';
import { useAppTheme, useT } from '../ui';
import { SeatmateCheckInCard } from './SeatmateCheckInCard';

interface FloatingPopoverProps {
  phase: OverlayPhase;
  closeLabel: string;
  onClose: () => void;
  onOpenChat: () => void;
  onOpenSettings: () => void;
  isFocused: boolean;
}

function WebFloatingPopover({
  phase,
  closeLabel,
  onClose,
  onOpenChat,
  onOpenSettings,
  isFocused,
}: FloatingPopoverProps) {
  const closing = phase === 'closing';
  const state = closing ? 'closing' : 'open';

  return (
    <>
      <View
        {...webDataSet({ overlayBackdrop: state })}
        pointerEvents={closing ? 'none' : 'auto'}
        style={[StyleSheet.absoluteFill, styles.backdrop]}
      >
        <Pressable
          {...webDataSet({ noScale: 'true' })}
          accessibilityRole="button"
          accessibilityLabel={closeLabel}
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
      </View>

      <View
        {...webDataSet({
          seatmatePopoverWrap: 'true',
          seatmatePopover: state,
        })}
        pointerEvents={closing ? 'none' : 'auto'}
        style={styles.popoverWrapWeb}
      >
        <ScrollView
          {...webDataSet({ seatmatePopoverScroll: 'true' })}
          bounces={false}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.popoverScrollContent}
        >
          <View {...webDataSet({ seatmatePopoverCard: 'true' })} style={styles.popoverCardWrap}>
            <SeatmateCheckInCard
              variant="floating"
              isFocusedOverride={isFocused}
              onOpenChat={onOpenChat}
              onOpenSettings={onOpenSettings}
            />
          </View>
        </ScrollView>
      </View>
    </>
  );
}

function NativeFloatingPopover({
  phase,
  closeLabel,
  onClose,
  onOpenChat,
  onOpenSettings,
  isFocused,
}: FloatingPopoverProps) {
  const reduced = Boolean(useReducedMotion());
  const closing = phase === 'closing';
  const backdropOpacity = useSharedValue(reduced ? (closing ? 0 : 1) : 0);
  const cardOpacity = useSharedValue(reduced ? (closing ? 0 : 1) : 0);
  const cardScale = useSharedValue(reduced ? 1 : 0.9);
  const cardTranslateY = useSharedValue(reduced ? 0 : 16);

  useEffect(() => {
    const isClosing = phase === 'closing';
    const duration = resolveDuration(
      isClosing ? MOTION_DURATION.sheetClose : MOTION_DURATION.sheetOpen,
      reduced,
    );
    const targetOpacity = isClosing ? 0 : 1;
    const targetScale = isClosing ? (reduced ? 1 : 0.92) : 1;
    const targetY = isClosing ? (reduced ? 0 : 12) : 0;

    if (duration === 0) {
      backdropOpacity.set(targetOpacity);
      cardOpacity.set(targetOpacity);
      cardScale.set(targetScale);
      cardTranslateY.set(targetY);
      return;
    }

    backdropOpacity.set(
      withTiming(targetOpacity, {
        duration: resolveDuration(isClosing ? 160 : 200, reduced),
        easing: MOTION_EASING.out,
      }),
    );
    cardOpacity.set(
      withTiming(targetOpacity, {
        duration,
        easing: MOTION_EASING.out,
      }),
    );
    cardScale.set(
      isClosing
        ? withTiming(targetScale, { duration, easing: MOTION_EASING.out })
        : withSpring(1, MOTION_SPRING.tactile),
    );
    cardTranslateY.set(
      isClosing
        ? withTiming(targetY, { duration, easing: MOTION_EASING.out })
        : withSpring(0, MOTION_SPRING.tactile),
    );
  }, [phase, reduced, backdropOpacity, cardOpacity, cardScale, cardTranslateY]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.get(),
  }));

  const cardAnimStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.get(),
    transform: [{ translateY: cardTranslateY.get() }, { scale: cardScale.get() }],
  }));

  return (
    <>
      <Animated.View
        pointerEvents={closing ? 'none' : 'auto'}
        style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={closeLabel}
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
      </Animated.View>

      <Animated.View
        pointerEvents={closing ? 'none' : 'auto'}
        style={[styles.popoverWrapNative, cardAnimStyle]}
      >
        <ScrollView
          bounces={false}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.popoverScrollContent}
        >
          <View style={styles.popoverCardWrap}>
            <SeatmateCheckInCard
              variant="floating"
              isFocusedOverride={isFocused}
              onOpenChat={onOpenChat}
              onOpenSettings={onOpenSettings}
            />
          </View>
        </ScrollView>
      </Animated.View>
    </>
  );
}

function NativeFloatingFab({
  isFocused,
  open,
  hasUnread,
  label,
  onPress,
}: {
  isFocused: boolean;
  open: boolean;
  hasUnread: boolean;
  label: string;
  onPress: () => void;
}) {
  const theme = useAppTheme();
  const reduced = Boolean(useReducedMotion());

  const enterScale = useSharedValue(reduced ? 1 : 0.82);
  const enterOpacity = useSharedValue(reduced ? 1 : 0);
  const floatY = useSharedValue(0);
  // Single progress (0 -> 1) drives both halo scale (0.706 -> 1) & opacity (0.42 -> 0) with zero drift.
  // Resting value 1 keeps the halo transparent when idle/paused/reduced.
  const haloProgress = useSharedValue(1);
  const morph = useSharedValue(open ? 1 : 0);

  useEffect(() => {
    if (reduced) {
      enterScale.set(1);
      enterOpacity.set(1);
      return;
    }
    enterOpacity.set(withTiming(1, { duration: 220, easing: MOTION_EASING.out }));
    enterScale.set(withSpring(1, MOTION_SPRING.tactile));
  }, [reduced, enterScale, enterOpacity]);

  useEffect(() => {
    if (!isFocused || reduced) {
      cancelAnimation(floatY);
      cancelAnimation(haloProgress);
      floatY.set(0);
      haloProgress.set(1);
      return;
    }

    if (open) {
      cancelAnimation(floatY);
      cancelAnimation(haloProgress);
      floatY.set(withTiming(0, { duration: 160 }));
      haloProgress.set(1);
      return;
    }

    floatY.set(
      withRepeat(
        withSequence(
          withTiming(-4, { duration: 1600, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1600, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      ),
    );

    haloProgress.set(
      withRepeat(
        withSequence(
          withTiming(0, { duration: 0 }),
          withTiming(1, { duration: 1960, easing: Easing.out(Easing.quad) }),
          withTiming(1, { duration: 840 }),
        ),
        -1,
        false,
      ),
    );

    return () => {
      cancelAnimation(floatY);
      cancelAnimation(haloProgress);
    };
  }, [isFocused, open, reduced, floatY, haloProgress]);

  useEffect(() => {
    const duration = resolveDuration(220, reduced);
    morph.set(
      duration === 0
        ? open
          ? 1
          : 0
        : withTiming(open ? 1 : 0, {
            duration,
            easing: MOTION_EASING.out,
          }),
    );
  }, [open, reduced, morph]);

  const wrapAnimStyle = useAnimatedStyle(() => ({
    opacity: enterOpacity.get(),
    transform: [{ translateY: floatY.get() }, { scale: enterScale.get() }],
  }));

  const haloAnimStyle = useAnimatedStyle(() => {
    const p = haloProgress.get();
    return {
      opacity: interpolate(p, [0, 1], [0.42, 0]),
      transform: [{ scale: interpolate(p, [0, 1], [0.706, 1]) }],
    };
  });

  const sparkleAnimStyle = useAnimatedStyle(() => {
    const m = morph.get();
    return {
      opacity: 1 - m,
      transform: [
        { rotate: `${m * 90}deg` },
        { scale: 1 - m * 0.45 },
      ],
    };
  });

  const closeAnimStyle = useAnimatedStyle(() => {
    const m = morph.get();
    return {
      opacity: m,
      transform: [
        { rotate: `${(m - 1) * 90}deg` },
        { scale: 0.55 + m * 0.45 },
      ],
    };
  });

  return (
    <Animated.View pointerEvents="box-none" style={[styles.fabWrapNative, wrapAnimStyle]}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.fabHalo,
          { borderColor: theme.colors.primary, backgroundColor: theme.colors.primarySoft },
          haloAnimStyle,
        ]}
      />
      <View style={styles.fabFloatInner}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ expanded: open }}
          onPress={onPress}
          style={({ pressed }) => [
            styles.fabButton,
            {
              backgroundColor: open ? theme.colors.surfaceElevated : theme.colors.primary,
              borderColor: open ? theme.colors.borderStrong : 'rgba(255, 255, 255, 0.22)',
              shadowColor: theme.mode === 'dark' ? '#000000' : theme.colors.primary,
            },
            nativePressStyle(pressed),
          ]}
        >
          <Animated.View style={[styles.glyphLayer, sparkleAnimStyle]} pointerEvents="none">
            <AppIcon name="sparkles" size={24} color={theme.colors.primaryTextOn} />
          </Animated.View>
          <Animated.View style={[styles.glyphLayer, closeAnimStyle]} pointerEvents="none">
            <AppIcon name="close" size={24} color={theme.colors.text} />
          </Animated.View>
        </Pressable>
        {hasUnread && !open ? (
          <View
            pointerEvents="none"
            style={[
              styles.unreadDot,
              { backgroundColor: theme.colors.amber, borderColor: theme.colors.canvas },
            ]}
          />
        ) : null}
      </View>
    </Animated.View>
  );
}

export const SeatmateFloatingWidget = React.memo(function SeatmateFloatingWidget() {
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const isFocused = useIsFocused();
  const { active: touring } = useNavigationTour();
  const [open, setOpen] = useState(false);
  const [seenFingerprint, setSeenFingerprint] = useState<string | null>(null);

  const activeFocus = isFocused && !touring;
  const { enabled, checkIn } = useSeatmateCheckIn(activeFocus);
  const { mounted, phase } = useDelayedUnmount(open && enabled && !touring, MOTION_DURATION.sheetClose);

  useEffect(() => {
    if (!isFocused || touring || !enabled) {
      setOpen(false);
    }
  }, [isFocused, touring, enabled]);

  useEffect(() => {
    if (open && checkIn?.fingerprint) {
      setSeenFingerprint(checkIn.fingerprint);
    }
  }, [open, checkIn?.fingerprint]);

  useEffect(() => {
    if (!open || Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const handleClose = useCallback(() => {
    if (phase === 'closing') return;
    setOpen(false);
  }, [phase]);

  const handleToggle = useCallback(() => {
    setOpen((prev) => !prev);
  }, []);

  const handleOpenChat = useCallback(() => {
    setOpen(false);
    router.push('/ai-seatmate');
  }, [router]);

  const handleOpenSettings = useCallback(() => {
    setOpen(false);
    router.push('/(tabs)/settings');
  }, [router]);

  if (!enabled || touring) return null;

  const hasUnread = Boolean(checkIn?.fingerprint && checkIn.fingerprint !== seenFingerprint);
  const fabLabel = open ? tr('seatmate.fabClose') : tr('seatmate.fabOpen');
  const floatState = !activeFocus ? 'paused' : open ? 'open' : 'idle';

  return (
    <>
      {mounted ? (
        Platform.OS === 'web' ? (
          <WebFloatingPopover
            phase={phase}
            closeLabel={tr('seatmate.fabClose')}
            onClose={handleClose}
            onOpenChat={handleOpenChat}
            onOpenSettings={handleOpenSettings}
            isFocused={activeFocus}
          />
        ) : (
          <NativeFloatingPopover
            phase={phase}
            closeLabel={tr('seatmate.fabClose')}
            onClose={handleClose}
            onOpenChat={handleOpenChat}
            onOpenSettings={handleOpenSettings}
            isFocused={activeFocus}
          />
        )
      ) : null}

      {Platform.OS === 'web' ? (
        <View
          {...webDataSet({ seatmateFabWrap: 'true', seatmateFabEnter: 'true' })}
          style={styles.fabWrapWeb}
        >
          <View {...webDataSet({ seatmateFabFloat: floatState })} style={styles.fabFloatInner}>
            <View
              {...webDataSet({ seatmateFabHalo: floatState })}
              pointerEvents="none"
              style={[
                styles.fabHalo,
                { borderColor: theme.colors.primary, backgroundColor: theme.colors.primarySoft },
              ]}
            />
            <Pressable
              {...webDataSet({ seatmateFab: 'true', noScale: 'true' })}
              accessibilityRole="button"
              accessibilityLabel={fabLabel}
              accessibilityState={{ expanded: open }}
              aria-expanded={open}
              onPress={handleToggle}
              style={[
                styles.fabButton,
                {
                  backgroundColor: open ? theme.colors.surfaceElevated : theme.colors.primary,
                  borderColor: open ? theme.colors.borderStrong : 'rgba(255, 255, 255, 0.22)',
                },
              ]}
            >
              <View
                {...webDataSet({ seatmateGlyph: 'sparkles', open: open ? 'true' : 'false' })}
                pointerEvents="none"
                style={styles.glyphLayer}
              >
                <AppIcon name="sparkles" size={24} color={theme.colors.primaryTextOn} />
              </View>
              <View
                {...webDataSet({ seatmateGlyph: 'close', open: open ? 'true' : 'false' })}
                pointerEvents="none"
                style={styles.glyphLayer}
              >
                <AppIcon name="close" size={24} color={theme.colors.text} />
              </View>
            </Pressable>
            {hasUnread && !open ? (
              <View
                pointerEvents="none"
                style={[
                  styles.unreadDot,
                  { backgroundColor: theme.colors.amber, borderColor: theme.colors.canvas },
                ]}
              />
            ) : null}
          </View>
        </View>
      ) : (
        <NativeFloatingFab
          isFocused={activeFocus}
          open={open}
          hasUnread={hasUnread}
          label={fabLabel}
          onPress={handleToggle}
        />
      )}
    </>
  );
});

const styles = StyleSheet.create({
  backdrop: {
    backgroundColor: 'rgba(5, 10, 24, 0.48)',
    zIndex: 24,
  },
  popoverWrapWeb: {
    position: 'absolute',
    zIndex: 28,
  },
  popoverWrapNative: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 84,
    maxHeight: '72%',
    zIndex: 28,
  },
  popoverScrollContent: {
    paddingBottom: 2,
  },
  popoverCardWrap: {
    borderRadius: RADII.card,
  },
  fabWrapWeb: {
    position: 'absolute',
    zIndex: 32,
  },
  fabWrapNative: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    width: 76,
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 32,
  },
  fabFloatInner: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabHalo: {
    position: 'absolute',
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 1.5,
  },
  fabButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 16,
    elevation: 10,
  },
  glyphLayer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadDot: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },
});
