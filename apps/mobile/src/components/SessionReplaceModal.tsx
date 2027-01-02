import React, { useEffect } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { AppIcon } from './icons';
import {
  MOTION_DURATION,
  MOTION_EASING,
  MOTION_SPRING,
  resolveDuration,
  useDelayedUnmount,
  type OverlayPhase,
} from '../theme/motion';
import { RADII, SPACING, TYPE } from '../theme/tokens';
import { webDataSet } from '../theme/responsive';
import { useAstewristStore } from '../store/useAstewristStore';
import { ActionButton, StatusPill, useAppTheme, useT } from './ui';

export interface SessionReplaceModalProps {
  visible: boolean;
  onReturnOrResume: () => void;
  onEndAndStart: () => void;
  onCancel: () => void;
}

interface ReplaceModalFrameProps {
  phase: OverlayPhase;
  cancelLabel: string;
  onCancel: () => void;
  dialogStyle: ViewStyle;
  children: React.ReactNode;
}

function WebReplaceModalFrame({
  phase,
  cancelLabel,
  onCancel,
  dialogStyle,
  children,
}: ReplaceModalFrameProps) {
  const closing = phase === 'closing';
  const overlayState = closing ? 'closing' : 'open';

  return (
    <View style={styles.backdrop} pointerEvents={closing ? 'none' : 'auto'}>
      <View
        {...webDataSet({ overlayBackdrop: overlayState })}
        pointerEvents={closing ? 'none' : 'auto'}
        style={[StyleSheet.absoluteFill, styles.scrim]}
      >
        <Pressable
          {...webDataSet({ noScale: 'true' })}
          accessibilityRole="button"
          accessibilityLabel={cancelLabel}
          style={StyleSheet.absoluteFill}
          onPress={closing ? undefined : onCancel}
        />
      </View>
      <View
        {...webDataSet({ modal: overlayState })}
        accessibilityViewIsModal={!closing}
        pointerEvents={closing ? 'none' : 'auto'}
        style={[styles.dialog, dialogStyle]}
      >
        {children}
      </View>
    </View>
  );
}

function NativeReplaceModalFrame({
  phase,
  cancelLabel,
  onCancel,
  dialogStyle,
  children,
}: ReplaceModalFrameProps) {
  const reduced = Boolean(useReducedMotion());
  const closing = phase === 'closing';
  const backdropOpacity = useSharedValue(reduced ? (closing ? 0 : 1) : 0);
  const dialogOpacity = useSharedValue(reduced ? (closing ? 0 : 1) : 0);
  const dialogScale = useSharedValue(reduced ? 1 : 0.96);
  const dialogTranslateY = useSharedValue(reduced ? 0 : 8);

  useEffect(() => {
    const isClosing = phase === 'closing';
    const duration = resolveDuration(
      isClosing ? MOTION_DURATION.fast : MOTION_DURATION.normal,
      reduced,
    );
    const targetOpacity = isClosing ? 0 : 1;
    const targetScale = isClosing ? (reduced ? 1 : 0.97) : 1;
    const targetY = isClosing ? (reduced ? 0 : 4) : 0;

    if (duration === 0) {
      backdropOpacity.set(targetOpacity);
      dialogOpacity.set(targetOpacity);
      dialogScale.set(targetScale);
      dialogTranslateY.set(targetY);
      return;
    }

    const timingConfig = { duration, easing: MOTION_EASING.out };
    backdropOpacity.set(withTiming(targetOpacity, timingConfig));
    dialogOpacity.set(withTiming(targetOpacity, timingConfig));
    dialogScale.set(
      isClosing
        ? withTiming(targetScale, timingConfig)
        : withSpring(1, MOTION_SPRING.tactile),
    );
    dialogTranslateY.set(
      isClosing
        ? withTiming(targetY, timingConfig)
        : withSpring(0, MOTION_SPRING.tactile),
    );
  }, [phase, reduced, backdropOpacity, dialogOpacity, dialogScale, dialogTranslateY]);

  const backdropAnimatedStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.get(),
  }));

  const dialogAnimatedStyle = useAnimatedStyle(() => ({
    opacity: dialogOpacity.get(),
    transform: [
      { scale: dialogScale.get() },
      { translateY: dialogTranslateY.get() },
    ],
  }));

  return (
    <View style={styles.backdrop} pointerEvents={closing ? 'none' : 'auto'}>
      <Animated.View
        pointerEvents={closing ? 'none' : 'auto'}
        style={[StyleSheet.absoluteFill, styles.scrim, backdropAnimatedStyle]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={cancelLabel}
          style={StyleSheet.absoluteFill}
          onPress={closing ? undefined : onCancel}
        />
      </Animated.View>
      <Animated.View
        accessibilityViewIsModal={!closing}
        pointerEvents={closing ? 'none' : 'auto'}
        style={[styles.dialog, dialogStyle, dialogAnimatedStyle]}
      >
        {children}
      </Animated.View>
    </View>
  );
}

interface SessionReplaceModalContentProps {
  mounted: boolean;
  phase: OverlayPhase;
  onReturnOrResume: () => void;
  onEndAndStart: () => void;
  onCancel: () => void;
}

function SessionReplaceModalContent({
  mounted,
  phase,
  onReturnOrResume,
  onEndAndStart,
  onCancel,
}: SessionReplaceModalContentProps) {
  const theme = useAppTheme();
  const tr = useT();

  const sessionTitle = useAstewristStore((s) => s.session.config?.title ?? '');
  const sessionStatus = useAstewristStore((s) => s.session.status);

  const closing = phase === 'closing';
  const isPaused = sessionStatus === 'paused';
  const isAlerting = sessionStatus === 'alerting';
  const statusLabel = isPaused
    ? tr('landing.pause') === 'Pause'
      ? 'Paused'
      : 'Naka-pause'
    : isAlerting
      ? 'Alert'
      : tr('output.activeTag');

  const dialogThemeStyle: ViewStyle = {
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.colors.borderStrong,
  };

  const dialogContent = (
    <>
      <View style={styles.headerRow}>
        <View
          style={[
            styles.iconWrap,
            { backgroundColor: theme.colors.warmSurface },
          ]}
        >
          <AppIcon name="timer-outline" size={20} color={theme.colors.amber} />
        </View>
        <StatusPill
          label={statusLabel}
          variant={isAlerting ? 'warning' : isPaused ? 'neutral' : 'primary'}
        />
      </View>

      <View style={{ gap: 6 }}>
        <Text accessibilityRole="header" style={[TYPE.h2, { color: theme.colors.text }]}>
          {tr('replace.title')}
        </Text>
        {sessionTitle ? (
          <Text
            numberOfLines={2}
            style={[TYPE.h4, { color: theme.colors.actionText }]}
          >
            {sessionTitle}
          </Text>
        ) : null}
        <Text style={[TYPE.bodyM, { color: theme.colors.textSecondary }]}>
          {tr('replace.body')}
        </Text>
      </View>

      <View style={styles.actions}>
        <ActionButton
          label={tr(isPaused ? 'replace.resume' : 'replace.return')}
          icon={isPaused ? 'play' : 'open-outline'}
          variant="primary"
          onPress={() => {
            if (!closing) onReturnOrResume();
          }}
        />
        <ActionButton
          label={tr('replace.endAndStart')}
          icon="swap-horizontal-outline"
          variant="danger"
          onPress={() => {
            if (!closing) onEndAndStart();
          }}
        />
        <ActionButton
          label={tr('replace.cancel')}
          variant="ghost"
          onPress={() => {
            if (!closing) onCancel();
          }}
        />
      </View>
    </>
  );

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      onRequestClose={onCancel}
    >
      {Platform.OS === 'web' ? (
        <WebReplaceModalFrame
          phase={phase}
          cancelLabel={tr('replace.cancel')}
          onCancel={onCancel}
          dialogStyle={dialogThemeStyle}
        >
          {dialogContent}
        </WebReplaceModalFrame>
      ) : (
        <NativeReplaceModalFrame
          phase={phase}
          cancelLabel={tr('replace.cancel')}
          onCancel={onCancel}
          dialogStyle={dialogThemeStyle}
        >
          {dialogContent}
        </NativeReplaceModalFrame>
      )}
    </Modal>
  );
}

export function SessionReplaceModal({
  visible,
  onReturnOrResume,
  onEndAndStart,
  onCancel,
}: SessionReplaceModalProps) {
  const { mounted, phase } = useDelayedUnmount(visible, MOTION_DURATION.fast);

  useEffect(() => {
    if (!visible || Platform.OS !== 'web' || typeof window === 'undefined') return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [visible, onCancel]);

  if (!mounted) return null;

  return (
    <SessionReplaceModalContent
      mounted={mounted}
      phase={phase}
      onReturnOrResume={onReturnOrResume}
      onEndAndStart={onEndAndStart}
      onCancel={onCancel}
    />
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.md,
  },
  scrim: {
    backgroundColor: 'rgba(5, 10, 24, 0.7)',
  },
  dialog: {
    width: '100%',
    maxWidth: 380,
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    gap: SPACING.sm,
    paddingTop: 4,
  },
});
