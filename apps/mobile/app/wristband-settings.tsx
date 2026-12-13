import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ORDERED_HAPTIC_PATTERNS, type HapticPatternId } from '@pabantay/core';
import { FONTS, SPACING } from '../src/theme/tokens';
import {
  ActionButton,
  AppHeader,
  Card,
  ChipButton,
  HapticPulseBanner,
  ScreenScrollView,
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
      <AppHeader showBack />
      <HapticPulseBanner />

      <ScreenScrollView bottomSafeArea contentContainerStyle={styles.content}>
        <View style={{ gap: 2 }}>
          <Text style={[styles.kicker, { color: theme.colors.primary }]}>WRISTBAND SETTINGS</Text>
          <Text style={[styles.title, { color: theme.colors.text }]}>{band.name}</Text>
        </View>

        <Card style={{ gap: 12 }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                {isConnected ? tr('status.connected') : tr('status.disconnected')}
              </Text>
              <Text style={[styles.sub, { color: theme.colors.textSecondary }]}>
                {band.batteryPct}% battery · Last synced {formatRelativeTime(band.lastSyncedAtMs)}
              </Text>
              <Text selectable style={[styles.mono, { color: theme.colors.textMuted }]}>
                Firmware {band.firmwareVersion} · BLE GATT 6e400001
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
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Vibration strength
            </Text>
            <Text style={[styles.mono, { color: theme.colors.primary }]}>
              {vibrationStrengthPct}%
            </Text>
          </View>
          <View style={styles.chipRow}>
            {[
              { label: 'Soft (45%)', val: 45 },
              { label: 'Balanced (75%)', val: 75 },
              { label: 'Strong (100%)', val: 100 },
            ].map((lvl) => (
              <ChipButton
                key={lvl.val}
                label={lvl.label}
                active={vibrationStrengthPct === lvl.val}
                onPress={() => setVibrationStrength(lvl.val)}
              />
            ))}
          </View>
        </Card>

        <Card style={{ paddingVertical: 6 }}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text, marginBottom: 6 }]}>
            Preview patterns
          </Text>
          {ORDERED_HAPTIC_PATTERNS.map((pattern, idx) => (
            <View
              key={pattern.id}
              style={[
                styles.patternRow,
                idx > 0 && { borderTopWidth: 1, borderTopColor: theme.colors.border },
              ]}
            >
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <Text style={[styles.patternTitle, { color: theme.colors.text }]}>
                  {tr(pattern.titleKey)}
                </Text>
                <Text style={[styles.glyph, { color: theme.colors.amber }]}>{pattern.glyph}</Text>
              </View>
              <ActionButton
                label={tr('patterns.preview')}
                variant="secondary"
                compact
                onPress={() => void handlePreview(pattern.id, pattern.previewToastKey)}
              />
            </View>
          ))}
        </Card>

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
    padding: SPACING.md,
    gap: 16,
    paddingBottom: 32,
  },
  kicker: {
    fontFamily: FONTS.extrabold,
    fontSize: 11,
    letterSpacing: 0.9,
  },
  title: {
    fontFamily: FONTS.extrabold,
    fontSize: 22,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  sectionTitle: {
    fontFamily: FONTS.bold,
    fontSize: 15,
  },
  sub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
  },
  mono: {
    fontFamily: FONTS.mono,
    fontSize: 11,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  patternRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
  },
  patternTitle: {
    fontFamily: FONTS.semibold,
    fontSize: 13,
  },
  glyph: {
    fontFamily: FONTS.mono,
    fontSize: 12,
  },
});
