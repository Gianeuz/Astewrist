import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { ProximityState } from '@astewrist/core';
import { FONTS, RADII, SPACING, TYPE } from '../../src/theme/tokens';
import {
  ActionButton,
  AppHeader,
  Card,
  ChipButton,
  HapticPulseBanner,
  OptionCard,
  ScreenScrollView,
  SectionHeader,
  SegmentedControl,
  StatusPill,
  ToastBanner,
  formatRelativeTime,
  useAppTheme,
  useT,
  type PillVariant,
} from '../../src/components/ui';
import { GearIcon } from '../../src/components/GearIcons';
import { useAstewristStore } from '../../src/store/useAstewristStore';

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

  const tag = useAstewristStore((s) => s.tags.find((item) => item.id === id) ?? s.tags[0]);
  const updateTagGuardMode = useAstewristStore((s) => s.updateTagGuardMode);
  const toggleTagGuarded = useAstewristStore((s) => s.toggleTagGuarded);
  const updateTagSensitivity = useAstewristStore((s) => s.updateTagSensitivity);
  const markTagWithMe = useAstewristStore((s) => s.markTagWithMe);
  const pingTag = useAstewristStore((s) => s.pingTag);
  const demoSetTagProximity = useAstewristStore((s) => s.demoSetTagProximity);
  const demoTriggerTagMotionSpike = useAstewristStore((s) => s.demoTriggerTagMotionSpike);
  const lastToast = useAstewristStore((s) => s.lastToastMessage);

  if (!tag) return null;

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader title={tag.name} showBack />
      <HapticPulseBanner />

      <ScreenScrollView bottomSafeArea contentContainerStyle={styles.content}>
        <Card style={{ gap: 14 }}>
          <View style={styles.headerRow}>
            <View style={[styles.iconBox, { backgroundColor: theme.colors.primarySoft }]}>
              <GearIcon icon={tag.icon} size={24} color={theme.colors.primary} />
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
              <Text style={[TYPE.h2, { color: theme.colors.text }]}>{tag.name}</Text>
              <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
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
              <Text style={[TYPE.caption, { color: theme.colors.textMuted }]}>SIGNAL (EMA)</Text>
              <Text style={[styles.metricVal, { color: theme.colors.text }]}>
                {tag.smoothedRssiDbm} dBm
              </Text>
            </View>
            <View style={[styles.metricTile, { backgroundColor: theme.colors.surfaceMuted }]}>
              <Text style={[TYPE.caption, { color: theme.colors.textMuted }]}>TAG BATTERY</Text>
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

        {/* Active Guarding Switch */}
        <Card style={styles.headerRow}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[TYPE.h4, { color: theme.colors.text }]}>Active guarding</Text>
            <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
              Buzz Astewrist Band if this gear drifts or moves unexpectedly.
            </Text>
          </View>
          <Switch
            value={tag.isGuarded}
            onValueChange={() => toggleTagGuarded(tag.id)}
            trackColor={{ false: theme.colors.borderStrong, true: theme.colors.primary }}
            thumbColor="#FFFFFF"
          />
        </Card>

        {/* Guard Mode Radio OptionCards */}
        <View style={{ gap: 10 }}>
          <SectionHeader title="Guard mode" />
          <OptionCard
            title={tr('status.leave_behind')}
            subtitle="Alerts after a 10s grace window if you walk away from a lab or cafe desk."
            icon="walk-outline"
            selected={tag.guardMode === 'leave_behind'}
            onPress={() => updateTagGuardMode(tag.id, 'leave_behind')}
          />
          <OptionCard
            title={tr('status.nap_away')}
            subtitle="High-sensitivity anti-theft buzz with 0s grace on sudden motion or RSSI drop."
            icon="shield-outline"
            selected={tag.guardMode === 'nap_away'}
            onPress={() => updateTagGuardMode(tag.id, 'nap_away')}
          />
        </View>

        {/* Distance Sensitivity SegmentedControl */}
        <Card style={{ gap: 10 }}>
          <Text style={[TYPE.h4, { color: theme.colors.text }]}>Distance sensitivity</Text>
          <SegmentedControl
            value={String(tag.sensitivityOffsetDbm)}
            onChange={(val) => updateTagSensitivity(tag.id, Number(val))}
            options={[
              { value: '-5', label: 'Relaxed' },
              { value: '0', label: 'Balanced' },
              { value: '5', label: 'Strict' },
            ]}
          />
        </Card>

        {/* Live BLE Simulator Controls */}
        <Card tone="warm" style={{ gap: 12 }}>
          <Text style={[TYPE.caption, { color: theme.colors.amber }]}>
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
    paddingHorizontal: SPACING.md,
    paddingTop: 18,
    paddingBottom: 32,
    gap: 18,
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
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  metricTile: {
    flex: 1,
    borderRadius: RADII.button,
    padding: 12,
    gap: 4,
  },
  metricVal: {
    fontFamily: FONTS.bold,
    fontVariant: ['tabular-nums'],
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
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
