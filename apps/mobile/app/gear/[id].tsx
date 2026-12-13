import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { ProximityState } from '@pabantay/core';
import { FONTS, SPACING } from '../../src/theme/tokens';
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
  type PillVariant,
} from '../../src/components/ui';
import { GearIcon } from '../../src/components/GearIcons';
import { usePabantayStore } from '../../src/store/usePabantayStore';

function proximityVariant(state: ProximityState): PillVariant {
  switch (state) {
    case 'near':
      return 'success';
    case 'drifting':
      return 'warning';
    default:
      return 'danger';
  }
}

export default function GearDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();

  const tag = usePabantayStore((s) => s.tags.find((item) => item.id === id) ?? s.tags[0]);
  const updateTagGuardMode = usePabantayStore((s) => s.updateTagGuardMode);
  const toggleTagGuarded = usePabantayStore((s) => s.toggleTagGuarded);
  const updateTagSensitivity = usePabantayStore((s) => s.updateTagSensitivity);
  const markTagWithMe = usePabantayStore((s) => s.markTagWithMe);
  const pingTag = usePabantayStore((s) => s.pingTag);
  const demoSetTagProximity = usePabantayStore((s) => s.demoSetTagProximity);
  const demoTriggerTagMotionSpike = usePabantayStore((s) => s.demoTriggerTagMotionSpike);
  const lastToast = usePabantayStore((s) => s.lastToastMessage);

  if (!tag) return null;

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader showBack />
      <HapticPulseBanner />

      <ScreenScrollView bottomSafeArea contentContainerStyle={styles.content}>
        <Card style={{ gap: 14 }}>
          <View style={styles.headerRow}>
            <View style={[styles.iconBox, { backgroundColor: theme.colors.primarySoft }]}>
              <GearIcon icon={tag.icon} size={24} color={theme.colors.primary} />
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
              <Text style={[styles.title, { color: theme.colors.text }]}>{tag.name}</Text>
              <Text style={[styles.sub, { color: theme.colors.textSecondary }]}>
                {tag.lastSeenLocation} · {formatRelativeTime(tag.lastSeenAtMs)}
              </Text>
            </View>
            <StatusPill
              label={tr(`status.${tag.proximityState}`)}
              variant={proximityVariant(tag.proximityState)}
            />
          </View>

          <View style={styles.metricsRow}>
            <View style={[styles.metricTile, { backgroundColor: theme.colors.surfaceMuted }]}>
              <Text style={[styles.metricLabel, { color: theme.colors.textMuted }]}>SIGNAL (EMA)</Text>
              <Text style={[styles.metricVal, { color: theme.colors.text }]}>
                {tag.smoothedRssiDbm} dBm
              </Text>
            </View>
            <View style={[styles.metricTile, { backgroundColor: theme.colors.surfaceMuted }]}>
              <Text style={[styles.metricLabel, { color: theme.colors.textMuted }]}>TAG BATTERY</Text>
              <Text style={[styles.metricVal, { color: theme.colors.text }]}>
                {tag.batteryPct}%
              </Text>
            </View>
          </View>

          <View style={styles.rowWrap}>
            <ActionButton
              label={tr('action.findIt')}
              icon="radio-outline"
              variant="amber"
              compact
              style={styles.flexBtn}
              onPress={() => void pingTag(tag.id)}
            />
            <ActionButton
              label={tr('action.iHaveIt')}
              icon="checkmark-circle-outline"
              variant="primary"
              compact
              style={styles.flexBtn}
              onPress={() => markTagWithMe(tag.id)}
            />
          </View>
        </Card>

        {lastToast ? <ToastBanner message={lastToast} /> : null}

        {/* Guard Controls */}
        <Card style={{ gap: 14 }}>
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Active guarding
              </Text>
              <Text style={[styles.sub, { color: theme.colors.textSecondary }]}>
                Buzz Pabantay Band if this gear drifts or moves unexpectedly.
              </Text>
            </View>
            <Switch
              value={tag.isGuarded}
              onValueChange={() => toggleTagGuarded(tag.id)}
              trackColor={{ false: theme.colors.borderStrong, true: theme.colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={{ gap: 8 }}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Guard Mode</Text>
            <View style={styles.chipWrap}>
              <ChipButton
                label={tr('status.leave_behind')}
                icon="walk-outline"
                active={tag.guardMode === 'leave_behind'}
                onPress={() => updateTagGuardMode(tag.id, 'leave_behind')}
              />
              <ChipButton
                label={tr('status.nap_away')}
                icon="shield-outline"
                active={tag.guardMode === 'nap_away'}
                onPress={() => updateTagGuardMode(tag.id, 'nap_away')}
              />
            </View>
            <Text style={[styles.sub, { color: theme.colors.textMuted }]}>
              {tag.guardMode === 'nap_away'
                ? 'Nap / Away Mode: High-sensitivity anti-theft buzz with 0s grace on sudden motion or RSSI drop.'
                : 'Leave-Behind Mode: Alerts after a 10s grace window if you walk away from a lab or cafe desk.'}
            </Text>
          </View>

          <View style={{ gap: 8 }}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Distance sensitivity
            </Text>
            <View style={styles.chipWrap}>
              {[
                { label: 'Relaxed (-5 dBm)', val: -5 },
                { label: 'Balanced (0 dBm)', val: 0 },
                { label: 'Strict (+5 dBm)', val: 5 },
              ].map((opt) => (
                <ChipButton
                  key={opt.val}
                  label={opt.label}
                  active={tag.sensitivityOffsetDbm === opt.val}
                  onPress={() => updateTagSensitivity(tag.id, opt.val)}
                />
              ))}
            </View>
          </View>
        </Card>

        {/* Live BLE Simulator Controls for this Tag */}
        <Card tone="warm" style={{ gap: 10 }}>
          <Text style={[styles.kicker, { color: theme.colors.amber }]}>
            LIVE BLE SIMULATOR FOR THIS TAG
          </Text>
          <View style={styles.chipWrap}>
            <ChipButton
              label="Near"
              active={tag.proximityState === 'near'}
              onPress={() => demoSetTagProximity(tag.id, 'near')}
            />
            <ChipButton
              label="Drifting"
              active={tag.proximityState === 'drifting'}
              onPress={() => demoSetTagProximity(tag.id, 'drifting')}
            />
            <ChipButton
              label="Too far"
              active={tag.proximityState === 'too_far'}
              onPress={() => {
                demoSetTagProximity(tag.id, 'too_far');
                router.push('/alerts/gear-alert');
              }}
            />
            <ChipButton
              label="Disconnected"
              active={tag.proximityState === 'disconnected'}
              onPress={() => {
                demoSetTagProximity(tag.id, 'disconnected');
                router.push('/alerts/gear-alert');
              }}
            />
          </View>
          <ActionButton
            label="Inject Anti-Theft Motion Spike (Nap / Away)"
            variant="danger"
            compact
            icon="alert-circle-outline"
            onPress={() => {
              demoTriggerTagMotionSpike(tag.id);
              router.push('/alerts/gear-alert');
            }}
          />
        </Card>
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
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: FONTS.extrabold,
    fontSize: 19,
  },
  sub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  metricTile: {
    flex: 1,
    borderRadius: 14,
    padding: 12,
    gap: 4,
  },
  metricLabel: {
    fontFamily: FONTS.bold,
    fontSize: 10,
    letterSpacing: 0.7,
  },
  metricVal: {
    fontFamily: FONTS.mono,
    fontSize: 15,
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
  sectionTitle: {
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  kicker: {
    fontFamily: FONTS.extrabold,
    fontSize: 11,
    letterSpacing: 0.8,
  },
});
