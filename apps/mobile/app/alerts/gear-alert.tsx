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
import { selectTopAlert, usePabantayStore } from '../../src/store/usePabantayStore';

export default function GearAlertScreen() {
  const theme = useAppTheme();
  const tr = useT();
  const topAlert = usePabantayStore(selectTopAlert);
  const tags = usePabantayStore((s) => s.tags);
  const markTagWithMe = usePabantayStore((s) => s.markTagWithMe);
  const pingTag = usePabantayStore((s) => s.pingTag);
  const demoTriggerTagMotionSpike = usePabantayStore((s) => s.demoTriggerTagMotionSpike);
  const [banner, setBanner] = useState<string | null>(null);

  const alertedTag =
    tags.find((t) => t.id === topAlert?.sourceId) ??
    tags.find((t) => t.alarmActive || t.proximityState !== 'near') ??
    tags[0];

  const handleIHaveIt = () => {
    if (alertedTag) {
      markTagWithMe(alertedTag.id);
      setBanner(`Alert dismissed. ${alertedTag.name} marked as with you.`);
    }
  };

  const handleFindIt = async () => {
    if (alertedTag) {
      await pingTag(alertedTag.id);
      setBanner(`Pinging ${alertedTag.name} tag — listen for beep / check RSSI (${alertedTag.rssiDbm} dBm).`);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader showBack />
      <HapticPulseBanner />

      <ScreenScrollView bottomSafeArea contentContainerStyle={styles.content}>
        <Text style={[styles.kicker, { color: theme.colors.primary }]}>
          SETUP GUARD ALERT · LIVE SAMPLE
        </Text>

        <Card
          tone="danger"
          style={[
            styles.alertCard,
            { borderLeftWidth: 5, borderLeftColor: theme.colors.danger },
          ]}
        >
          <View style={styles.rowBetween}>
            <Ionicons name="shield-half-outline" size={30} color={theme.colors.danger} />
            <StatusPill
              label={
                alertedTag?.guardMode === 'nap_away'
                  ? 'Warning: Nap / Away motion'
                  : 'Warning: item too far'
              }
              variant="danger"
            />
          </View>

          <Text style={[styles.title, { color: theme.colors.text }]}>
            {topAlert?.sourceType === 'gear'
              ? topAlert.title
              : `Your ${alertedTag?.name ?? 'Laptop'} is getting far away!`}
          </Text>

          <Text style={[styles.sub, { color: theme.colors.textSecondary }]}>
            Last known location: {alertedTag?.lastSeenLocation ?? 'CS Lab Room 304 · Desk 12'}
            {'\n'}Estimated distance: beyond your selected safe range ({alertedTag?.rssiDbm ?? -88} dBm).
          </Text>

          <Text style={[styles.buzzPattern, { color: theme.colors.amber }]}>
            ≈≈≈≈≈ Rapid, continuous buzzing
          </Text>

          <View style={styles.rowWrap}>
            <ActionButton
              label={tr('action.iHaveIt')}
              variant="primary"
              compact
              style={styles.flexBtn}
              onPress={handleIHaveIt}
            />
            <ActionButton
              label={tr('action.findIt')}
              variant="amber"
              compact
              style={styles.flexBtn}
              onPress={() => void handleFindIt()}
            />
          </View>

          {banner ? <ToastBanner message={banner} /> : null}
        </Card>

        {alertedTag ? (
          <ActionButton
            label={`Simulate ${alertedTag.name} Anti-Theft Motion Spike`}
            variant="secondary"
            icon="flask-outline"
            onPress={() => {
              setBanner(null);
              demoTriggerTagMotionSpike(alertedTag.id);
            }}
          />
        ) : null}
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
  alertCard: {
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
    fontSize: 20,
    lineHeight: 26,
  },
  sub: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  buzzPattern: {
    fontFamily: FONTS.bold,
    fontSize: 13,
  },
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  flexBtn: {
    flexGrow: 1,
    flexBasis: '46%',
    minWidth: 136,
  },
});
