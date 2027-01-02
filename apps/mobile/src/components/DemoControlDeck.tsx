import React, { useEffect } from 'react';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { AppIcon } from './icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AlertOutputMode } from '@astewrist/core';
import {
  MOTION_DURATION,
  MOTION_EASING,
  MOTION_SPRING,
  resolveDuration,
  type OverlayPhase,
} from '../theme/motion';
import { RADII, SPACING, TYPE } from '../theme/tokens';
import { nativePressStyle, webDataSet } from '../theme/responsive';
import { selectTopAlert, useAstewristStore } from '../store/useAstewristStore';
import { ActionButton, SegmentedControl, StatusPill, ToastBanner, useAppTheme, useDeviceFeedback } from './ui';

export interface DemoControlDeckProps {
  phase?: OverlayPhase;
}

interface DemoDeckFrameProps {
  phase: OverlayPhase;
  onClose: () => void;
  sheetStyle: ViewStyle;
  children: React.ReactNode;
}

function WebDemoDeckFrame({
  phase,
  onClose,
  sheetStyle,
  children,
}: DemoDeckFrameProps) {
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
          style={StyleSheet.absoluteFill}
          onPress={closing ? undefined : onClose}
        />
      </View>
      <View
        {...webDataSet({ safeArea: 'sheet', deck: overlayState })}
        pointerEvents={closing ? 'none' : 'auto'}
        style={[styles.sheet, sheetStyle]}
      >
        {children}
      </View>
    </View>
  );
}

function NativeDemoDeckFrame({
  phase,
  onClose,
  sheetStyle,
  children,
}: DemoDeckFrameProps) {
  const reduced = Boolean(useReducedMotion());
  const closing = phase === 'closing';
  const backdropOpacity = useSharedValue(reduced ? (closing ? 0 : 1) : 0);
  const sheetOpacity = useSharedValue(reduced ? (closing ? 0 : 1) : 0);
  const sheetTranslateY = useSharedValue(reduced ? 0 : 28);

  useEffect(() => {
    const isClosing = phase === 'closing';
    const duration = resolveDuration(
      isClosing ? MOTION_DURATION.sheetClose : MOTION_DURATION.sheetOpen,
      reduced,
    );
    const targetOpacity = isClosing ? 0 : 1;
    const targetY = isClosing ? (reduced ? 0 : 24) : 0;

    if (duration === 0) {
      backdropOpacity.set(targetOpacity);
      sheetOpacity.set(targetOpacity);
      sheetTranslateY.set(targetY);
      return;
    }

    const timingConfig = { duration, easing: MOTION_EASING.out };
    backdropOpacity.set(
      withTiming(targetOpacity, {
        duration: resolveDuration(isClosing ? MOTION_DURATION.sheetClose : 200, reduced),
        easing: MOTION_EASING.out,
      }),
    );
    sheetOpacity.set(withTiming(targetOpacity, timingConfig));
    sheetTranslateY.set(
      isClosing
        ? withTiming(targetY, timingConfig)
        : withSpring(0, MOTION_SPRING.tactile),
    );
  }, [phase, reduced, backdropOpacity, sheetOpacity, sheetTranslateY]);

  const backdropAnimatedStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.get(),
  }));

  const sheetAnimatedStyle = useAnimatedStyle(() => ({
    opacity: sheetOpacity.get(),
    transform: [{ translateY: sheetTranslateY.get() }],
  }));

  return (
    <View style={styles.backdrop} pointerEvents={closing ? 'none' : 'auto'}>
      <Animated.View
        pointerEvents={closing ? 'none' : 'auto'}
        style={[StyleSheet.absoluteFill, styles.scrim, backdropAnimatedStyle]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={closing ? undefined : onClose}
        />
      </Animated.View>
      <Animated.View
        pointerEvents={closing ? 'none' : 'auto'}
        style={[styles.sheet, sheetStyle, sheetAnimatedStyle]}
      >
        {children}
      </Animated.View>
    </View>
  );
}

export function DemoControlDeck({ phase = 'open' }: DemoControlDeckProps = {}) {
  const theme = useAppTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const setOpen = useAstewristStore((s) => s.setDemoDrawerOpen);
  const band = useAstewristStore((s) => s.band);
  const alertOutputMode = useAstewristStore((s) => s.alertOutputMode);
  const setAlertOutputMode = useAstewristStore((s) => s.setAlertOutputMode);
  const previewPattern = useAstewristStore((s) => s.previewPattern);
  const feedback = useDeviceFeedback();
  const topAlert = useAstewristStore(selectTopAlert);

  const simulateWristbandTap = useAstewristStore((s) => s.simulateWristbandTap);
  const demoAdvanceEscalation = useAstewristStore((s) => s.demoAdvanceEscalation);
  const demoTriggerWellnessNudge = useAstewristStore((s) => s.demoTriggerWellnessNudge);
  const demoTriggerJobScenario = useAstewristStore((s) => s.demoTriggerJobScenario);
  const demoToggleBandDrop = useAstewristStore((s) => s.demoToggleBandDrop);
  const demoDrainBandBattery = useAstewristStore((s) => s.demoDrainBandBattery);

  const closing = phase === 'closing';
  const handleClose = () => {
    if (!closing) {
      setOpen(false);
    }
  };

  const runAndOpen = (fn: () => void, route?: string) => {
    if (closing) return;
    fn();
    setOpen(false);
    if (route) {
      router.push(route as never);
    }
  };

  const sheetThemeStyle: ViewStyle = {
    backgroundColor: theme.colors.canvas,
    borderColor: theme.colors.border,
    paddingBottom:
      Platform.OS === 'web' ? SPACING.lg : Math.max(SPACING.lg, insets.bottom + 12),
  };

  const sheetContent = (
    <>
      <View style={[styles.grabHandle, { backgroundColor: theme.colors.borderStrong }]} />
      <View style={styles.sheetHeader}>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text style={[TYPE.caption, { color: theme.colors.amber }]}>
            PITCH & CAPSTONE SIMULATOR
          </Text>
          <Text style={[TYPE.h2, { color: theme.colors.text }]}>
            Hardware & CLI Demo Deck
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close Demo Deck"
          hitSlop={4}
          onPress={handleClose}
          style={({ pressed }) => [
            styles.closeBtn,
            {
              backgroundColor: pressed ? theme.colors.surfaceMuted : theme.colors.surface,
            },
            nativePressStyle(pressed),
          ]}
        >
          <AppIcon name="close" size={19} color={theme.colors.text} />
        </Pressable>
      </View>

      <ScrollView
        {...webDataSet({ scroll: 'vertical' })}
        contentContainerStyle={styles.body}
        showsVerticalScrollIndicator={false}
      >
            {/* Section 1: Wristband */}
            <View
              style={[
                styles.section,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.mode === 'dark' ? theme.colors.border : 'transparent',
                  borderWidth: 1,
                },
              ]}
            >
              <View style={styles.sectionHeader}>
                <Text style={[TYPE.h4, { color: theme.colors.text, flexShrink: 1 }]}>
                  1. Alert Output & Band
                </Text>
                <StatusPill
                  label={
                    alertOutputMode === 'wristband'
                      ? band.connectionState === 'connected'
                        ? band.batteryPct == null ? '—' : `${band.batteryPct}%`
                        : 'Disconnected'
                      : alertOutputMode === 'phone_vibrate'
                        ? 'Phone Motor'
                        : alertOutputMode === 'earbuds_tone'
                          ? 'Earbuds Chime'
                          : 'Phone + Earbuds'
                  }
                  variant={
                    alertOutputMode === 'wristband'
                      ? band.connectionState === 'connected'
                        ? 'success'
                        : 'danger'
                      : 'warning'
                  }
                />
              </View>
              <SegmentedControl<AlertOutputMode>
                value={alertOutputMode}
                onChange={(mode) => {
                  setAlertOutputMode(mode);
                  void feedback.run(previewPattern('WELLNESS_NUDGE', 2, undefined, mode));
                }}
                options={[
                  { value: 'wristband', label: 'Band' },
                  { value: 'phone_vibrate', label: 'Phone' },
                  { value: 'earbuds_tone', label: 'Earbuds' },
                  { value: 'phone_and_earbuds', label: 'Both' },
                ]}
              />
              <ToastBanner {...feedback.notice} />
              <View style={styles.rowWrap}>
                <ActionButton
                  label="Simulate Tap"
                  disabled={band.connectionState !== 'connected'}
                  icon="hand-left-outline"
                  variant="amber"
                  compact
                  style={styles.flexBtn}
                  onPress={() => runAndOpen(simulateWristbandTap)}
                />
                <ActionButton
                  label={band.connectionState === 'connected' ? 'Drop Link' : 'Connect demo band'}
                  icon="bluetooth-outline"
                  variant="secondary"
                  compact
                  style={styles.flexBtn}
                  onPress={() =>
                    runAndOpen(
                      demoToggleBandDrop,
                      band.connectionState === 'connected' ? '/alerts/safety-net' : undefined,
                    )
                  }
                />
              </View>
              {band.connectionState === 'connected' && <ActionButton
                label={
                  (band.batteryPct ?? 100) < 20
                    ? 'Restore Band Battery (84%)'
                    : 'Drain Band Battery to 15% (Low Batt Buzz)'
                }
                icon="battery-dead-outline"
                variant="secondary"
                compact
                onPress={() => runAndOpen(demoDrainBandBattery)}
              />}
            </View>

            {/* Section 2: Smart Sessions & Escalation */}
            <View
              style={[
                styles.section,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.mode === 'dark' ? theme.colors.border : 'transparent',
                  borderWidth: 1,
                },
              ]}
            >
              <Text style={[TYPE.h4, { color: theme.colors.text }]}>
                2. Smart Session & Escalating Alerts
              </Text>
              <View style={styles.rowWrap}>
                <ActionButton
                  label={
                    topAlert?.patternId === 'TIMER_JOB_WAKEUP'
                      ? `Escalate → Stage ${Math.min(3, topAlert.stage + 1)}`
                      : 'Wake-Up Stage 1'
                  }
                  icon="pulse-outline"
                  variant="primary"
                  compact
                  style={styles.flexBtn}
                  onPress={() => runAndOpen(demoAdvanceEscalation, '/alerts/session-alert')}
                />
                <ActionButton
                  label="20-20-20 Eye Break"
                  icon="eye-outline"
                  variant="secondary"
                  compact
                  style={styles.flexBtn}
                  onPress={() => runAndOpen(demoTriggerWellnessNudge, '/alerts/session-alert')}
                />
              </View>
            </View>

            {/* Section 3: Build CLI Events */}
            <View
              style={[
                styles.section,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.mode === 'dark' ? theme.colors.border : 'transparent',
                  borderWidth: 1,
                },
              ]}
            >
              <Text style={[TYPE.h4, { color: theme.colors.text }]}>
                3. Build (`astewrist run`)
              </Text>
              <View style={styles.rowWrap}>
                <ActionButton
                  label="Job Finishing (94%)"
                  icon="hourglass-outline"
                  variant="secondary"
                  compact
                  style={styles.flexBtn}
                  onPress={() =>
                    runAndOpen(() => demoTriggerJobScenario('finishing'), '/alerts/session-alert')
                  }
                />
                <ActionButton
                  label="CUDA OOM Crash"
                  icon="warning-outline"
                  variant="danger"
                  compact
                  style={styles.flexBtn}
                  onPress={() =>
                    runAndOpen(() => demoTriggerJobScenario('oom'), '/alerts/session-alert')
                  }
                />
              </View>
              <View style={styles.rowWrap}>
                <ActionButton
                  label="Job Completed (0)"
                  icon="checkmark-done-outline"
                  variant="primary"
                  compact
                  style={styles.flexBtn}
                  onPress={() =>
                    runAndOpen(() => demoTriggerJobScenario('completed'), '/alerts/session-alert')
                  }
                />
                <ActionButton
                  label="SSH Heartbeat Lost"
                  icon="cloud-offline-outline"
                  variant="secondary"
                  compact
                  style={styles.flexBtn}
                  onPress={() =>
                    runAndOpen(() => demoTriggerJobScenario('heartbeat_lost'), '/alerts/safety-net')
                  }
                />
              </View>
            </View>
      </ScrollView>
    </>
  );

  return (
    <Modal
      visible={phase !== 'closed'}
      transparent
      animationType="none"
      onRequestClose={() => setOpen(false)}
    >
      {Platform.OS === 'web' ? (
        <WebDemoDeckFrame phase={phase} onClose={handleClose} sheetStyle={sheetThemeStyle}>
          {sheetContent}
        </WebDemoDeckFrame>
      ) : (
        <NativeDemoDeckFrame phase={phase} onClose={handleClose} sheetStyle={sheetThemeStyle}>
          {sheetContent}
        </NativeDemoDeckFrame>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  scrim: {
    backgroundColor: 'rgba(5, 10, 24, 0.68)',
  },
  sheet: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '88%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    paddingTop: 10,
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.lg,
  },
  grabHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    gap: 12,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    gap: 12,
    paddingBottom: 16,
  },
  section: {
    borderRadius: RADII.card,
    padding: 14,
    gap: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  flexBtn: {
    flexGrow: 1,
    flexBasis: '46%',
    minWidth: 140,
  },
});
