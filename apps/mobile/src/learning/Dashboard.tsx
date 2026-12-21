import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View, AccessibilityInfo, Platform } from 'react-native';
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue,
  withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useIsFocused } from 'expo-router';
import { nativePressStyle, webDataSet } from '../theme/responsive';
import Svg, { Circle } from 'react-native-svg';
import { DisclosureArrow, DisclosurePanel } from '../components/Disclosure';
import {
  ActionButton,
  Card,
  HairlineDivider,
  ListRow,
  useAppTheme,
  useT,
  formatDuration,
} from '../components/ui';
import { useAstewristStore } from '../store/useAstewristStore';
import { FONTS, MIN_TOUCH_TARGET, RADII, TYPE } from '../theme/tokens';
import { cards } from '../reviewer/decks';
import { useJournal, useJournalSelector } from './Journal';
import { dailyBrief, missedReviewStatus, stats, percent } from './model';

export function FocusGoalOptions() {
  const { data, update } = useJournal();
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {[30, 60, 90, 120].map((goal) => (
        <ActionButton
          style={{ flex: 1 }}
          compact
          variant={data.goal === goal ? 'primary' : 'secondary'}
          key={goal}
          label={goal + 'm'}
          onPress={() => update(() => ({ goal }))}
        />
      ))}
    </View>
  );
}

export function Ring({ value }: { value: number }) {
  const { colors } = useAppTheme();
  const [progress, setProgress] = useState(value);
  const displayed = useRef(value);
  useEffect(() => {
    // The browser interpolates the SVG directly without React renders per frame.
    if (Platform.OS === 'web' || displayed.current === value) return;
    const from = displayed.current;
    let frame = 0,
      alive = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!alive) return;
      if (reduce) {
        displayed.current = value;
        setProgress(value);
        return;
      }
      const start = Date.now();
      const tick = () => {
        const t = Math.min(1, (Date.now() - start) / 250);
        displayed.current = from + (value - from) * (1 - (1 - t) ** 3);
        setProgress(displayed.current);
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      tick();
    });
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
    };
  }, [value]);
  return (
    <View
      {...webDataSet({ goalRing: 'true' })}
      style={{ width: 76, height: 76, justifyContent: 'center', alignItems: 'center' }}
    >
      <Svg width={76} height={76} style={{ position: 'absolute' }}>
        <Circle cx={38} cy={38} r={32} fill="none" stroke={colors.borderStrong} strokeWidth={6} />
        <Circle
          cx={38}
          cy={38}
          r={32}
          fill="none"
          stroke={colors.accent}
          strokeWidth={6}
          strokeLinecap="round"
          strokeDasharray={[201.06, 201.06]}
          strokeDashoffset={201.06 * (1 - (Platform.OS === 'web' ? value : progress) / 100)}
          transform="rotate(-90 38 38)"
        />
      </Svg>
      <Text style={[TYPE.h3, { color: colors.text }]}>{value}%</Text>
    </View>
  );
}

export function Resume() {
  const saved = useJournalSelector((d) => d.saved);
  const examAttempt = useJournalSelector((d) => d.examAttempt);
  const router = useRouter();
  const { colors } = useAppTheme();
  const tr = useT();
  const fil = useAstewristStore((s) => s.locale === 'fil');
  if (!saved && !examAttempt) return null;

  return (
    <Card style={{ paddingVertical: 4, paddingHorizontal: 14 }}>
      {examAttempt && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${tr('home.resumeExam')}: ${examAttempt.paper.name}`}
          onPress={() => router.push('/exam')}
          style={({ pressed }) => [
            {
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              paddingVertical: 12,
              paddingHorizontal: 2,
              minHeight: MIN_TOUCH_TARGET,
              borderRadius: RADII.sm,
              backgroundColor: pressed ? colors.surfaceMuted : 'transparent',
            },
            nativePressStyle(pressed),
          ]}
        >
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: 11,
              backgroundColor: colors.primarySoft,
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Ionicons name="document-text-outline" size={18} color={colors.primary} />
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Text style={[TYPE.caption, { color: colors.focusRing }]}>{tr('home.resumeExam')}</Text>
            <Text numberOfLines={1} style={[TYPE.h4, { color: colors.text }]}>
              {examAttempt.paper.name}
            </Text>
            <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
              {examAttempt.submitted
                ? fil
                  ? 'Handa nang suriin ang mga sagot'
                  : 'Ready to review answers'
                : `${fil ? 'Tanong' : 'Question'} ${examAttempt.index + 1} ${fil ? 'sa' : 'of'} ${examAttempt.paper.items.length}`}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
        </Pressable>
      )}
      {examAttempt && saved ? <HairlineDivider inset={48} /> : null}
      {saved && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${tr('home.continueStudying')}: ${saved.title}`}
          onPress={() =>
            router.push({
              pathname: saved.params.course ? '/reviewer' : '/learning',
              params: { ...saved.params, resume: '1' },
            })
          }
          style={({ pressed }) => [
            {
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              paddingVertical: 12,
              paddingHorizontal: 2,
              minHeight: MIN_TOUCH_TARGET,
              borderRadius: RADII.sm,
              backgroundColor: pressed ? colors.surfaceMuted : 'transparent',
            },
            nativePressStyle(pressed),
          ]}
        >
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: 11,
              backgroundColor: colors.primarySoft,
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Ionicons name="play-circle-outline" size={18} color={colors.primary} />
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Text style={[TYPE.caption, { color: colors.focusRing }]}>
              {tr('home.continueStudying')}
            </Text>
            <Text numberOfLines={1} style={[TYPE.h4, { color: colors.text }]}>
              {saved.title}
            </Text>
            <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
              {saved.groups ? 'Set' : fil ? 'Tanong' : 'Question'} {saved.index + 1}{' '}
              {fil ? 'sa' : 'of'} {saved.groups?.length ?? saved.ids.length}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
        </Pressable>
      )}
    </Card>
  );
}

export function StudyLinks() {
  const router = useRouter();
  return (
    <>
      <Resume />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <ActionButton
          label="Study tools"
          variant="secondary"
          compact
          style={{ flex: 1 }}
          onPress={() => router.push('/learning')}
        />
        <ActionButton
          label="Mock exam"
          compact
          variant="secondary"
          style={{ flex: 1 }}
          onPress={() => router.push('/learning?page=exam')}
        />
      </View>
    </>
  );
}

export function useBriefClock() {
  const focused = useIsFocused();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!focused) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [focused]);
  return now;
}

export function DailyBriefButton() {
  const { colors } = useAppTheme();
  const { data } = useJournal();
  const router = useRouter();
  const fil = useAstewristStore((state) => state.locale === 'fil');
  const now = useBriefClock();
  const brief = React.useMemo(() => dailyBrief(data, now, fil), [data, now, fil]);
  const label = fil ? 'Buod ng araw' : 'Daily Insight';
  const reduced = useReducedMotion();
  const focused = useIsFocused();
  const lift = useSharedValue(0);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    if (focused && !reduced) {
      lift.set(withRepeat(withTiming(1, {
        duration: 2200,
        easing: Easing.inOut(Easing.sin),
      }), -1, true));
    } else {
      lift.set(0);
    }
    return () => cancelAnimation(lift);
  }, [focused, reduced, lift]);

  // Keep the hit area stationary while the button rises away from its shadow.
  const floatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -6 * lift.get() }],
  }));
  const shadowStyle = useAnimatedStyle(() => ({
    opacity: 0.38 - 0.16 * lift.get(),
    transform: [{ scale: 1 - 0.12 * lift.get() }],
  }));
  const tilt = useSharedValue(0);
  const sparkleStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${tilt.get()}deg` }, { scale: 1 - (tilt.get() / 56) ** 2 }],
  }));
  const wiggle = () => {
    if (reduced) return;
    const easing = Easing.inOut(Easing.sin);
    tilt.set(withSequence(
      withTiming(-13, { duration: 65, easing }),
      withTiming(9, { duration: 90, easing }),
      withTiming(-3, { duration: 80, easing }),
      withTiming(0, { duration: 65, easing }),
    ));
  };
  return (
    <Pressable
      {...webDataSet({ dailyBrief: 'true' })}
      {...(Platform.OS === 'web' ? { title: label + ' · ' + brief.text } : {})}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={brief.text}
      onPressIn={wiggle}
      onPress={() => router.push('/learning?page=brief')}
      style={{
        position: 'absolute', right: 16, bottom: Platform.OS === 'web' ? undefined : 14,
        width: 52, height: 58, justifyContent: 'flex-end',
      }}
    >
      {({ pressed }) => (
        <>
          <Animated.View
            {...webDataSet({ briefLayer: 'shadow' })}
            pointerEvents="none"
            style={[{
              position: 'absolute', bottom: 0, width: 52, height: 52, borderRadius: 26,
              boxShadow: '0 5px 12px rgba(0, 22, 62, 0.9)',
            }, shadowStyle]}
          />
          <Animated.View
            {...webDataSet({ briefLayer: 'button' })}
            pointerEvents="none"
            style={[{
              width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center',
              backgroundColor: pressed ? colors.primaryPressed : colors.primary,
            }, floatStyle]}
          >
            <Animated.View style={sparkleStyle}>
              <Ionicons name="sparkles" size={25} color={colors.primaryTextOn} />
            </Animated.View>
            {!!(brief.pending || brief.due || brief.deadlines.length || brief.missedCount) && (
              <View style={{
                position: 'absolute', top: 0, right: 1, width: 13, height: 13, borderRadius: 7,
                backgroundColor: colors.amber, borderWidth: 2, borderColor: colors.canvas,
              }} />
            )}
          </Animated.View>
        </>
      )}
    </Pressable>
  );
}

export function Dashboard() {
  const { data } = useJournal();
  const { colors } = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const [goalOpen, setGoalOpen] = useState(false);

  const profile = useAstewristStore((s) => s.profileName);
  const fil = useAstewristStore((s) => s.locale === 'fil');
  const alertOutputMode = useAstewristStore((s) => s.alertOutputMode);
  const bandConnected = useAstewristStore((s) => s.band.connectionState === 'connected');
  const protectionEnabled = useAstewristStore((s) => s.protectionEnabled);
  const safetyLapse = useAstewristStore((s) => s.safetyNet.status === 'lapse');
  const activeElapsedMin = useAstewristStore((s) =>
    ['active', 'paused', 'alerting'].includes(s.session.status)
      ? Math.floor(s.session.elapsedSec / 60)
      : 0,
  );
  const seconds = activeElapsedMin * 60;
  const now = useBriefClock();
  const pool = React.useMemo(() => [...cards, ...data.custom], [data.custom]);
  const s = React.useMemo(() => stats(data, now), [data, now]);
  const brief = React.useMemo(() => dailyBrief(data, now, fil), [data, now, fil]);
  const missStatus = React.useMemo(() => missedReviewStatus(data, pool, now), [data, pool, now]);
  const when = new Date(now),
    hour = when.getHours();
  const name = (data.name || profile).split(' ')[0];
  const minutes = Math.floor((seconds + s.today) / 60);
  const d = s.deadlines[0],
    last = data.runs[0];

  const greeting =
    hour < 12
      ? tr('home.goodMorning')
      : hour < 18
        ? tr('home.goodAfternoon')
        : tr('home.goodEvening');

  const needsBand = alertOutputMode === 'wristband' && !bandConnected;
  const outputPillLabel = needsBand
    ? tr('home.setupAlerts')
    : tr(`output.${alertOutputMode}Short`);
  const outputIcon: keyof typeof Ionicons.glyphMap =
    alertOutputMode === 'phone_vibrate'
      ? 'phone-portrait-outline'
      : alertOutputMode === 'earbuds_tone' || alertOutputMode === 'phone_and_earbuds'
        ? 'headset-outline'
        : 'watch-outline';
  const pillWarning = needsBand || !protectionEnabled || safetyLapse;
  const pillBg = pillWarning ? colors.warningBg : colors.successBg;
  const pillFg = pillWarning ? colors.warningText : colors.successText;
  const pillBorder = pillWarning ? colors.warningBorder : colors.successBorder;

  const missedSummary =
    missStatus.missedCount > 0
      ? missStatus.dueNowCount > 0
        ? `${missStatus.missedCount} ${tr('progress.missed')} · ${tr('progress.dueNow')}`
        : missStatus.nextDueInMin !== null
          ? `${missStatus.missedCount} ${tr('progress.missed')} · ${tr('progress.reviewInMin')} ${missStatus.nextDueInMin} min`
          : `${missStatus.missedCount} ${tr('progress.missed')}`
      : null;
  const otherDue = Math.max(0, brief.due - missStatus.dueNowCount);
  const briefParts = [
    brief.pending > 0 && `${brief.pending} ${tr('home.pendingTasks')}`,
    brief.deadlines.length > 0 &&
      (fil
        ? `${brief.deadlines.length} deadline`
        : `${brief.deadlines.length} deadline${brief.deadlines.length === 1 ? '' : 's'}`),
    missedSummary,
    otherDue > 0 &&
      (fil ? `${otherDue} card` : `${otherDue} card${otherDue === 1 ? '' : 's'} due`),
  ].filter(Boolean);
  const briefSummary = briefParts.length > 0 ? briefParts.join(' · ') : tr('home.allTasksDone');
  const hasBriefItems = briefParts.length > 0;

  return (
    <View style={{ gap: 12 }}>
      <View style={{ gap: 2 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <Text style={[TYPE.bodyS, { color: colors.textSecondary, flexShrink: 1 }]}>
            {when.toLocaleDateString(fil ? 'fil-PH' : 'en-PH', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${tr('settings.alertOutput')}: ${outputPillLabel}`}
            onPress={() => router.push('/wristband-settings')}
            style={({ pressed }) => [
              {
                minHeight: MIN_TOUCH_TARGET,
                justifyContent: 'center',
              },
              nativePressStyle(pressed),
            ]}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: RADII.pill,
                backgroundColor: pillBg,
                borderWidth: 1,
                borderColor: pillBorder,
              }}
            >
              <Ionicons name={outputIcon} size={13} color={pillFg} />
              <Text
                numberOfLines={1}
                style={{ fontFamily: FONTS.semibold, fontSize: 11.5, color: pillFg }}
              >
                {outputPillLabel}
              </Text>
            </View>
          </Pressable>
        </View>
        <Text style={[TYPE.h1, { color: colors.text }]}>
          {greeting}
          {name ? ', ' + name : ''}
        </Text>
      </View>

      <Card style={{ padding: 0 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr('home.focusGoal')}
          accessibilityState={{ expanded: goalOpen }}
          aria-expanded={goalOpen}
          onPress={() => setGoalOpen((open) => !open)}
          style={({ pressed }) => [
            {
              flexDirection: 'row',
              alignItems: 'center',
              gap: 16,
              padding: 16,
              minHeight: MIN_TOUCH_TARGET,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Ring value={Math.min(100, percent(minutes, data.goal))} />
          <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
            <Text style={[TYPE.h4, { color: colors.accent }]}>{tr('home.focusGoal')}</Text>
            <Text style={[TYPE.h1, { color: colors.text, fontVariant: ['tabular-nums'] }]}>
              {minutes} / {data.goal} min
            </Text>
            {(s.streak > 0 || s.tries > 0) && (
              <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
                {s.streak} {fil ? 'araw na sunod' : 'day streak'} ·{' '}
                {s.tries ? `${s.accuracy}% ${fil ? 'tama' : 'accuracy'}` : `Level ${s.level}`}
              </Text>
            )}
          </View>
          <DisclosureArrow expanded={goalOpen} size={18} color={colors.textMuted} />
        </Pressable>

        <DisclosurePanel expanded={goalOpen}>
          <View style={{ paddingHorizontal: 16, paddingBottom: 14, gap: 10 }}>
            <FocusGoalOptions />
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/learning?page=stats')}
              style={({ pressed }) => [
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  minHeight: MIN_TOUCH_TARGET,
                  paddingHorizontal: 12,
                  borderRadius: RADII.button,
                  backgroundColor: pressed ? colors.surfaceMuted : colors.primarySoft,
                },
                nativePressStyle(pressed),
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="stats-chart-outline" size={16} color={colors.actionText} />
                <Text style={[TYPE.h4, { color: colors.actionText }]}>
                  {fil ? 'Tingnan ang istatistika' : 'View full study stats'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.actionText} />
            </Pressable>
          </View>
        </DisclosurePanel>

        <HairlineDivider />

        <View style={{ paddingHorizontal: 14, paddingVertical: 2 }}>
          <ListRow
            title={tr('home.dailyInsightTasks')}
            subtitle={briefSummary}
            showChevron
            onPress={() => router.push('/learning?page=brief')}
            leading={
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 11,
                  backgroundColor: colors.primarySoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                }}
              >
                <Ionicons name="sparkles" size={18} color={colors.primary} />
                {hasBriefItems ? (
                  <View
                    style={{
                      position: 'absolute',
                      top: -2,
                      right: -2,
                      width: 10,
                      height: 10,
                      borderRadius: 5,
                      backgroundColor: colors.amber,
                      borderWidth: 2,
                      borderColor: colors.surface,
                    }}
                  />
                ) : null}
              </View>
            }
          />
        </View>

        {missStatus.missedCount > 0 && (
          <>
            <HairlineDivider />
            <View style={{ paddingHorizontal: 14, paddingVertical: 10 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${tr('home.reviewMistakes')} (${missStatus.missedCount})`}
                onPress={() => router.push('/learning?page=misses')}
                style={({ pressed }) => [
                  {
                    minHeight: MIN_TOUCH_TARGET,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: RADII.button,
                    backgroundColor: pressed ? colors.surfaceMuted : colors.warningBg,
                    borderWidth: 1,
                    borderColor: colors.warningBorder,
                  },
                  nativePressStyle(pressed),
                ]}
              >
                <Ionicons name="refresh-outline" size={16} color={colors.warningText} />
                <Text
                  numberOfLines={1}
                  style={[TYPE.h4, { color: colors.warningText, flex: 1 }]}
                >
                  {tr('home.reviewMistakes')}
                </Text>
                <Text
                  style={[
                    TYPE.h5,
                    { color: colors.warningText, fontVariant: ['tabular-nums'] },
                  ]}
                >
                  {tr('progress.retry')} {missStatus.missedCount}
                </Text>
                <Ionicons name="chevron-forward" size={15} color={colors.warningText} />
              </Pressable>
            </View>
          </>
        )}
      </Card>

      {(last || d) && (
        <View style={{ gap: 2 }}>
          {last && (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/learning?page=stats')}
              style={({ pressed }) => [
                {
                  minHeight: MIN_TOUCH_TARGET,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  paddingHorizontal: 4,
                  opacity: pressed ? 0.7 : 1,
                },
                nativePressStyle(pressed),
              ]}
            >
              <Ionicons name="time-outline" size={15} color={colors.textMuted} />
              <Text numberOfLines={1} style={[TYPE.bodyS, { color: colors.textSecondary, flex: 1 }]}>
                {tr('home.lastSession')} · {last.title} · {formatDuration(last.seconds)}
              </Text>
              <Ionicons name="chevron-forward" size={14} color={colors.textMuted} />
            </Pressable>
          )}
          {d && (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/learning?page=plan')}
              style={({ pressed }) => [
                {
                  minHeight: MIN_TOUCH_TARGET,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  paddingHorizontal: 4,
                  opacity: pressed ? 0.7 : 1,
                },
                nativePressStyle(pressed),
              ]}
            >
              <Ionicons name="calendar-outline" size={15} color={colors.focusRing} />
              <Text
                numberOfLines={1}
                style={[TYPE.bodyS, { color: colors.focusRing, fontFamily: FONTS.semibold, flex: 1 }]}
              >
                {d.date} · {d.title}
              </Text>
              <Ionicons name="chevron-forward" size={14} color={colors.focusRing} />
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}
function MiniTimerBar({ id, status }: { id: string; status: 'active' | 'paused' | 'alerting' }) {
  const breakSec = useAstewristStore((s) => s.session.breakSec);
  const blockSec = useAstewristStore((s) => s.session.blockSec);
  const remainingSec = useAstewristStore((s) => s.session.remainingSec);
  const title = useAstewristStore((s) => s.session.config?.title ?? '');
  const pause = useAstewristStore((s) => s.pauseOrResumeSession);
  const { colors } = useAppTheme();
  const router = useRouter();
  const displaySec = breakSec || blockSec || remainingSec;
  return (
    <View
      style={{
        backgroundColor: colors.primarySoft,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 4,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${breakSec ? 'Break ' : ''}${formatDuration(displaySec)} ${title}`}
        style={{ flex: 1, minHeight: MIN_TOUCH_TARGET, justifyContent: 'center' }}
        onPress={() => router.navigate(`/active-session/${id}` as never)}
      >
        <Text numberOfLines={1} style={[TYPE.h3, { color: colors.text, fontVariant: ['tabular-nums'] }]}>
          {breakSec ? 'Break · ' : ''}
          {formatDuration(displaySec)} · {title}
        </Text>
      </Pressable>
      <ActionButton
        compact
        variant="secondary"
        label={status === 'paused' ? 'Resume' : status === 'alerting' ? 'Alert' : 'Pause'}
        onPress={status === 'alerting' ? () => router.push('/alerts/session-alert') : pause}
      />
    </View>
  );
}

export function MiniTimer() {
  const id = useAstewristStore((s) => s.session.id);
  const status = useAstewristStore((s) => s.session.status);
  if (!id || (status !== 'active' && status !== 'paused' && status !== 'alerting')) return null;
  return <MiniTimerBar id={id} status={status} />;
}
