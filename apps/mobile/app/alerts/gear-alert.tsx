import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FONTS, RADII, SPACING, TYPE } from '../../src/theme/tokens';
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
import { selectTopAlert, useAstewristStore } from '../../src/store/useAstewristStore';

export default function GearAlertScreen() {
  const theme = useAppTheme();
  const tr = useT();
  const topAlert = useAstewristStore(selectTopAlert);
  const bandConnected = useAstewristStore((s) => s.band.connectionState === 'connected');
  const tags = useAstewristStore((s) => s.tags);
  const alertOutputMode = useAstewristStore((s) => s.alertOutputMode);
  const markTagWithMe = useAstewristStore((s) => s.markTagWithMe);
  const pingTag = useAstewristStore((s) => s.pingTag);
  const demoTriggerTagMotionSpike = useAstewristStore((s) => s.demoTriggerTagMotionSpike);
  const [banner, setBanner] = useState<string | null>(null);

  const alertedTag =
    (topAlert?.sourceType === 'gear' ? tags.find((t) => t.id === topAlert.sourceId) : undefined) ??
    tags.find((t) => t.alarmActive);
  const demoTag = alertedTag ?? tags[0];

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
      <AppHeader title="Setup Guard Alert" showBack />
      <HapticPulseBanner />

      <ScreenScrollView bottomSafeArea contentContainerStyle={styles.content}>
        {!alertedTag ? (
          <Card>
            <Text style={[TYPE.h4, { color: theme.colors.text }]}>
              {banner ?? tr(tags.length ? 'home.noAlerts' : 'home.noTags')}
            </Text>
          </Card>
        ) : <Card
          tone="danger"
          style={[
            styles.alertCard,
            { borderLeftWidth: 4, borderLeftColor: theme.colors.danger },
          ]}
        >
          <View style={styles.rowBetween}>
            <View
              style={[
                styles.alertIconBadge,
                { backgroundColor: `${theme.colors.danger}22` },
              ]}
            >
              <Ionicons name="shield-half-outline" size={24} color={theme.colors.danger} />
            </View>
            <StatusPill
              label={
                alertedTag?.guardMode === 'nap_away'
                  ? 'Nap / Away motion'
                  : 'Item too far'
              }
              variant="danger"
            />
          </View>

          <Text style={[TYPE.h2, { color: theme.colors.text }]}>
            {topAlert?.sourceType === 'gear'
              ? topAlert.title
              : `Your ${alertedTag.name} is getting far away!`}
          </Text>

          <Text style={[TYPE.bodyM, { color: theme.colors.textSecondary }]}>
            Last known location: {alertedTag.lastSeenLocation}
            {'\n'}Estimated distance: beyond your safe range ({alertedTag.rssiDbm} dBm).
          </Text>

          <View
            style={[
              styles.glyphPill,
              {
                backgroundColor:
                  theme.mode === 'dark' ? 'rgba(10, 18, 36, 0.5)' : 'rgba(255, 255, 255, 0.72)',
              },
            ]}
          >
            <Text style={[styles.buzzPattern, { color: theme.colors.amber }]}>
              ≈≈≈≈≈ Rapid, continuous{' '}
              {alertOutputMode === 'earbuds_tone'
                ? 'earbuds toot alarm'
                : alertOutputMode === 'phone_vibrate'
                  ? 'phone vibration'
                  : alertOutputMode === 'phone_and_earbuds'
                    ? 'phone + earbuds alarm'
                    : bandConnected ? 'wristband buzzing' : tr('home.noBand')}
            </Text>
          </View>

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
        </Card>}

        {demoTag ? (
          <ActionButton
            label={`Simulate ${demoTag.name} Anti-Theft Motion Spike`}
            variant="secondary"
            icon="flask-outline"
            onPress={() => {
              setBanner(null);
              demoTriggerTagMotionSpike(demoTag.id);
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
    paddingHorizontal: SPACING.md,
    paddingTop: 18,
    paddingBottom: 32,
    gap: 16,
  },
  alertCard: {
    gap: 14,
  },
  alertIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  glyphPill: {
    borderRadius: RADII.button,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  buzzPattern: {
    fontFamily: FONTS.mono,
    fontSize: 12,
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
