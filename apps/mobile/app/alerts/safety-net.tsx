import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { FONTS, SPACING, TYPE } from '../../src/theme/tokens';
import {
  ActionButton,
  AppHeader,
  Card,
  HapticPulseBanner,
  ScreenScrollView,
  StatusPill,
  ToastBanner,
  useAppTheme,
  useT,
} from '../../src/components/ui';
import { useAstewristStore } from '../../src/store/useAstewristStore';

export default function SafetyNetScreen() {
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const band = useAstewristStore((s) => s.band);
  const alertOutputMode = useAstewristStore((s) => s.alertOutputMode);
  const setAlertOutputMode = useAstewristStore((s) => s.setAlertOutputMode);
  const tags = useAstewristStore((s) => s.tags);
  const session = useAstewristStore((s) => s.session);
  const restoreProtection = useAstewristStore((s) => s.restoreProtection);
  const previewPattern = useAstewristStore((s) => s.previewPattern);
  const demoToggleBandDrop = useAstewristStore((s) => s.demoToggleBandDrop);
  const [restoredMsg, setRestoredMsg] = useState<string | null>(null);

  const isWristbandMode = alertOutputMode === 'wristband';
  const lowBatteryTag = tags.find((t) => t.batteryPct < 20);
  const heartbeatLost = session.activeJob?.status === 'heartbeat_lost';
  const allHealthy = (!isWristbandMode || band.connectionState === 'connected') && !heartbeatLost;

  const handleReconnect = async () => {
    await restoreProtection();
    setRestoredMsg('Reconnection confirmed. Astewrist protection restored.');
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader title="Safety Net" showBack />
      <HapticPulseBanner />

      <ScreenScrollView bottomSafeArea contentContainerStyle={styles.content}>
        <Card
          tone={allHealthy ? 'default' : 'danger'}
          style={[
            styles.lapseCard,
            !allHealthy && { borderLeftWidth: 4, borderLeftColor: theme.colors.danger },
          ]}
        >
          <View style={styles.rowBetween}>
            <View
              style={[
                styles.iconBadge,
                {
                  backgroundColor: allHealthy
                    ? theme.colors.successBg
                    : `${theme.colors.danger}22`,
                },
              ]}
            >
              <Ionicons
                name={allHealthy ? 'shield-checkmark-outline' : 'bluetooth-outline'}
                size={22}
                color={allHealthy ? theme.colors.success : theme.colors.danger}
              />
            </View>
            <StatusPill
              label={allHealthy ? 'All links healthy' : 'Protection lapse'}
              variant={allHealthy ? 'success' : 'danger'}
            />
          </View>

          <Text style={[TYPE.h2, { color: theme.colors.text }]}>
            {allHealthy
              ? isWristbandMode
                ? 'Device & job monitoring active'
                : `${tr(`output.${alertOutputMode}`)} protection active`
              : heartbeatLost
                ? 'Laptop / SSH heartbeat lost'
                : 'Wristband disconnected'}
          </Text>

          <Text style={[TYPE.bodyM, { color: theme.colors.textSecondary }]}>
            {heartbeatLost
              ? `No heartbeat received from ${session.activeJob?.hostName ?? 'thinkpad-arch'} for >45s. Your training script or SSH tunnel may have stalled.`
              : allHealthy
                ? isWristbandMode
                  ? 'Your Astewrist Band link, battery monitors, and fallback notifications are standing by.'
                  : `No wristband required — alerts play directly via ${tr(`output.${alertOutputMode}`)}. Tag batteries and SSH/CLI heartbeats remain monitored.`
                : 'Your Astewrist Band is not currently connected, so silent wrist vibration alerts may not reach you. You can reconnect or switch to Phone Vibration / Earbuds Toot right now.'}
          </Text>

          <View style={{ gap: 8 }}>
            {[
              'Reconnect Bluetooth or check your laptop SSH session.',
              isWristbandMode
                ? 'Keep the wristband within BLE range of your phone.'
                : 'Keep phone vibration or Bluetooth earbuds connected for instant cues.',
              'Phone vibration & earbuds toot fallback stay armed automatically.',
            ].map((line) => (
              <View key={line} style={styles.checkLineRow}>
                <Ionicons
                  name="checkmark-outline"
                  size={15}
                  color={theme.colors.primary}
                  style={{ marginTop: 2 }}
                />
                <Text style={[styles.bullet, { color: theme.colors.textSecondary }]}>
                  {line}
                </Text>
              </View>
            ))}
          </View>

          {isWristbandMode && band.connectionState !== 'connected' ? (
            <View style={{ gap: 8 }}>
              <ActionButton
                label={tr('home.connectSim')}
                onPress={() => void handleReconnect()}
              />
              {!allHealthy ? (
                <ActionButton
                  label="Switch to Phone + Earbuds (No Band)"
                  variant="amber"
                  icon="headset-outline"
                  onPress={() => {
                    setAlertOutputMode('phone_and_earbuds');
                    setRestoredMsg('Switched to Phone + Earbuds — protection active without a wristband.');
                  }}
                />
              ) : null}
            </View>
          ) : (
            <ActionButton
              label="Configure Alert Output"
              variant="secondary"
              icon="headset-outline"
              onPress={() => router.push('/wristband-settings')}
            />
          )}

          {restoredMsg && allHealthy ? <ToastBanner message={restoredMsg} /> : null}
        </Card>

        {/* Low Battery Watchdog Card */}
        {lowBatteryTag && <Card tone="warm" style={styles.lowBattRow}>
          <View style={[styles.iconBadge, { backgroundColor: `${theme.colors.amber}24` }]}>
            <Ionicons name="battery-dead-outline" size={20} color={theme.colors.amber} />
          </View>
          <View style={{ flex: 1, minWidth: 150, gap: 3 }}>
            <Text style={[TYPE.h4, { color: theme.colors.text }]}>Tag battery low</Text>
            <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
              {lowBatteryTag.name} tag is at {lowBatteryTag.batteryPct}%.
              Replace or recharge soon.
            </Text>
          </View>
          <ActionButton
            label={tr('patterns.preview')}
            variant="secondary"
            compact
            onPress={() => void previewPattern('LOW_BATTERY', 2, 'Preview: two short buzzes.')}
          />
        </Card>}

        <ActionButton
          label={
            band.connectionState === 'connected'
              ? 'Simulate Band Disconnect (Demo)'
              : 'Restore Simulated Band Link'
          }
          variant="secondary"
          icon="flask-outline"
          onPress={() => {
            setRestoredMsg(null);
            demoToggleBandDrop();
          }}
        />
      </ScreenScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    paddingHorizontal: SPACING.md,
    paddingTop: 18,
    paddingBottom: 32,
    gap: 16,
  },
  lapseCard: {
    gap: 14,
  },
  iconBadge: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  checkLineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  bullet: {
    flex: 1,
    fontFamily: FONTS.medium,
    fontSize: 12.5,
    lineHeight: 18,
  },
  lowBattRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
  },
});
