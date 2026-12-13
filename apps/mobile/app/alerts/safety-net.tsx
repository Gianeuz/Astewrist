import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FONTS, SPACING } from '../../src/theme/tokens';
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

  const handleReconnect = async () => {
    await restoreProtection();
    setRestoredMsg('Reconnection confirmed. Pabantay protection restored.');
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader showBack />
      <HapticPulseBanner />

      <ScreenScrollView bottomSafeArea contentContainerStyle={styles.content}>
        <Text style={[styles.kicker, { color: theme.colors.primary }]}>
          SAFETY NET · DEVICE & RUN RELIABILITY
        </Text>

        {/* Wristband / Heartbeat Lapse Card (Pagising pp. 42-43) */}
        <Card
          tone="danger"
          style={[
            styles.lapseCard,
            { borderLeftWidth: 5, borderLeftColor: theme.colors.danger },
          ]}
        >
          <View style={styles.rowBetween}>
            <Ionicons name="bluetooth-outline" size={28} color={theme.colors.danger} />
            <StatusPill
              label={
                band.connectionState === 'connected' && !heartbeatLost
                  ? 'All links healthy'
                  : 'Warning: protection lapse'
              }
              variant={band.connectionState === 'connected' && !heartbeatLost ? 'success' : 'danger'}
            />
          </View>

          <Text style={[styles.title, { color: theme.colors.text }]}>
            {heartbeatLost ? 'Laptop / SSH heartbeat lost' : 'Wristband disconnected'}
          </Text>

          <Text style={[styles.sub, { color: theme.colors.textSecondary }]}>
            {heartbeatLost
              ? `No heartbeat received from ${session.activeJob?.hostName ?? 'thinkpad-arch'} for >45s. Your training script or SSH tunnel may have stalled.`
              : 'Your Pabantay Band is not currently connected, so silent wrist vibration alerts may not reach you.'}
          </Text>

          <View style={{ gap: 4 }}>
            <Text style={[styles.bullet, { color: theme.colors.textSecondary }]}>
              • Reconnect Bluetooth or check your laptop SSH session.
            </Text>
            <Text style={[styles.bullet, { color: theme.colors.textSecondary }]}>
              • Bring the wristband closer to your phone.
            </Text>
            <Text style={[styles.bullet, { color: theme.colors.textSecondary }]}>
              • Phone critical fallback notifications stay armed automatically.
            </Text>
          </View>

          <ActionButton
            label={tr('action.reconnectBand')}
            onPress={() => void handleReconnect()}
          />

          {restoredMsg ? <ToastBanner message={restoredMsg} /> : null}
        </Card>

        {/* Low Battery Watchdog Card */}
        <Card tone="warm" style={styles.lowBattRow}>
          <Ionicons name="battery-dead-outline" size={24} color={theme.colors.warning} />
          <View style={{ flex: 1, minWidth: 150, gap: 3 }}>
            <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Tag battery low</Text>
            <Text style={[styles.sub, { color: theme.colors.textSecondary }]}>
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
    padding: SPACING.md,
    gap: 16,
    paddingBottom: 28,
  },
  kicker: {
    fontFamily: FONTS.extrabold,
    fontSize: 11,
    letterSpacing: 0.9,
  },
  lapseCard: {
    gap: 12,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    fontFamily: FONTS.extrabold,
    fontSize: 19,
  },
  cardTitle: {
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
  sub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 18,
  },
  bullet: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    lineHeight: 18,
  },
  lowBattRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
  },
});
