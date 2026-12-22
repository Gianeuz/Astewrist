import React, { useMemo, useState } from 'react';
import { DisclosureArrow, DisclosurePanel } from '../components/Disclosure';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Card, HairlineDivider, ListRow, useAppTheme, useT } from '../components/ui';
import { cards } from '../reviewer/decks';
import { useAstewristStore } from '../store/useAstewristStore';
import { TYPE } from '../theme/tokens';
import { FocusGoalOptions, Ring, useBriefClock } from './Dashboard';
import { useJournal } from './Journal';
import { dailyBrief, day, missedReviewStatus, percent, stats, type BriefTask } from './model';

function Checklist({ tasks, fil }: { tasks: BriefTask[]; fil: boolean }) {
  const { colors: c } = useAppTheme();
  const { update } = useJournal();
  const [draft, setDraft] = useState('');
  const placeholder = fil ? 'Magdagdag ng gawain' : 'Add a task';
  const add = () => {
    const title = draft.trim();
    if (!title) return;
    update(() => ({ tasks: [...tasks, { title }] }));
    setDraft('');
  };
  return (
    <Card style={{ gap: 8 }}>
      <Text style={[TYPE.h3, { color: c.text }]}>{fil ? 'Mga gawain' : 'My tasks'}</Text>
      {tasks.map((task, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityLabel={task.title}
            accessibilityState={{ checked: !!task.completedOn }}
            aria-checked={!!task.completedOn}
            onPress={() => update(() => ({
              tasks: tasks.map((item) => item === task
                ? { ...item, completedOn: item.completedOn ? undefined : day() }
                : item),
            }))}
            style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 }}
          >
            <Ionicons name={task.completedOn ? 'checkmark-circle' : 'ellipse-outline'} color={c.accent} size={21} />
            <Text style={[TYPE.bodyM, { flex: 1, color: c.text, textDecorationLine: task.completedOn ? 'line-through' : 'none' }]}>
              {task.title}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={(fil ? 'Alisin ' : 'Remove ') + task.title}
            onPress={() => update(() => ({ tasks: tasks.filter((item) => item !== task) }))}
            style={{ padding: 12 }}
          >
            <Ionicons name="close" color={c.textSecondary} size={20} />
          </Pressable>
        </View>
      ))}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <TextInput
          accessibilityLabel={placeholder}
          placeholder={placeholder}
          placeholderTextColor={c.textMuted}
          value={draft}
          onChangeText={setDraft}
          maxLength={120}
          returnKeyType="done"
          onSubmitEditing={add}
          style={[TYPE.bodyL, { flex: 1, minWidth: 0, minHeight: 44, paddingHorizontal: 12, color: c.text, backgroundColor: c.canvas, borderRadius: 12 }]}
        />
        <Pressable accessibilityRole="button" accessibilityLabel={fil ? 'Idagdag' : 'Add'}
          disabled={!draft.trim()} onPress={add}
          style={{ padding: 10, backgroundColor: c.primarySoft, borderRadius: 12, opacity: draft.trim() ? 1 : 0.55 }}>
          <Ionicons name="add" size={24} color={c.focusRing} />
        </Pressable>
      </View>
    </Card>
  );
}

export function DailyBrief({ fil, go }: { fil: boolean; go: (page: string) => void }) {
  const { data } = useJournal();
  const [goalOpen, setGoalOpen] = useState(false);
  const now = useBriefClock();
  const { colors: c } = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const band = useAstewristStore((s) => s.band);
  const physical = useAstewristStore((s) => !!s.physical);
  const activeElapsedMin = useAstewristStore((s) =>
    ['active', 'paused', 'alerting'].includes(s.session.status)
      ? Math.floor(s.session.elapsedSec / 60)
      : 0,
  );
  const seconds = activeElapsedMin * 60;
  const pool = useMemo(() => [...cards, ...data.custom], [data.custom]);
  const summary = useMemo(() => dailyBrief(data, now, fil), [data, now, fil]);
  const missStatus = useMemo(() => missedReviewStatus(data, pool, now), [data, pool, now]);
  const progress = useMemo(() => stats(data, now), [data, now]);
  const minutes = Math.floor((progress.today + seconds) / 60);
  const left = Math.max(0, data.goal - minutes);
  const yesterday = day(now, -1);
  const previous = Math.floor(data.runs.reduce((total, run) =>
    day(run.at) === yesterday ? total + run.seconds : total, 0) / 60);
  const next = progress.deadlines[0];
  const metrics = [
    { label: fil ? 'Sunod na araw' : 'Day streak', value: progress.streak },
    { label: fil ? 'Katumpakan' : 'Accuracy', value: progress.tries ? `${progress.accuracy}%` : '—' },
    { label: fil ? 'Kabuuang XP' : 'Total XP', value: progress.xp },
  ];
  const date = new Date(now);
  const hour = date.getHours();
  const period = hour < 12 ? (fil ? 'umaga' : 'morning') : hour < 18 ? (fil ? 'hapon' : 'afternoon') : (fil ? 'gabi' : 'evening');
  const row = (icon: keyof typeof Ionicons.glyphMap, title: string, subtitle: string, onPress: () => void) => (
    <ListRow title={title} subtitle={subtitle} showChevron onPress={onPress}
      leading={<Ionicons name={icon} size={21} color={c.focusRing} />} />
  );
  return (
    <>
      <View style={{ gap: 5 }}>
        <Text style={[TYPE.bodyS, { color: c.textSecondary }]}>
          {date.toLocaleDateString(fil ? 'fil-PH' : 'en-PH', { weekday: 'long', month: 'long', day: 'numeric' })}
        </Text>
        <Text accessibilityRole="header" style={[TYPE.h1, { color: c.text }]}>
          {fil ? 'Buod ngayong ' + period : 'Your ' + period + ' insight'}
        </Text>
        {previous > 0 && (
          <Text style={[TYPE.bodyM, { color: c.textSecondary }]}>
            {fil ? `Kahapon, nakapagpokus ka nang ${previous} minuto.`
              : `You logged ${previous} minute${previous === 1 ? '' : 's'} of focus yesterday.`}
          </Text>
        )}
      </View>
      <Card tone="tinted" style={{ gap: 10 }}>
        <View>
          <Pressable accessibilityRole="button"
            accessibilityState={{ expanded: goalOpen }}
            aria-expanded={goalOpen}
            accessibilityHint={fil ? 'Baguhin ang layunin sa pagpokus' : 'Adjust daily focus goal'}
            onPress={() => setGoalOpen((open) => !open)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Ring value={Math.min(100, percent(minutes, data.goal))} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[TYPE.h2, { color: c.text }]}>{minutes} / {data.goal} min</Text>
              <Text style={[TYPE.bodyM, { color: c.textSecondary }]}>
                {left ? (fil ? `${left} min pa sa layunin mo` : `${left} min left to reach your focus goal`)
                  : fil ? 'Naabot mo ang layunin mo!' : 'Focus goal reached!'}
              </Text>
            </View>
            <DisclosureArrow expanded={goalOpen} size={18} color={c.textMuted} />
          </Pressable>
          <DisclosurePanel expanded={goalOpen}>
            <View style={{ paddingTop: 10, gap: 10 }}>
              <Text style={[TYPE.h4, { color: c.text }]}>{fil ? 'Layunin sa pagpokus' : 'Daily focus goal'}</Text>
              <FocusGoalOptions />
            </View>
          </DisclosurePanel>
        </View>
        <HairlineDivider />
        {row('calendar-outline', fil ? 'Iskedyul' : 'Schedule',
          next ? (next.date === summary.today ? (fil ? 'Ngayon' : 'Today') : next.date) + ' · ' + next.title +
            (summary.deadlines.length > 1 ? ' (+' + (summary.deadlines.length - 1) + ')' : '')
            : fil ? 'Walang deadline. Magdagdag sa planner.' : 'No upcoming deadlines. Open your planner.',
          () => go('plan'))}
        <HairlineDivider />
        {row(
          'albums-outline',
          fil ? 'Pagbabalik-aral' : 'Study review',
          missStatus.missedCount > 0
            ? missStatus.dueNowCount > 0
              ? `${missStatus.missedCount} ${tr('progress.missed')} · ${tr('progress.dueNow')}`
              : missStatus.nextDueInMin !== null
                ? `${missStatus.missedCount} ${tr('progress.missed')} · ${tr('progress.reviewInMin')} ${missStatus.nextDueInMin} min`
                : `${missStatus.missedCount} ${tr('progress.missed')}`
            : summary.due
              ? fil
                ? `Balikan ang ${summary.due} card`
                : `${summary.due} card${summary.due === 1 ? '' : 's'} due for review`
              : summary.complete
                ? fil
                  ? 'Tapos na ang hamon'
                  : 'Daily challenge complete'
                : fil
                  ? 'Subukan ang 10 tanong ngayong araw'
                  : 'Try today’s 10-question challenge',
          () =>
            go(
              missStatus.missedCount > 0
                ? 'misses'
                : summary.due
                  ? 'due'
                  : summary.complete
                    ? 'stats'
                    : 'daily',
            ),
        )}
      </Card>
      <Pressable accessibilityRole="button" onPress={() => go('stats')}
        accessibilityHint={fil ? 'Tingnan ang buong istatistika' : 'View detailed study statistics'}>
        <Card style={{ gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="stats-chart-outline" size={19} color={c.focusRing} />
            <Text style={[TYPE.h3, { flex: 1, color: c.text }]}>{fil ? 'Istatistika' : 'Study statistics'}</Text>
            <Ionicons name="chevron-forward" size={18} color={c.textMuted} />
          </View>
          <View style={{ flexDirection: 'row' }}>
            {metrics.map(({ label, value }, i) => (
              <View key={label} style={{ flex: 1, gap: 3, paddingHorizontal: 4,
                borderLeftWidth: i ? 1 : 0, borderLeftColor: c.border }}>
                <Text style={[TYPE.h2, { color: c.text, textAlign: 'center' }]}>{value}</Text>
                <Text style={[TYPE.bodyS, { color: c.textSecondary, textAlign: 'center' }]}>{label}</Text>
              </View>
            ))}
          </View>
        </Card>
      </Pressable>
      <Checklist tasks={summary.tasks} fil={fil} />
      <Card style={{ gap: 8 }}>
        {row('watch-outline', 'Wristband',
          band.connectionState === 'connected'
            ? (physical ? band.name : fil ? 'Simulasyon' : 'Simulated band') + (band.batteryPct == null ? '' : ' · ' + band.batteryPct + '%')
            : fil ? 'Walang koneksyon' : 'Disconnected · Set up alerts',
          () => router.push('/wristband-settings'))}
      </Card>
    </>
  );
}
