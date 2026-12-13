import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { FONTS, MIN_TOUCH_TARGET, RADII, SPACING, TYPE } from '../../src/theme/tokens';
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
      <AppHeader title="Step 2 of 4" showBack hideBell />
      <View style={[styles.stepTrack, { backgroundColor: theme.colors.surfaceMuted }]}>
        <View style={[styles.stepFill, { width: '50%', backgroundColor: theme.colors.primary }]} />
      </View>
      <HapticPulseBanner />

      <ScreenScrollView
        bottomSafeArea
        contentContainerStyle={[styles.content, isCompactWidth && styles.contentCompact]}
      >
        <View style={{ gap: 6 }}>
          <Text style={[TYPE.h1, { color: theme.colors.text }]}>
            {tr('pairBand.title')}
          </Text>
          <Text style={[TYPE.bodyM, { color: theme.colors.textSecondary }]}>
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
            <Ionicons name="watch-outline" size={34} color="#FFFFFF" />
          </View>
          <Text style={styles.heroCaption}>
            BLE GATT · {isConnected ? 'Linked (Simulated)' : 'Ready to pair'}
          </Text>
        </LinearGradient>

        <Card style={styles.bandRow}>
          <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
            <Text style={[TYPE.h4, { color: theme.colors.text }]}>{band.name}</Text>
            <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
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
          style={styles.skipBtn}
        >
          <Text style={[styles.skipText, { color: theme.colors.textSecondary }]}>
            {tr('pairBand.skip')}
          </Text>
        </Pressable>
      </ScreenScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  stepTrack: {
    height: 4,
    width: '100%',
  },
  stepFill: {
    height: '100%',
    borderRadius: 2,
  },
  content: {
    padding: SPACING.lg,
    gap: 18,
    paddingBottom: 28,
  },
  contentCompact: {
    padding: SPACING.md,
  },
  heroCard: {
    minHeight: 168,
    borderRadius: RADII.lg,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    gap: 12,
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
    borderWidth: 16,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  watchBadge: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCaption: {
    color: 'rgba(255,255,255,0.9)',
    fontFamily: FONTS.mono,
    fontSize: 11,
  },
  bandRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
  },
  skipBtn: {
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {
    fontFamily: FONTS.semibold,
    fontSize: 13,
  },
});
