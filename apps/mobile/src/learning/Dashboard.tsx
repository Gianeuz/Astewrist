import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View, AccessibilityInfo, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { webDataSet } from '../theme/responsive';
import Svg, { Circle } from 'react-native-svg';
import { ActionButton, Card, useAppTheme, formatDuration } from '../components/ui';
import { useAstewristStore } from '../store/useAstewristStore';
import { TYPE } from '../theme/tokens';
import { useJournal } from './Journal';
import { stats, day, percent } from './model';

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

export function Dashboard() {
  const { data } = useJournal();
  const { colors } = useAppTheme();
  const router = useRouter();
  const profile = useAstewristStore((s) => s.profileName);
  const seconds = useAstewristStore((s) =>
    ['active', 'paused', 'alerting'].includes(s.session.status) ? s.session.elapsedSec : 0,
  );
  const s = stats(data);
  const when = new Date(),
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
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Study dashboard"
        onPress={() => router.push('/learning?page=stats')}
      >
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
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
        </Card>
      </Pressable>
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
            {d.date === day() ? 'Today' : d.date} · {d.title} →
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
