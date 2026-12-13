import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ActivityLogCategory } from '@pabantay/core';
import { FONTS, SPACING } from '../../src/theme/tokens';
import { webDataSet } from '../../src/theme/responsive';
import {
  AppHeader,
  Card,
  ChipButton,
  HapticPulseBanner,
  ScreenScrollView,
  formatRelativeTime,
  useAppTheme,
  useT,
} from '../../src/components/ui';
import { usePabantayStore } from '../../src/store/usePabantayStore';

type FilterType = 'all' | ActivityLogCategory;

const FILTERS: Array<{ id: FilterType; labelKey: string }> = [
  { id: 'all', labelKey: 'log.filter.all' },
  { id: 'sessions', labelKey: 'log.filter.sessions' },
  { id: 'jobs', labelKey: 'log.filter.jobs' },
  { id: 'alerts', labelKey: 'log.filter.alerts' },
  { id: 'devices', labelKey: 'log.filter.devices' },
];

export default function ActivityLogTab() {
  const theme = useAppTheme();
  const tr = useT();
  const logs = usePabantayStore((s) => s.activityLogs);
  const [filter, setFilter] = useState<FilterType>('all');

  const filtered = filter === 'all' ? logs : logs.filter((item) => item.category === filter);

  const dotColor = (severity: 'info' | 'success' | 'warning' | 'critical') => {
    switch (severity) {
      case 'success':
        return theme.colors.success;
      case 'warning':
        return theme.colors.amber;
      case 'critical':
        return theme.colors.danger;
      default:
        return theme.colors.primary;
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader />
      <HapticPulseBanner />

      <ScreenScrollView contentContainerStyle={styles.content}>
        <View style={{ gap: 4 }}>
          <Text style={[styles.kicker, { color: theme.colors.primary }]}>ACTIVITY LOG</Text>
          <Text style={[styles.title, { color: theme.colors.text }]}>{tr('log.title')}</Text>
          <Text style={[styles.sub, { color: theme.colors.textSecondary }]}>
            {tr('log.subtitle')}
          </Text>
        </View>

        <ScrollView
          {...webDataSet({ scroll: 'horizontal' })}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingRight: 4 }}
        >
          {FILTERS.map((f) => (
            <View key={f.id} {...webDataSet({ scrollItem: 'snap' })}>
              <ChipButton
                label={tr(f.labelKey)}
                active={filter === f.id}
                onPress={() => setFilter(f.id)}
              />
            </View>
          ))}
        </ScrollView>

        {filtered.length === 0 ? (
          <Card>
            <Text style={[styles.sub, { color: theme.colors.textMuted }]}>
              No events recorded in this category yet.
            </Text>
          </Card>
        ) : (
          <View style={styles.timeline}>
            {filtered.map((item, idx) => (
              <View key={item.id} style={styles.timelineRow}>
                <View style={styles.railCol}>
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: dotColor(item.severity) },
                    ]}
                  />
                  {idx < filtered.length - 1 ? (
                    <View style={[styles.railLine, { backgroundColor: theme.colors.borderStrong }]} />
                  ) : null}
                </View>
                <View style={styles.entryBody}>
                  <Text selectable style={[styles.entryTitle, { color: theme.colors.text }]}>
                    {item.title}
                  </Text>
                  <Text selectable style={[styles.entrySub, { color: theme.colors.textSecondary }]}>
                    {item.subtitle} · {formatRelativeTime(item.createdAtMs)}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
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
  title: {
    fontFamily: FONTS.extrabold,
    fontSize: 22,
  },
  sub: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  timeline: {
    marginTop: 4,
  },
  timelineRow: {
    flexDirection: 'row',
    gap: 12,
  },
  railCol: {
    width: 14,
    alignItems: 'center',
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 5,
  },
  railLine: {
    width: 2,
    flex: 1,
    minHeight: 36,
    marginVertical: 4,
  },
  entryBody: {
    flex: 1,
    minWidth: 0,
    paddingBottom: 18,
    gap: 3,
  },
  entryTitle: {
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
  entrySub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
  },
});
