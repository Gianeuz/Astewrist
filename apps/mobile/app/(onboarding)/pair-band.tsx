import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { testWebVibration } from '../../src/services/webVibration';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import type { AlertOutputMode } from '@astewrist/core';
import { FONTS, MIN_TOUCH_TARGET, RADII, SPACING, TYPE } from '../../src/theme/tokens';
import { useResponsiveLayout } from '../../src/theme/responsive';
import {
  ActionButton,
  AppHeader,
  Card,
  HapticPulseBanner,
  OptionCard,
  ScreenScrollView,
  SectionHeader,
  StatusPill,
  ToastBanner,
  useAppTheme,
  useT,
} from '../../src/components/ui';
import { useAstewristStore } from '../../src/store/useAstewristStore';

export default function PairBandScreen() {
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const { isCompactWidth, isShortHeight } = useResponsiveLayout();
  const band = useAstewristStore((s) => s.band);
  const bandFoundNearby = useAstewristStore((s) => s.bandFoundNearby);
  const alertOutputMode = useAstewristStore((s) => s.alertOutputMode);
  const setAlertOutputMode = useAstewristStore((s) => s.setAlertOutputMode);
  const scanForBand = useAstewristStore((s) => s.scanForBand);
  const connectBand = useAstewristStore((s) => s.connectBand);
  const previewPattern = useAstewristStore((s) => s.previewPattern);
  const [testToast, setTestToast] = useState<string | null>(null);

  const isWristbandMode = alertOutputMode === 'wristband';
  const isConnected = band.connectionState === 'connected';
  const isScanning = band.connectionState === 'scanning';
  const isConnecting = band.connectionState === 'connecting';

  const heroIcon: keyof typeof Ionicons.glyphMap =
    alertOutputMode === 'phone_vibrate'
      ? 'phone-portrait-outline'
      : alertOutputMode === 'earbuds_tone' || alertOutputMode === 'phone_and_earbuds'
        ? 'headset-outline'
        : 'watch-outline';

  const heroCaption =
    alertOutputMode === 'phone_vibrate'
      ? 'PHONE VIBRATION · No wristband needed'
      : alertOutputMode === 'earbuds_tone'
        ? 'EARBUDS TOOT · Mimics buzz rhythm'
        : alertOutputMode === 'phone_and_earbuds'
          ? 'PHONE + EARBUDS · Vibrate & Toot'
          : `BLE GATT · ${isConnected ? 'Linked (Simulated)' : 'Ready to pair'}`;

  const handleSelectNoBandMode = (mode: AlertOutputMode) => {
    setAlertOutputMode(mode);
    setTestToast(null);
  };

  const handleTestOutput = async () => {
    if (Platform.OS === 'web' && alertOutputMode === 'phone_vibrate') {
      setTestToast(tr(`vibration.${testWebVibration()}`));
      return;
    }
    const msg =
      alertOutputMode === 'earbuds_tone'
        ? 'Earbuds toot sent — soft double toot mimicking the wellness pulse.'
        : alertOutputMode === 'phone_vibrate'
          ? tr('vibration.requested')
          : alertOutputMode === 'phone_and_earbuds'
            ? 'Phone vibration and earbuds tone requested.'
            : tr('pairBand.testToast');
    setTestToast(await previewPattern('WELLNESS_NUDGE', 2, msg));
  };

  const testBtnLabel =
    alertOutputMode === 'earbuds_tone'
      ? tr('output.testEarbuds')
      : alertOutputMode === 'phone_vibrate'
        ? tr('output.testPhone')
        : alertOutputMode === 'phone_and_earbuds'
          ? tr('output.testBoth')
          : tr('pairBand.testVibration');

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader title="Step 2 of 3" showBack hideBell />
      <View style={[styles.stepTrack, { backgroundColor: theme.colors.surfaceMuted }]}>
        <View style={[styles.stepFill, { width: '67%', backgroundColor: theme.colors.primary }]} />
      </View>
      <HapticPulseBanner />

      <ScreenScrollView
        bottomSafeArea
        contentContainerStyle={[styles.content, isCompactWidth && styles.contentCompact]}
      >
        <View style={{ gap: 6 }}>
          <Text style={[TYPE.h1, { color: theme.colors.text }]}>
            {isWristbandMode ? tr('pairBand.title') : tr('output.noBandTitle')}
          </Text>
          <Text style={[TYPE.bodyM, { color: theme.colors.textSecondary }]}>
            {isWristbandMode ? tr('pairBand.subtitle') : tr('output.noBandSub')}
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
            <Ionicons name={heroIcon} size={34} color="#FFFFFF" />
          </View>
          <Text style={styles.heroCaption}>{heroCaption}</Text>
        </LinearGradient>

        {isWristbandMode ? (
          <>
            <Card style={styles.bandRow}>
              <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                <Text style={[TYPE.h4, { color: theme.colors.text }]}>{tr('home.simulatedBand')}</Text>
                <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
                  {isConnected && band.lastSyncedAtMs > 0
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
          </>
        ) : null}

        {(isConnected && isWristbandMode) || !isWristbandMode ? (
          <View style={{ gap: 12 }}>
            <ActionButton
              label={testBtnLabel}
              variant="secondary"
              icon={
                alertOutputMode === 'earbuds_tone' || alertOutputMode === 'phone_and_earbuds'
                  ? 'headset-outline'
                  : 'pulse-outline'
              }
              onPress={() => void handleTestOutput()}
            />
            {testToast ? <ToastBanner message={testToast} /> : null}
            <ActionButton
              label={tr('pairBand.continue')}
              icon="arrow-forward"
              onPress={() => router.push('/(onboarding)/buzz-patterns')}
            />
          </View>
        ) : null}

        {/* No Wristband? Switch right here during onboarding */}
        <View style={{ gap: 10, marginTop: 4 }}>
          <SectionHeader title={tr('output.noBandTitle')} />
          <OptionCard
            title={tr('output.wristband')}
            subtitle={tr('output.wristbandSub')}
            icon="watch-outline"
            selected={alertOutputMode === 'wristband'}
            onPress={() => handleSelectNoBandMode('wristband')}
          />
          <OptionCard
            title={tr('output.phone_vibrate')}
            subtitle={tr('output.phone_vibrateSub')}
            icon="phone-portrait-outline"
            selected={alertOutputMode === 'phone_vibrate'}
            onPress={() => handleSelectNoBandMode('phone_vibrate')}
          />
          <OptionCard
            title={tr('output.earbuds_tone')}
            subtitle={tr('output.earbuds_toneSub')}
            icon="headset-outline"
            selected={alertOutputMode === 'earbuds_tone'}
            onPress={() => handleSelectNoBandMode('earbuds_tone')}
          />
          <OptionCard
            title={tr('output.phone_and_earbuds')}
            subtitle={tr('output.phone_and_earbudsSub')}
            icon="volume-medium-outline"
            selected={alertOutputMode === 'phone_and_earbuds'}
            onPress={() => handleSelectNoBandMode('phone_and_earbuds')}
          />
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/(onboarding)/buzz-patterns')}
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
