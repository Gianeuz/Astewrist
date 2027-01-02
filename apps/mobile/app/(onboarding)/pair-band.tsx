import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { testWebVibration } from '../../src/services/webVibration';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import type { AlertOutputMode } from '@astewrist/core';
import { AppIcon, type AppIconName } from '../../src/components/icons';
import { FONTS, MIN_TOUCH_TARGET, RADII, SPACING, TYPE } from '../../src/theme/tokens';
import { nativePressStyle, useResponsiveLayout } from '../../src/theme/responsive';
import {
  ActionButton,
  AppHeader,
  Card,
  HapticPulseBanner,
  OptionCard,
  ScreenScrollView,
  StatusPill,
  ToastBanner,
  useAppTheme,
  useDeviceFeedback,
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
  const feedback = useDeviceFeedback();

  const isWristbandMode = alertOutputMode === 'wristband';
  const isConnected = band.connectionState === 'connected';
  const isScanning = band.connectionState === 'scanning';
  const isConnecting = band.connectionState === 'connecting';

  const heroIcon: AppIconName =
    alertOutputMode === 'phone_vibrate'
      ? 'phone-portrait-outline'
      : alertOutputMode === 'earbuds_tone' || alertOutputMode === 'phone_and_earbuds'
        ? 'headset-outline'
        : 'watch-outline';

  const heroCaption =
    alertOutputMode === 'phone_vibrate'
      ? 'PHONE VIBRATION · No wristband needed'
      : alertOutputMode === 'earbuds_tone'
        ? 'EARBUDS CHIME · Mimics buzz rhythm'
        : alertOutputMode === 'phone_and_earbuds'
          ? 'PHONE + EARBUDS · Vibrate & Chime'
          : `BLE GATT · ${isConnected ? 'Linked (Simulated)' : 'Ready to pair'}`;

  const handleSelectNoBandMode = (mode: AlertOutputMode) => {
    setAlertOutputMode(mode);
    feedback.show(null);
  };

  const handleTestOutput = async () => {
    if (Platform.OS === 'web' && alertOutputMode === 'phone_vibrate') {
      const status = testWebVibration();
      feedback.show(tr(`vibration.${status}`), status !== 'requested');
      return;
    }
    const msg =
      alertOutputMode === 'earbuds_tone'
        ? 'Playing the two-note wellness reminder.'
        : alertOutputMode === 'phone_vibrate'
          ? tr('vibration.requested')
          : alertOutputMode === 'phone_and_earbuds'
            ? 'Phone vibration and earbuds tone requested.'
            : tr('pairBand.testToast');
    await feedback.run(previewPattern('WELLNESS_NUDGE', 2, msg));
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
            {tr('settings.alertOutput')}
          </Text>
          <Text style={[TYPE.bodyM, { color: theme.colors.textSecondary }]}>
            {tr('settings.alertOutputSub')}
          </Text>
        </View>

        <LinearGradient
          colors={theme.colors.heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.heroCard, isShortHeight && styles.heroCardShort]}
        >
          <Svg
            width={132}
            height={88}
            viewBox="0 0 132 88"
            style={styles.heroArtwork}
            pointerEvents="none"
          >
            <Circle cx="102" cy="44" r="56" fill="#FFFFFF" opacity={0.07} />
            <Circle
              cx="102"
              cy="44"
              r="42"
              stroke="#B8CAFF"
              strokeWidth={1.25}
              strokeDasharray="3 6"
              fill="none"
              opacity={0.75}
            />
            <Path
              d="M78 24 A28 28 0 0 0 78 64"
              stroke="#8FFFE6"
              strokeWidth={2}
              strokeLinecap="round"
              fill="none"
              opacity={0.55}
            />
            <Path
              d="M88 31 A18 18 0 0 0 88 57"
              stroke="#FFFFFF"
              strokeWidth={2}
              strokeLinecap="round"
              fill="none"
              opacity={0.42}
            />
            <Circle cx="102" cy="44" r="7" fill="#FFFFFF" opacity={0.18} />
            <Circle cx="102" cy="44" r="3.2" fill="#8FFFE6" opacity={0.85} />
            <Path
              d="M52 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2ZM116 14l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5Z"
              fill="#FFE889"
              opacity={0.9}
            />
          </Svg>
          <View style={styles.watchBadge}>
            <AppIcon name={heroIcon} size={26} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
            <Text style={styles.heroTitle} numberOfLines={1}>
              {tr(`output.${alertOutputMode}`)}
            </Text>
            <Text style={styles.heroCaption} numberOfLines={2}>
              {heroCaption}
            </Text>
          </View>
        </LinearGradient>

        {/* Choose alert output channel first — Phone & Earbuds work immediately with no band */}
        <View style={{ gap: 10 }}>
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
          <OptionCard
            title={tr('output.wristband')}
            subtitle={tr('output.wristbandSub')}
            icon="watch-outline"
            selected={alertOutputMode === 'wristband'}
            onPress={() => handleSelectNoBandMode('wristband')}
          />
        </View>

        {isWristbandMode ? (
          <View style={{ gap: 12 }}>
            <Card animateIn style={styles.bandRow}>
              <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                <Text style={[TYPE.h4, { color: theme.colors.text }]}>
                  {tr('home.simulatedBand')}
                </Text>
                <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
                  {isConnected && band.lastSyncedAtMs > 0
                    ? `Connected · ${band.batteryPct == null ? 'Battery unavailable' : `${band.batteryPct}% battery`} · Synced just now`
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
                onPress={() => feedback.run(scanForBand(), undefined, tr('pairBand.failed'))}
              />
            ) : null}

            {!isConnected && bandFoundNearby ? (
              <ActionButton
                label={isConnecting ? 'Connecting...' : tr('pairBand.connectBtn')}
                variant="amber"
                icon="link-outline"
                disabled={isConnecting}
                onPress={() => feedback.run(connectBand(), undefined, tr('pairBand.failed'))}
              />
            ) : null}
          </View>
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
            <ToastBanner {...feedback.notice} />
            <ActionButton
              label={tr('pairBand.continue')}
              icon="arrow-forward"
              onPress={() => router.push('/(onboarding)/buzz-patterns')}
            />
          </View>
        ) : <ToastBanner {...feedback.notice} />}

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/(onboarding)/buzz-patterns')}
          style={({ pressed }) => [styles.skipBtn, nativePressStyle(pressed)]}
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
    gap: 16,
    paddingBottom: 28,
  },
  contentCompact: {
    padding: SPACING.md,
  },
  heroCard: {
    minHeight: 84,
    borderRadius: RADII.lg,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  heroCardShort: {
    minHeight: 74,
  },
  heroArtwork: {
    position: 'absolute',
    right: 0,
    top: 0,
  },
  watchBadge: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 15,
  },
  heroCaption: {
    color: 'rgba(255,255,255,0.88)',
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
