import { useTabReady } from '../../src/components/TabLoading';
import { LoadingSkeleton } from '../../src/components/LoadingSkeleton';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ActivityLogCategory } from '@astewrist/core';
import { FONTS, SPACING, TYPE } from '../../src/theme/tokens';
import {
  AppHeader,
  Card,
  ChipButton,
  HairlineDivider,
  HapticPulseBanner,
  ScreenScrollView,
  formatRelativeTime,
  useAppTheme,
  useT,
} from '../../src/components/ui';
import { useAstewristStore } from '../../src/store/useAstewristStore';

type FilterType = 'all' | ActivityLogCategory;

const FILTERS: Array<{ id: FilterType; labelKey: string }> = [
  { id: 'all', labelKey: 'log.filter.all' },
  { id: 'sessions', labelKey: 'log.filter.sessions' },
  { id: 'jobs', labelKey: 'log.filter.jobs' },
  { id: 'alerts', labelKey: 'log.filter.alerts' },
  { id: 'devices', labelKey: 'log.filter.devices' },
];

export default function ActivityLogTab() {
  useTabReady();
  const loading = useAstewristStore((s) => s.loadingSnapshot);
  const theme = useAppTheme();
  const tr = useT();
  const logs = useAstewristStore((s) => s.activityLogs);
  const [filter, setFilter] = useState<FilterType>('all');

  const filtered = filter === 'all' ? logs : logs.filter((item) => item.category === filter);

  const severityMeta = (
    severity: 'info' | 'success' | 'warning' | 'critical',
  ): { bg: string; fg: string; icon: keyof typeof Ionicons.glyphMap } => {
    switch (severity) {
      case 'success':
        return {
          bg: theme.colors.successBg,
          fg: theme.colors.success,
          icon: 'checkmark-circle-outline',
        };
      case 'warning':
        return {
          bg: theme.colors.warmSurface,
          fg: theme.colors.amber,
          icon: 'alert-circle-outline',
        };
      case 'critical':
        return {
          bg: theme.colors.dangerBg,
          fg: theme.colors.danger,
          icon: 'warning-outline',
        };
      default:
        return {
          bg: theme.colors.primarySoft,
          fg: theme.colors.primary,
          icon: 'pulse-outline',
        };
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader title={tr('tabs.logShort')} />
      <HapticPulseBanner />

      <ScreenScrollView tabScreen contentContainerStyle={styles.content}>
        <View style={{ gap: 4 }}>
          <Text style={[TYPE.h1, { color: theme.colors.text }]}>{tr('log.title')}</Text>
          <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
            {tr('log.subtitle')}
          </Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
          contentContainerStyle={{ flexGrow: 1, gap: 6 }}
        >
          {FILTERS.map((f) => (
            <ChipButton
              key={f.id}
              style={{
                flexGrow: 1,
                flexShrink: 0,
                minWidth: 44,
                paddingHorizontal: 5,
                justifyContent: 'center',
              }}
              label={tr(f.labelKey)}
              active={filter === f.id}
              onPress={() => setFilter(f.id)}
            />
          ))}
        </ScrollView>

        {loading && !filtered.length ? (
          <LoadingSkeleton shape="rows" count={4} />
        ) : filtered.length === 0 ? (
          <View style={styles.emptyWrap}>
            <View style={[styles.emptyIconTile, { backgroundColor: theme.colors.primarySoft }]}>
              <Ionicons name="albums-outline" size={30} color={theme.colors.primary} />
            </View>
            <Text style={[TYPE.h3, { color: theme.colors.text, textAlign: 'center' }]}>
              No activity yet
            </Text>
            <Text
              style={[
                TYPE.bodyS,
                { color: theme.colors.textSecondary, textAlign: 'center', maxWidth: 240 },
              ]}
            >
              {filter === 'all'
                ? 'Start a session or try Demo Mode in Settings to see events here.'
                : 'No events in this category. Choose All to see your full history.'}
            </Text>
          </View>
        ) : (
          <Card style={styles.listCard}>
            {filtered.map((item, idx) => {
              const meta = severityMeta(item.severity);
              return (
                <React.Fragment key={item.id}>
                  {idx > 0 ? <HairlineDivider inset={46} /> : null}
                  <View style={styles.entryRow}>
                    <View style={[styles.entryIconTile, { backgroundColor: meta.bg }]}>
                      <Ionicons name={meta.icon} size={17} color={meta.fg} />
                    </View>
                    <View style={styles.entryBody}>
                      <View style={styles.entryTopRow}>
                        <Text selectable style={[styles.entryTitle, { color: theme.colors.text }]}>
                          {item.title}
                        </Text>
                        <Text style={[styles.entryTime, { color: theme.colors.textMuted }]}>
                          {formatRelativeTime(item.createdAtMs)}
                        </Text>
                      </View>
                      <Text
                        selectable
                        style={[styles.entrySub, { color: theme.colors.textSecondary }]}
                      >
                        {item.subtitle}
                      </Text>
                    </View>
                  </View>
                </React.Fragment>
              );
            })}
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
    paddingVertical: 30,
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
  listCard: {
    paddingVertical: 4,
    paddingHorizontal: 14,
  },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 13,
  },
  entryIconTile: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 1,
  },
  entryBody: {
    flex: 1,
    gap: 3,
    minWidth: 0,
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
