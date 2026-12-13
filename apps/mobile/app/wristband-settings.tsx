import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ORDERED_HAPTIC_PATTERNS, type HapticPatternId } from '@pabantay/core';
import { FONTS, SPACING, TYPE } from '../src/theme/tokens';
import {
  ActionButton,
  AppHeader,
  Card,
  HairlineDivider,
  HapticPulseBanner,
  ScreenScrollView,
  SectionHeader,
  SegmentedControl,
  StatusPill,
  ToastBanner,
  formatRelativeTime,
  useAppTheme,
  useT,
} from '../src/components/ui';
import { usePabantayStore } from '../src/store/usePabantayStore';

export default function WristbandSettingsScreen() {
  const theme = useAppTheme();
  const tr = useT();
  const band = usePabantayStore((s) => s.band);
  const vibrationStrengthPct = usePabantayStore((s) => s.vibrationStrengthPct);
  const setVibrationStrength = usePabantayStore((s) => s.setVibrationStrength);
  const previewPattern = usePabantayStore((s) => s.previewPattern);
  const findMyWristband = usePabantayStore((s) => s.findMyWristband);
  const connectBand = usePabantayStore((s) => s.connectBand);
  const disconnectBand = usePabantayStore((s) => s.disconnectBand);
  const [toast, setToast] = useState<string | null>(null);

  const isConnected = band.connectionState === 'connected';

  const handlePreview = async (id: HapticPatternId, toastKey: string) => {
    const msg = tr(toastKey);
    await previewPattern(id, 2, msg);
    setToast(msg);
  };

  const handleFind = async () => {
    await findMyWristband();
    setToast('Find My Wristband active — simulated vibration confirmed.');
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader title="Wristband" showBack />
      <HapticPulseBanner />

      <ScreenScrollView bottomSafeArea contentContainerStyle={styles.content}>
        <View style={{ gap: 4 }}>
          <Text style={[TYPE.h1, { color: theme.colors.text }]}>{band.name}</Text>
          <Text selectable style={[styles.mono, { color: theme.colors.textMuted }]}>
            Firmware {band.firmwareVersion} · BLE GATT 6e400001
          </Text>
        </View>

        <Card style={{ gap: 14 }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
              <Text style={[TYPE.h4, { color: theme.colors.text }]}>
                {isConnected ? tr('status.connected') : tr('status.disconnected')}
              </Text>
              <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
                {band.batteryPct}% battery · Last synced {formatRelativeTime(band.lastSyncedAtMs)}
              </Text>
            </View>
            <StatusPill
              label={isConnected ? tr('status.connected') : tr('status.disconnected')}
              variant={isConnected ? 'success' : 'danger'}
            />
          </View>

          <ActionButton
            label={isConnected ? 'Simulate Disconnect' : 'Reconnect Pabantay Band'}
            variant={isConnected ? 'secondary' : 'primary'}
            compact
            onPress={() => void (isConnected ? disconnectBand() : connectBand())}
          />
        </Card>

        <Card style={{ gap: 12 }}>
          <View style={styles.rowBetween}>
            <Text style={[TYPE.h4, { color: theme.colors.text }]}>Vibration strength</Text>
            <Text style={[styles.mono, { color: theme.colors.primary }]}>
              {vibrationStrengthPct}%
            </Text>
          </View>
          <SegmentedControl
            value={String(vibrationStrengthPct)}
            onChange={(val) => setVibrationStrength(Number(val))}
            options={[
              { value: '45', label: 'Soft (45%)' },
              { value: '75', label: 'Balanced (75%)' },
              { value: '100', label: 'Strong (100%)' },
            ]}
          />
        </Card>

        <View style={{ gap: 10 }}>
          <SectionHeader title="Preview patterns" />
          <Card style={styles.groupedCard}>
            {ORDERED_HAPTIC_PATTERNS.map((pattern, idx) => (
              <React.Fragment key={pattern.id}>
                {idx > 0 ? <HairlineDivider /> : null}
                <View style={styles.patternRow}>
                  <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                    <Text style={[TYPE.h4, { color: theme.colors.text }]}>
                      {tr(pattern.titleKey)}
                    </Text>
                    <Text style={[styles.glyph, { color: theme.colors.amber }]}>
                      {pattern.glyph}
                    </Text>
                  </View>
                  <ActionButton
                    label={tr('patterns.preview')}
                    variant="secondary"
                    compact
                    onPress={() => void handlePreview(pattern.id, pattern.previewToastKey)}
                  />
                </View>
              </React.Fragment>
            ))}
          </Card>
        </View>

        <ActionButton
          label={tr('action.findMyBand')}
          variant="amber"
          icon="radio-outline"
          onPress={() => void handleFind()}
        />

        {toast ? <ToastBanner message={toast} /> : null}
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
    gap: 18,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  mono: {
    fontFamily: FONTS.mono,
    fontSize: 11.5,
  },
  groupedCard: {
    paddingVertical: 4,
    paddingHorizontal: 14,
  },
  patternRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  glyph: {
    fontFamily: FONTS.mono,
    fontSize: 12,
  },
});
