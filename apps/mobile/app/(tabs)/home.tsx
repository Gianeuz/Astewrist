import { InstallPrompt } from '../../src/components/InstallPrompt';
import { Dashboard, StudyLinks } from '../../src/learning/Dashboard';
import { useTabReady } from '../../src/components/TabLoading';
import { LoadingSkeleton } from '../../src/components/LoadingSkeleton';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ReviewerShortcut } from '../../src/reviewer/ReviewerShortcut';
import type { ProximityState, SessionMode } from '@astewrist/core';
import { FONTS, MIN_TOUCH_TARGET, RADII, SPACING, TYPE } from '../../src/theme/tokens';
import { nativePressStyle, webDataSet } from '../../src/theme/responsive';
import {
  ActionButton,
  AppHeader,
  Card,
  HairlineDivider,
  HapticPulseBanner,
  ListRow,
  ScreenScrollView,
  SectionHeader,
  SessionProgress,
  StatusPill,
  ToastBanner,
  formatDuration,
  formatRelativeTime,
  useAppTheme,
  useT,
  type PillVariant,
} from '../../src/components/ui';
import { SESSION_MODES } from '../../src/sessionModes';
import { GearIcon, getModeIconName } from '../../src/components/GearIcons';
import { useAstewristStore } from '../../src/store/useAstewristStore';

function proximityVariant(state: ProximityState): PillVariant {
  switch (state) {
    case 'near':
      return 'success';
    case 'drifting':
      return 'warning';
    case 'too_far':
    case 'disconnected':
      return 'danger';
  }
}

export default function HomeScreen() {
  useTabReady();
  const loading = useAstewristStore((s) => s.loadingSnapshot);
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();

  const protectionEnabled = useAstewristStore((s) => s.protectionEnabled);
  const toggleProtection = useAstewristStore((s) => s.toggleProtection);
  const restoreProtection = useAstewristStore((s) => s.restoreProtection);
  const safetyNet = useAstewristStore((s) => s.safetyNet);
  const physical = useAstewristStore((s) => s.physical);
  const band = useAstewristStore((s) => s.band);
  const alertOutputMode = useAstewristStore((s) => s.alertOutputMode);
  const toneStyle = useAstewristStore((s) => s.toneStyle);
  const earbudsVolumePct = useAstewristStore((s) => s.earbudsVolumePct);
  const tags = useAstewristStore((s) => s.tags);
  const session = useAstewristStore((s) => s.session);
  const quickStartMode = useAstewristStore((s) => s.quickStartMode);
  const lastToast = useAstewristStore((s) => s.lastToastMessage);

  const needsBand = alertOutputMode === 'wristband' && band.connectionState !== 'connected';
  const outputLabel =
    alertOutputMode === 'wristband'
      ? physical
        ? band.name
        : tr('home.simulatedBand')
      : tr(`output.${alertOutputMode}Short`);
  const gearSummary = safetyNet.totalGuardedTags
    ? ` · ${safetyNet.nearbyGuardedTags}/${safetyNet.totalGuardedTags} tags nearby`
    : '';
  const isLapse = safetyNet.status === 'lapse';
  const isOff = !protectionEnabled;
  const hasActiveSession =
    session.status === 'active' || session.status === 'paused' || session.status === 'alerting';

  const sessionProgressPct = session.activeJob
    ? session.activeJob.progressPct
    : session.config
      ? Math.min(
          100,
          Math.round((session.elapsedSec / Math.max(1, session.config.durationMinutes * 60)) * 100),
        )
      : 0;

  const handleQuickMode = (mode: SessionMode) => {
    const id = quickStartMode(mode);
    router.push(`/active-session/${id}` as never);
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader />
      <HapticPulseBanner />

      <ScreenScrollView tabScreen contentContainerStyle={styles.content}>
        <Dashboard />
        {lastToast ? <ToastBanner message={lastToast} /> : null}

        <View style={{ gap: SPACING.sm }}>
          <Text accessibilityRole="header" style={[TYPE.h2, { color: theme.colors.text }]}>
            {hasActiveSession && session.config ? session.config.title : tr('home.startFirstSession')}
          </Text>
          <Text style={[TYPE.bodyM, { color: theme.colors.textSecondary, fontVariant: ['tabular-nums'] }]}>
            {hasActiveSession && session.config
              ? session.activeJob
                ? `${session.activeJob.progressPct}% · ${session.activeJob.hostName} · ${session.activeJob.status.replace('_', ' ')}`
                : `${formatDuration(session.remainingSec)} left · ${tr(`mode.${session.config.mode}`)}`
              : tr('home.sessionHint')}
          </Text>
          {hasActiveSession && (
            <SessionProgress
              percent={sessionProgressPct}
              crashed={session.activeJob?.status === 'crashed'}
            />
          )}
          <ActionButton
            label={tr(hasActiveSession ? 'home.openActiveSession' : 'action.startSession')}
            icon={hasActiveSession ? 'timer-outline' : 'play'}
            style={{ minHeight: 54, marginTop: SPACING.xs }}
            onPress={() => hasActiveSession
              ? router.push(`/active-session/${session.id}` as never)
              : router.push('/(tabs)/session')}
          />
        </View>

        <Card tone={isOff || isLapse ? 'warm' : 'default'} style={{ gap: SPACING.sm }}>
          <View style={styles.protectionRow}>
            <Ionicons
              name={needsBand ? 'watch-outline' : isOff || isLapse ? 'shield-outline' : 'shield-checkmark-outline'}
              size={24}
              color={isOff || isLapse ? theme.colors.warningText : theme.colors.actionText}
            />
            <View style={{ flex: 1, gap: SPACING.xs }}>
              <Text style={[TYPE.h4, { color: theme.colors.text }]}>
                {needsBand
                  ? tr('home.noBand')
                  : isOff
                    ? tr('home.protectionOff')
                    : isLapse
                      ? tr('home.protectionLapse')
                      : tr('home.protected')}
              </Text>
              <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
                {needsBand
                  ? tr('home.setupHint')
                  : isOff
                    ? 'Tap power or restore before starting a session.'
                    : isLapse
                      ? safetyNet.issues[0]?.title
                      : outputLabel + gearSummary}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                needsBand ? tr('home.setupAlerts') : isOff ? 'Enable protection' : 'Pause protection'
              }
              onPress={needsBand ? () => router.push('/wristband-settings') : toggleProtection}
              style={({ pressed }) => [styles.powerBtn, nativePressStyle(pressed)]}
            >
              <Ionicons
                name={needsBand ? 'chevron-forward' : 'power-outline'}
                size={20}
                color={theme.colors.actionText}
              />
            </Pressable>
          </View>
          {!needsBand && (isOff || isLapse) && (
            <ActionButton
              label={tr('home.restoreProtection')}
              variant="amber"
              compact
              onPress={() => void restoreProtection()}
            />
          )}
        </Card>

        <View style={{ gap: SPACING.sm }}>
          <ReviewerShortcut />
          <StudyLinks />
        </View>
        {!hasActiveSession && !isLapse && <InstallPrompt />}

        {/* Quick Launch Horizontal Carousel (Figma Events/Vertical Cards feel) */}
        <View style={{ gap: 12 }}>
          <SectionHeader
            title={tr('home.quickModes')}
            actionLabel="Customize"
            onAction={() => router.push('/(tabs)/session')}
          />
          <ScrollView
            {...webDataSet({ scroll: 'horizontal' })}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.carouselRow}
          >
            {SESSION_MODES.map((mode) => (
              <Pressable
                key={mode}
                {...webDataSet({ scrollItem: 'snap' })}
                accessibilityRole="button"
                onPress={() => handleQuickMode(mode)}
                style={({ pressed }) => [
                  styles.modeTile,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.mode === 'dark' ? theme.colors.border : 'transparent',
                    borderWidth: 1,
                  },
                  nativePressStyle(pressed),
                ]}
              >
                <View style={[styles.modeTileIcon, { backgroundColor: theme.colors.primarySoft }]}>
                  <Ionicons name={getModeIconName(mode)} size={18} color={theme.colors.primary} />
                </View>
                <Text
                  numberOfLines={1}
                  style={[styles.modeTileTitle, { color: theme.colors.text }]}
                >
                  {tr(`mode.${mode}`)}
                </Text>
                <Text
                  numberOfLines={2}
                  style={[styles.modeTileSub, { color: theme.colors.textSecondary }]}
                >
                  {tr(`mode.${mode}.desc`)}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* My Gear Grouped List */}
        <View style={{ gap: 10 }}>
          <SectionHeader
            title={tr('home.myGear')}
            actionLabel={tr('home.viewAll')}
            onAction={() => router.push('/(tabs)/gear')}
          />
          <Card style={styles.groupedCard}>
            {loading && !tags.length && <LoadingSkeleton shape="rows" count={2} />}
            {!loading && !tags.length && (
              <ListRow
                title={tr('home.noTags')}
                onPress={() => router.push('/(tabs)/gear')}
                showChevron
              />
            )}
            {tags.slice(0, 3).map((tag, idx) => (
              <React.Fragment key={tag.id}>
                {idx > 0 ? <HairlineDivider inset={48} /> : null}
                <ListRow
                  title={tag.name}
                  subtitle={`${tag.batteryPct}% · ${tag.guardMode === 'nap_away' ? 'Nap/Away' : 'Leave-Behind'} · ${formatRelativeTime(tag.lastSeenAtMs)}`}
                  onPress={() => router.push(`/gear/${tag.id}` as never)}
                  showChevron
                  leading={
                    <View
                      style={[styles.rowIconTile, { backgroundColor: theme.colors.primarySoft }]}
                    >
                      <GearIcon icon={tag.icon} size={17} color={theme.colors.primary} />
                    </View>
                  }
                  trailing={
                    <StatusPill
                      label={tr(`status.${tag.proximityState}`)}
                      variant={proximityVariant(tag.proximityState)}
                    />
                  }
                />
              </React.Fragment>
            ))}
          </Card>
        </View>

        {/* Devices & Protection Pillars (Clean grouped Figma List Card) */}
        <View style={{ gap: 10 }}>
          <SectionHeader title={tr('home.coreProtection')} />
          <Card style={styles.groupedCard}>
            <ListRow
              title={
                alertOutputMode === 'wristband'
                  ? physical
                    ? band.name
                    : tr('home.simulatedBand')
                  : tr(`output.${alertOutputMode}`)
              }
              subtitle={
                alertOutputMode === 'wristband'
                  ? band.connectionState === 'connected' && band.lastSyncedAtMs > 0
                    ? `${band.batteryPct}% battery · Synced ${formatRelativeTime(band.lastSyncedAtMs)}`
                    : tr('home.noBand')
                  : alertOutputMode === 'phone_vibrate'
                    ? 'Phone motor active · No wristband needed'
                    : `${tr(`output.tone.${toneStyle}`)} · ${earbudsVolumePct}% volume · Mimics buzz rhythms`
              }
              onPress={() => router.push('/wristband-settings')}
              showChevron
              leading={
                <View
                  style={[
                    styles.rowIconTile,
                    {
                      backgroundColor:
                        alertOutputMode === 'wristband'
                          ? theme.colors.primarySoft
                          : theme.colors.warmSurface,
                    },
                  ]}
                >
                  <Ionicons
                    name={
                      alertOutputMode === 'phone_vibrate'
                        ? 'phone-portrait-outline'
                        : alertOutputMode === 'earbuds_tone' ||
                            alertOutputMode === 'phone_and_earbuds'
                          ? 'headset-outline'
                          : 'watch-outline'
                    }
                    size={18}
                    color={
                      alertOutputMode === 'wristband' ? theme.colors.primary : theme.colors.amber
                    }
                  />
                </View>
              }
              trailing={
                <StatusPill
                  label={
                    alertOutputMode === 'wristband'
                      ? band.connectionState === 'connected'
                        ? tr('status.connected')
                        : tr('status.disconnected')
                      : tr('output.activeTag')
                  }
                  variant={
                    alertOutputMode === 'wristband'
                      ? band.connectionState === 'connected'
                        ? 'success'
                        : 'danger'
                      : 'success'
                  }
                />
              }
            />
            <HairlineDivider inset={48} />
            <ListRow
              title="Smart Session & Job Alerts"
              subtitle="Silent escalating wrist pulses for timers & ML runs"
              onPress={() => router.push('/alerts/session-alert')}
              showChevron
              leading={
                <View style={[styles.rowIconTile, { backgroundColor: theme.colors.warmSurface }]}>
                  <Ionicons name="alarm-outline" size={18} color={theme.colors.amber} />
                </View>
              }
            />
            <HairlineDivider inset={48} />
            <ListRow
              title="Setup & Essentials Guard"
              subtitle="Leave-Behind reminders & Nap / Away anti-theft buzzes"
              onPress={() => router.push('/alerts/gear-alert')}
              showChevron
              leading={
                <View style={[styles.rowIconTile, { backgroundColor: theme.colors.primarySoft }]}>
                  <Ionicons name="key-outline" size={18} color={theme.colors.primary} />
                </View>
              }
            />
            <HairlineDivider inset={48} />
            <ListRow
              title="Safety Net"
              subtitle="Band link, low battery, and SSH/CLI heartbeat watch"
              onPress={() => router.push('/alerts/safety-net')}
              showChevron
              leading={
                <View style={[styles.rowIconTile, { backgroundColor: theme.colors.successBg }]}>
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={18}
                    color={theme.colors.success}
                  />
                </View>
              }
            />
          </Card>
        </View>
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
    gap: 20,
  },
  protectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  powerBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  carouselRow: {
    gap: 10,
    paddingRight: 4,
  },
  modeTile: {
    width: 156,
    borderRadius: RADII.card,
    padding: 14,
    gap: 8,
  },
  modeTileIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeTileTitle: {
    fontFamily: FONTS.bold,
    fontSize: 13.5,
  },
  modeTileSub: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    lineHeight: 15.5,
  },
  groupedCard: {
    paddingVertical: 4,
    paddingHorizontal: 14,
  },
  rowIconTile: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
});