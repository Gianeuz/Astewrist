import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { FONTS, MIN_TOUCH_TARGET, SPACING } from '../../src/theme/tokens';
import { useResponsiveLayout } from '../../src/theme/responsive';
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

export default function PairBandScreen() {
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const { isCompactWidth, isShortHeight } = useResponsiveLayout();
  const band = usePabantayStore((s) => s.band);
  const bandFoundNearby = usePabantayStore((s) => s.bandFoundNearby);
  const scanForBand = usePabantayStore((s) => s.scanForBand);
  const connectBand = usePabantayStore((s) => s.connectBand);
  const previewPattern = usePabantayStore((s) => s.previewPattern);
  const [testSent, setTestSent] = useState(false);

  const isConnected = band.connectionState === 'connected';
  const isScanning = band.connectionState === 'scanning';
  const isConnecting = band.connectionState === 'connecting';

  const handleTestVibration = async () => {
    await previewPattern('WELLNESS_NUDGE', 2, tr('pairBand.testToast'));
    setTestSent(true);
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader showBack hideBell />
      <HapticPulseBanner />
      <ScreenScrollView
        bottomSafeArea
        contentContainerStyle={[styles.content, isCompactWidth && styles.contentCompact]}
      >
        <View style={{ gap: 6 }}>
          <Text style={[styles.kicker, { color: theme.colors.primary }]}>
            {tr('pairBand.kicker')}
          </Text>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            {tr('pairBand.title')}
          </Text>
          <Text style={[styles.sub, { color: theme.colors.textSecondary }]}>
            {tr('pairBand.subtitle')}
          </Text>
        </View>

        <LinearGradient
          colors={theme.colors.heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.heroCard, isShortHeight && styles.heroCardShort]}
        >
          <View style={styles.heroRing} />
          <View style={styles.watchBadge}>
            <Ionicons name="watch-outline" size={38} color="#FFFFFF" />
          </View>
          <Text style={styles.heroCaption}>
            BLE GATT · {isConnected ? 'Linked (Simulated)' : 'Ready to pair'}
          </Text>
        </LinearGradient>

        <Card style={styles.bandRow}>
          <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
            <Text style={[styles.bandName, { color: theme.colors.text }]}>{band.name}</Text>
            <Text style={[styles.bandMeta, { color: theme.colors.textSecondary }]}>
              {isConnected
                ? `Connected · ${band.batteryPct}% battery · Synced just now`
                : bandFoundNearby
                  ? tr('pairBand.found')
                  : tr('pairBand.ready')}
            </Text>
          </View>
          <StatusPill
            label={isConnected ? tr('status.connected') : 'Not connected'}
            variant={isConnected ? 'success' : 'warning'}
          />
        </Card>

        {!isConnected && !bandFoundNearby ? (
          <ActionButton
            label={isScanning ? tr('pairBand.scanningBtn') : tr('pairBand.scanBtn')}
            icon="bluetooth-outline"
            disabled={isScanning}
            onPress={() => void scanForBand()}
          />
        ) : null}

        {!isConnected && bandFoundNearby ? (
          <ActionButton
            label={isConnecting ? 'Connecting...' : tr('pairBand.connectBtn')}
            variant="amber"
            icon="link-outline"
            disabled={isConnecting}
            onPress={() => void connectBand()}
          />
        ) : null}

        {isConnected ? (
          <View style={{ gap: 12 }}>
            <ActionButton
              label={tr('pairBand.testVibration')}
              variant="secondary"
              icon="pulse-outline"
              onPress={() => void handleTestVibration()}
            />
            {testSent ? <ToastBanner message={tr('pairBand.testToast')} /> : null}
            <ActionButton
              label={tr('pairBand.continue')}
              icon="arrow-forward"
              onPress={() => router.push('/(onboarding)/pair-tags')}
            />
          </View>
        ) : null}

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/(onboarding)/pair-tags')}
          style={({ pressed }) => [styles.skipBtn, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Text style={[styles.skipText, { color: theme.colors.primary }]}>
            {tr('pairBand.skip')}
          </Text>
        </Pressable>
      </ScreenScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    padding: SPACING.lg,
    gap: 16,
    paddingBottom: 28,
  },
  contentCompact: {
    padding: SPACING.md,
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
  sub: {
    fontFamily: FONTS.regular,
    fontSize: 13,
  },
  heroCard: {
    minHeight: 168,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    gap: 10,
    padding: 16,
  },
  heroCardShort: {
    minHeight: 136,
  },
  heroRing: {
    position: 'absolute',
    top: -40,
    right: -30,
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 14,
    borderColor: 'rgba(254, 238, 149, 0.35)',
  },
  watchBadge: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCaption: {
    color: '#FFFFFF',
    fontFamily: FONTS.mono,
    fontSize: 11,
  },
  bandRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
  },
  bandName: {
    fontFamily: FONTS.bold,
    fontSize: 15,
  },
  bandMeta: {
    fontFamily: FONTS.regular,
    fontSize: 12,
  },
  skipBtn: {
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {
    fontFamily: FONTS.bold,
    fontSize: 13,
  },
});
