import React from 'react';
import { useReducedMotion } from 'react-native-reanimated';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AlertOutputMode } from '@astewrist/core';
import { RADII, SPACING, TYPE } from '../theme/tokens';
import { nativePressStyle, webDataSet } from '../theme/responsive';
import { selectTopAlert, useAstewristStore } from '../store/useAstewristStore';
import { ActionButton, SegmentedControl, StatusPill, useAppTheme } from './ui';

export function DemoControlDeck() {
  const theme = useAppTheme();
  const reduced = useReducedMotion();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const open = useAstewristStore((s) => s.demoDrawerOpen);
  const setOpen = useAstewristStore((s) => s.setDemoDrawerOpen);
  const band = useAstewristStore((s) => s.band);
  const alertOutputMode = useAstewristStore((s) => s.alertOutputMode);
  const setAlertOutputMode = useAstewristStore((s) => s.setAlertOutputMode);
  const previewPattern = useAstewristStore((s) => s.previewPattern);
  const topAlert = useAstewristStore(selectTopAlert);

  const simulateWristbandTap = useAstewristStore((s) => s.simulateWristbandTap);
  const demoAdvanceEscalation = useAstewristStore((s) => s.demoAdvanceEscalation);
  const demoTriggerWellnessNudge = useAstewristStore((s) => s.demoTriggerWellnessNudge);
  const demoTriggerJobScenario = useAstewristStore((s) => s.demoTriggerJobScenario);
  const demoSetTagProximity = useAstewristStore((s) => s.demoSetTagProximity);
  const demoTriggerTagMotionSpike = useAstewristStore((s) => s.demoTriggerTagMotionSpike);
  const loadDemoTags = useAstewristStore((s) => s.loadDemoTags);
  const demoToggleBandDrop = useAstewristStore((s) => s.demoToggleBandDrop);
  const demoDrainBandBattery = useAstewristStore((s) => s.demoDrainBandBattery);
  const tags = useAstewristStore((s) => s.tags);

  const laptopTag = tags.find((t) => t.preset === 'laptop') ?? tags[0];
  const ssdTag = tags.find((t) => t.preset === 'usb_ssd') ?? tags[1] ?? tags[0];

  const runAndOpen = (fn: () => void, route?: string) => {
    fn();
    setOpen(false);
    if (route) {
      router.push(route as never);
    }
  };

  return (
    <Modal
      visible={open}
      transparent
      animationType={Platform.OS === 'web' || reduced ? 'fade' : 'slide'}
      onRequestClose={() => setOpen(false)}
    >
      <View style={styles.backdrop}>
        <Pressable
          {...webDataSet({ noScale: 'true' })}
          style={StyleSheet.absoluteFill}
          onPress={() => setOpen(false)}
        />
        <View
          {...webDataSet({ safeArea: 'sheet', deck: open ? 'open' : 'closed' })}
          style={[
            styles.sheet,
            {
              backgroundColor: theme.colors.canvas,
              borderColor: theme.colors.border,
              paddingBottom:
                Platform.OS === 'web' ? SPACING.lg : Math.max(SPACING.lg, insets.bottom + 12),
            },
          ]}
        >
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
              onPress={() => setOpen(false)}
              style={({ pressed }) => [
                styles.closeBtn,
                {
                  backgroundColor: pressed ? theme.colors.surfaceMuted : theme.colors.surface,
                },
                nativePressStyle(pressed),
              ]}
            >
              <Ionicons name="close" size={19} color={theme.colors.text} />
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
                        ? `${band.batteryPct}%`
                        : 'Disconnected'
                      : alertOutputMode === 'phone_vibrate'
                        ? 'Phone Motor'
                        : alertOutputMode === 'earbuds_tone'
                          ? 'Earbuds Toot'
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
                  void previewPattern('WELLNESS_NUDGE', 2, undefined, mode);
                }}
                options={[
                  { value: 'wristband', label: 'Band' },
                  { value: 'phone_vibrate', label: 'Phone' },
                  { value: 'earbuds_tone', label: 'Earbuds' },
                  { value: 'phone_and_earbuds', label: 'Both' },
                ]}
              />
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
                  band.batteryPct < 20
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

            {/* Section 4: Setup & Essentials Guard */}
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
                4. Setup & Essentials Guard (BLE Tags)
              </Text>
              {!tags.length && (
                <ActionButton label="Load sample tags" onPress={loadDemoTags} />
              )}
              {laptopTag ? (
                <ActionButton
                  label={`Nap / Away: Move ${laptopTag.name} (Anti-Theft Buzz)`}
                  icon="shield-outline"
                  variant="danger"
                  compact
                  onPress={() =>
                    runAndOpen(() => demoTriggerTagMotionSpike(laptopTag.id), '/alerts/gear-alert')
                  }
                />
              ) : null}
              {ssdTag ? (
                <ActionButton
                  label={`Leave-Behind: Walk away from ${ssdTag.name}`}
                  icon="walk-outline"
                  variant="amber"
                  compact
                  onPress={() =>
                    runAndOpen(
                      () => demoSetTagProximity(ssdTag.id, 'too_far'),
                      '/alerts/gear-alert',
                    )
                  }
                />
              ) : null}
              <ActionButton
                disabled={!tags.length}
                label="Reset All Gear Tags to Near"
                icon="refresh-outline"
                variant="secondary"
                compact
                onPress={() => {
                  tags.forEach((tag) => demoSetTagProximity(tag.id, 'near'));
                  setOpen(false);
                }}
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 10, 24, 0.68)',
    justifyContent: 'flex-end',
    alignItems: 'center',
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
