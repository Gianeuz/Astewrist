import { InstallPrompt } from '../../src/components/InstallPrompt';
import { Dashboard, Resume } from '../../src/learning/Dashboard';
import { useTabReady } from '../../src/components/TabLoading';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import type { SessionMode } from '@astewrist/core';
import { FONTS, MIN_TOUCH_TARGET, RADII, SPACING, TYPE } from '../../src/theme/tokens';
import { nativePressStyle, webDataSet } from '../../src/theme/responsive';
import {
  ActionButton,
  AppHeader,
  Card,
  HapticPulseBanner,
  ScreenScrollView,
  SectionHeader,
  SessionProgress,
  ToastBanner,
  formatDuration,
  useAppTheme,
  useT,
} from '../../src/components/ui';
import { SESSION_MODES } from '../../src/sessionModes';
import { getModeIconName } from '../../src/components/ModeIcons';
import { useAstewristStore } from '../../src/store/useAstewristStore';

export default function HomeScreen() {
  useTabReady();
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();

  const locale = useAstewristStore((s) => s.locale);
  const protectionEnabled = useAstewristStore((s) => s.protectionEnabled);
  const restoreProtection = useAstewristStore((s) => s.restoreProtection);
  const safetyNet = useAstewristStore((s) => s.safetyNet);
  const session = useAstewristStore((s) => s.session);
  const prepareSession = useAstewristStore((s) => s.prepareSession);
  const lastToast = useAstewristStore((s) => s.lastToastMessage);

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
    prepareSession(mode);
    router.push('/(tabs)/session');
  };

  const activeCountdownSec = session.breakSec || session.blockSec || session.remainingSec;
  const activeTimerLabel = session.breakSec
    ? locale === 'fil'
      ? 'Pahinga sa Pomodoro'
      : 'Pomodoro break'
    : session.config?.focusBlockMin
      ? locale === 'fil'
        ? 'Focus block'
        : 'Focus block'
      : locale === 'fil'
        ? 'Natitirang oras'
        : 'Time remaining';

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader />
      <HapticPulseBanner />

      <ScreenScrollView tabScreen contentContainerStyle={styles.content}>
        <Dashboard />
        {lastToast ? <ToastBanner message={lastToast} /> : null}

        {(isOff || isLapse) && (
          <Card tone={isLapse ? 'danger' : 'warm'} style={{ gap: SPACING.sm }}>
            <View style={styles.protectionRow}>
              <Ionicons
                name={isLapse ? 'warning-outline' : 'shield-outline'}
                size={22}
                color={isLapse ? theme.colors.dangerText : theme.colors.warningText}
              />
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <Text style={[TYPE.h4, { color: theme.colors.text }]}>
                  {isLapse ? tr('home.protectionLapse') : tr('home.protectionOff')}
                </Text>
                <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
                  {isLapse
                    ? (safetyNet.issues[0]?.title ??
                      (locale === 'fil'
                        ? 'Suriin ang koneksyon ng wristband o job heartbeat.'
                        : 'Check wristband link or job heartbeat status.'))
                    : locale === 'fil'
                      ? 'Ibalik ang proteksyon bago magsimula ng session.'
                      : 'Restore protection before starting a session.'}
                </Text>
              </View>
            </View>
            <View style={styles.bannerActions}>
              <ActionButton
                label={tr('home.restoreProtection')}
                variant="amber"
                compact
                style={{ flex: 1 }}
                onPress={() => void restoreProtection()}
              />
              {isLapse && (
                <ActionButton
                  label="Safety Net"
                  variant="secondary"
                  icon="shield-checkmark-outline"
                  compact
                  style={{ flex: 1 }}
                  onPress={() => router.push('/alerts/safety-net')}
                />
              )}
            </View>
          </Card>
        )}

        {hasActiveSession && session.config && (
          <View style={styles.activeHero}>
            <View style={styles.activeHeroTop}>
              <Text style={styles.activeHeroKicker}>{tr('home.activeSession')}</Text>
              <View style={styles.activeModeBadge}>
                <Ionicons name={getModeIconName(session.config.mode)} size={12} color="#FFFFFF" />
                <Text numberOfLines={1} style={styles.activeModeBadgeText}>
                  {tr(`mode.${session.config.mode}`)}
                  {session.status === 'paused'
                    ? locale === 'fil'
                      ? ' · Naka-pause'
                      : ' · Paused'
                    : session.status === 'alerting'
                      ? locale === 'fil'
                        ? ' · Alerto'
                        : ' · Alerting'
                      : ''}
                </Text>
              </View>
            </View>

            <Text accessibilityRole="header" numberOfLines={2} style={styles.activeHeroTitle}>
              {session.config.title}
            </Text>

            {session.activeJob ? (
              <View style={styles.activeJobRow}>
                <Text style={styles.activeBigStat}>{session.activeJob.progressPct}%</Text>
                <View style={{ flex: 1, minWidth: 0, alignItems: 'flex-end', gap: 2 }}>
                  <Text numberOfLines={1} style={styles.activeSubStat}>
                    {session.activeJob.hostName} · {session.activeJob.status.replace('_', ' ')}
                  </Text>
                  <Text numberOfLines={1} style={styles.activeSubStat}>
                    $ {session.activeJob.command}
                  </Text>
                </View>
              </View>
            ) : (
              <View style={styles.activeTimerRow}>
                <Text style={styles.activeBigTimer}>{formatDuration(activeCountdownSec)}</Text>
                <Text style={styles.activeSubStat}>{activeTimerLabel}</Text>
              </View>
            )}

            <SessionProgress
              percent={sessionProgressPct}
              crashed={session.activeJob?.status === 'crashed'}
            />

            {session.status === 'alerting' ? (
              <ActionButton
                label={tr('home.openActiveSession')}
                icon="notifications-outline"
                variant="amber"
                onPress={() => router.push(`/active-session/${session.id}` as never)}
              />
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={tr('home.openActiveSession')}
                {...webDataSet({ glass: 'control' })}
                onPress={() => router.push(`/active-session/${session.id}` as never)}
                style={({ pressed }) => [
                  styles.activeHeroBtn,
                  { backgroundColor: pressed ? '#EAF2FF' : '#FFFFFF' },
                  nativePressStyle(pressed),
                ]}
              >
                <Ionicons name="timer-outline" size={16} color="#075CD5" />
                <Text style={styles.activeHeroBtnText}>{tr('home.openActiveSession')}</Text>
              </Pressable>
            )}
          </View>
        )}

        <Resume />

        {/* Quick Launch Horizontal Carousel */}
        <View style={{ gap: 12 }}>
          <SectionHeader
            title={tr('home.quickModes')}
            actionLabel={tr('home.customize')}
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
                accessibilityLabel={`${tr(`mode.${mode}`)} — ${tr(`mode.${mode}.desc`)}`}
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

        {!hasActiveSession && !isLapse && <InstallPrompt />}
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
  protectionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  bannerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  activeHero: {
    backgroundColor: '#2857DB',
    borderRadius: RADII.lg,
    padding: 18,
    gap: 12,
  },
  activeHeroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  activeHeroKicker: {
    color: 'rgba(255,255,255,0.82)',
    fontFamily: FONTS.bold,
    fontSize: 11,
    letterSpacing: 0.6,
  },
  activeModeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(10, 18, 36, 0.36)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    flexShrink: 1,
  },
  activeModeBadgeText: {
    color: '#FFFFFF',
    fontFamily: FONTS.semibold,
    fontSize: 11,
  },
  activeHeroTitle: {
    color: '#FFFFFF',
    ...TYPE.h2,
  },
  activeTimerRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  activeBigTimer: {
    color: '#FFFFFF',
    fontFamily: FONTS.extrabold,
    fontVariant: ['tabular-nums'],
    fontSize: 30,
    lineHeight: 34,
  },
  activeJobRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  activeBigStat: {
    color: '#8FFFE6',
    fontFamily: FONTS.extrabold,
    fontVariant: ['tabular-nums'],
    fontSize: 28,
    lineHeight: 32,
  },
  activeSubStat: {
    color: 'rgba(255,255,255,0.88)',
    fontFamily: FONTS.medium,
    fontSize: 12,
  },
  activeHeroBtn: {
    minHeight: MIN_TOUCH_TARGET + 4,
    borderRadius: RADII.button,
    paddingHorizontal: 16,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  activeHeroBtnText: {
    color: '#075CD5',
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
  carouselRow: {
    gap: 10,
    paddingRight: 4,
  },
  modeTile: {
    width: 156,
    minHeight: MIN_TOUCH_TARGET,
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
});