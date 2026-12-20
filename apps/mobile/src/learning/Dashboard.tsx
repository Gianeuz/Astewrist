import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View, AccessibilityInfo, Platform } from 'react-native';
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue,
  withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useIsFocused } from 'expo-router';
import { webDataSet } from '../theme/responsive';
import Svg, { Circle } from 'react-native-svg';
import { ActionButton, Card, useAppTheme, formatDuration } from '../components/ui';
import { useAstewristStore } from '../store/useAstewristStore';
import { TYPE } from '../theme/tokens';
import { useJournal } from './Journal';
import { dailyBrief, stats, percent } from './model';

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
  const {
    data: { saved },
  } = useJournal();
  const router = useRouter();
  const { colors } = useAppTheme();
  if (!saved) return null;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() =>
        router.push({
          pathname: saved.params.course ? '/reviewer' : '/learning',
          params: { ...saved.params, resume: '1' },
        })
      }
    >
      <Card style={{ gap: 5 }}>
        <Text style={[TYPE.bodyS, { color: colors.focusRing }]}>Continue studying →</Text>
        <Text style={[TYPE.h3, { color: colors.text }]}>{saved.title}</Text>
        <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
          {saved.groups ? 'Set' : 'Question'} {saved.index + 1} of{' '}
          {saved.groups?.length ?? saved.ids.length}
        </Text>
      </Card>
    </Pressable>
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
            {!!(brief.pending || brief.due || brief.deadlines.length) && (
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
  const router = useRouter();
  const profile = useAstewristStore((s) => s.profileName);
  const seconds = useAstewristStore((s) =>
    ['active', 'paused', 'alerting'].includes(s.session.status) ? s.session.elapsedSec : 0,
  );
  const now = useBriefClock();
  const s = React.useMemo(() => stats(data, now), [data, now]);
  const when = new Date(now),
    hour = when.getHours();
  const name = (data.name || profile).split(' ')[0];
  const minutes = Math.floor((seconds + s.today) / 60);
  const d = s.deadlines[0],
    last = data.runs[0];
  return (
    <View style={{ gap: 12 }}>
      <View style={{ gap: 5 }}>
        <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
          {when.toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric' })}
        </Text>
        <Text style={[TYPE.h1, { color: colors.text }]}>
          Good {hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}
          {name ? ', ' + name : ''}
        </Text>
      </View>
      <Card style={{ padding: 0 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Study dashboard"
          onPress={() => router.push('/learning?page=stats')}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16 }}
        >
          <Ring value={Math.min(100, percent(minutes, data.goal))} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[TYPE.h4, { color: colors.accent }]}>Today’s focus goal</Text>
            <Text style={[TYPE.h1, { color: colors.text, fontVariant: ['tabular-nums'] }]}>
              {minutes} / {data.goal} min
            </Text>
            {(s.streak > 0 || s.tries > 0) && (
              <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
                {s.streak} day streak · {s.tries ? s.accuracy + '% accuracy' : 'Level ' + s.level}
              </Text>
            )}
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </Pressable>
      </Card>
      {last && (
        <Pressable onPress={() => router.push('/learning?page=stats')}>
          <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
            Last session · {last.title} · {formatDuration(last.seconds)} →
          </Text>
        </Pressable>
      )}
      {d && (
        <Pressable onPress={() => router.push('/learning?page=plan')}>
          <Text style={[TYPE.bodyM, { color: colors.focusRing }]}>
            {d.date} · {d.title} →
          </Text>
        </Pressable>
      )}
    </View>
  );
}
export function MiniTimer() {
  const s = useAstewristStore((s) => s.session);
  const pause = useAstewristStore((s) => s.pauseOrResumeSession);
  const { colors } = useAppTheme();
  const router = useRouter();
  if (!s.id || !['active', 'paused', 'alerting'].includes(s.status)) return null;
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
        style={{ flex: 1 }}
        onPress={() => router.navigate(`/active-session/${s.id}` as never)}
      >
        <Text numberOfLines={1} style={[TYPE.h3, { color: colors.text }]}>
          {s.breakSec ? 'Break · ' : ''}
          {formatDuration(s.breakSec || s.blockSec || s.remainingSec)} · {s.config?.title}
        </Text>
      </Pressable>
      <ActionButton
        compact
        variant="secondary"
        label={s.status === 'paused' ? 'Resume' : s.status === 'alerting' ? 'Alert' : 'Pause'}
        onPress={s.status === 'alerting' ? () => router.push('/alerts/session-alert') : pause}
      />
    </View>
  );
}
