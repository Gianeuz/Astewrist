import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ActivityLogCategory } from '@pabantay/core';
import { FONTS, RADII, SPACING, TYPE } from '../../src/theme/tokens';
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
          <Text style={[TYPE.h1, { color: theme.colors.text }]}>{tr('log.title')}</Text>
          <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
            {tr('log.subtitle')}
          </Text>
        </View>

        {/* Figma Events-style Category Tags */}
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
                uppercase
                active={filter === f.id}
                onPress={() => setFilter(f.id)}
              />
            </View>
          ))}
        </ScrollView>

        {filtered.length === 0 ? (
          /* Figma Empty State pattern */
          <View style={styles.emptyWrap}>
            <View style={[styles.emptyIconTile, { backgroundColor: theme.colors.primarySoft }]}>
              <Ionicons name="albums-outline" size={30} color={theme.colors.primary} />
            </View>
            <Text style={[TYPE.h3, { color: theme.colors.text, textAlign: 'center' }]}>
              Nothing here. For now.
            </Text>
            <Text
              style={[
                TYPE.bodyS,
                { color: theme.colors.textSecondary, textAlign: 'center', maxWidth: 240 },
              ]}
            >
              No events recorded in this category yet. Start a session or test a demo trigger.
            </Text>
          </View>
        ) : (
          <Card style={styles.timelineCard}>
            {filtered.map((item, idx) => (
              <View key={item.id} style={styles.timelineRow}>
                <View style={styles.railCol}>
                  <View
                    style={[
                      styles.dotRing,
                      { backgroundColor: `${dotColor(item.severity)}24` },
                    ]}
                  >
                    <View
                      style={[
                        styles.dot,
                        { backgroundColor: dotColor(item.severity) },
                      ]}
                    />
                  </View>
                  {idx < filtered.length - 1 ? (
                    <View style={[styles.railLine, { backgroundColor: theme.colors.border }]} />
                  ) : null}
                </View>
                <View
                  style={[
                    styles.entryBody,
                    idx < filtered.length - 1 && styles.entryBodySpacing,
                  ]}
                >
                  <View style={styles.entryTopRow}>
                    <Text selectable style={[styles.entryTitle, { color: theme.colors.text }]}>
                      {item.title}
                    </Text>
                    <Text style={[styles.entryTime, { color: theme.colors.textMuted }]}>
                      {formatRelativeTime(item.createdAtMs)}
                    </Text>
                  </View>
                  <Text selectable style={[styles.entrySub, { color: theme.colors.textSecondary }]}>
                    {item.subtitle}
                  </Text>
                </View>
              </View>
            ))}
          </Card>
        )}
      </ScreenScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    paddingHorizontal: SPACING.md,
    paddingTop: 18,
    paddingBottom: 28,
    gap: 18,
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 56,
    gap: 10,
  },
  emptyIconTile: {
    width: 72,
    height: 72,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  timelineCard: {
    paddingVertical: 16,
    paddingHorizontal: 14,
  },
  timelineRow: {
    flexDirection: 'row',
    gap: 12,
  },
  railCol: {
    width: 18,
    alignItems: 'center',
  },
  dotRing: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  railLine: {
    width: 1.5,
    flex: 1,
    minHeight: 28,
    marginVertical: 4,
  },
  entryBody: {
    flex: 1,
    gap: 3,
    minWidth: 0,
  },
  entryBodySpacing: {
    paddingBottom: 18,
  },
  entryTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  entryTitle: {
    fontFamily: FONTS.semibold,
    fontSize: 13.5,
    flex: 1,
  },
  entryTime: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    flexShrink: 0,
  },
  entrySub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
  },
});
