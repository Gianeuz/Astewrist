import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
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
import { usePabantayStore } from '../../src/store/usePabantayStore';

export default function SafetyNetScreen() {
  const theme = useAppTheme();
  const tr = useT();
  const band = usePabantayStore((s) => s.band);
  const tags = usePabantayStore((s) => s.tags);
  const session = usePabantayStore((s) => s.session);
  const restoreProtection = usePabantayStore((s) => s.restoreProtection);
  const previewPattern = usePabantayStore((s) => s.previewPattern);
  const demoToggleBandDrop = usePabantayStore((s) => s.demoToggleBandDrop);
  const [restoredMsg, setRestoredMsg] = useState<string | null>(null);

  const lowBatteryTag = tags.find((t) => t.batteryPct < 20) ?? tags[tags.length - 1];
  const heartbeatLost = session.activeJob?.status === 'heartbeat_lost';
  const allHealthy = band.connectionState === 'connected' && !heartbeatLost;

  const handleReconnect = async () => {
    await restoreProtection();
    setRestoredMsg('Reconnection confirmed. Pabantay protection restored.');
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
              ? 'Device & job monitoring active'
              : heartbeatLost
                ? 'Laptop / SSH heartbeat lost'
                : 'Wristband disconnected'}
          </Text>

          <Text style={[TYPE.bodyM, { color: theme.colors.textSecondary }]}>
            {heartbeatLost
              ? `No heartbeat received from ${session.activeJob?.hostName ?? 'thinkpad-arch'} for >45s. Your training script or SSH tunnel may have stalled.`
              : allHealthy
                ? 'Your Pabantay Band link, battery monitors, and fallback notifications are standing by.'
                : 'Your Pabantay Band is not currently connected, so silent wrist vibration alerts may not reach you.'}
          </Text>

          <View style={{ gap: 8 }}>
            {[
              'Reconnect Bluetooth or check your laptop SSH session.',
              'Keep the wristband within BLE range of your phone.',
              'Phone critical fallback notifications stay armed automatically.',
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

          <ActionButton
            label={tr('action.reconnectBand')}
            onPress={() => void handleReconnect()}
          />

          {restoredMsg ? <ToastBanner message={restoredMsg} /> : null}
        </Card>

        {/* Low Battery Watchdog Card */}
        <Card tone="warm" style={styles.lowBattRow}>
          <View style={[styles.iconBadge, { backgroundColor: `${theme.colors.amber}24` }]}>
            <Ionicons name="battery-dead-outline" size={20} color={theme.colors.amber} />
          </View>
          <View style={{ flex: 1, minWidth: 150, gap: 3 }}>
            <Text style={[TYPE.h4, { color: theme.colors.text }]}>Tag battery low</Text>
            <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
              {lowBatteryTag?.name ?? 'Student ID & Keys'} tag is at {lowBatteryTag?.batteryPct ?? 18}%.
              Replace or recharge soon.
            </Text>
          </View>
          <ActionButton
            label={tr('patterns.preview')}
            variant="secondary"
            compact
            onPress={() => void previewPattern('LOW_BATTERY', 2, 'Preview: two short buzzes.')}
          />
        </Card>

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
