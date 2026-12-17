import React, { useState } from 'react';
import { Image, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Picker from 'expo-document-picker';
import * as Photos from 'expo-image-picker';
import { File } from 'expo-file-system';
import {
  ActionButton,
  AppHeader,
  Card,
  ListRow,
  ScreenScrollView,
  SectionHeader,
  useAppTheme,
  formatDuration,
} from '../src/components/ui';
import { TYPE } from '../src/theme/tokens';
import { useAstewristStore } from '../src/store/useAstewristStore';
import { cards, lessons, subjects, shuffled } from '../src/reviewer/decks';
import { AppGuide } from '../src/components/AppGuide';
import { Study } from '../src/reviewer/Study';
import { useJournal } from '../src/learning/Journal';
import { Resume, MiniTimer } from '../src/learning/Dashboard';
import { Tutor } from '../src/learning/Tutor';
import { stats, key, day, dailyCards, percent, imported, coverage } from '../src/learning/model';

const titles: Record<string, string> = {
  tools: 'Study tools',
  exam: 'Mock exam',
  timed: 'Mock exam',
  stats: 'Your progress',
  misses: 'Mistake bank',
  due: 'Due for review',
  bookmarks: 'Bookmarks',
  stars: 'Saved questions',
  daily: 'Daily challenge',
  plan: 'Study plan',
  notes: 'My reviewers',
  custom: 'My reviewer',
  tutor: 'Study tutor',
  profile: 'Edit profile',
  news: 'Notifications',
  tour: 'App guide',
};
export default function Learning() {
  const {
    page = 'tools',
    size,
    resume,
    deck,
    topic,
  } = useLocalSearchParams<Record<string, string>>();
  const router = useRouter();
  const { colors: c } = useAppTheme();
  const { data: j, update } = useJournal();
  const logs = useAstewristStore((s) => s.activityLogs);
  const signed = useAstewristStore((s) => !!s.cloudUserId);
  const profile = useAstewristStore((s) => s.profileName);
  const course = useAstewristStore((s) => s.studentCourse);
  const [name, setName] = useState(page === 'profile' ? j.name || profile : '');
  const [text, setText] = useState(page === 'profile' ? j.course || course : '');
  const [photo, setPhoto] = useState(j.photo);
  const [date, setDate] = useState(day(Date.now(), 1));
  const [subject, setSubject] = useState<string>(subjects[0][0]);
  const [error, setError] = useState('');
  const [removalId, setRemovalId] = useState(0);
  const s = stats(j);
  const pool = [...cards, ...j.custom];
  const misses = pool.filter((x) => j.marks[key(x)]?.last === false);
  const due = pool.filter((x) => j.marks[key(x)]?.due <= Date.now());
  const pinned = lessons.filter((l) => j.stars.includes('lesson:' + l.id));
  const stars = pool.filter((x) => j.stars.includes(key(x)));
  const amount = [20, 50, 100].includes(Number(size)) ? Number(size) : 20;
  const [saved] = useState(() =>
    resume &&
    j.saved?.params.page === page &&
    j.saved.ids.every((id) => pool.some((x) => key(x) === id))
      ? j.saved
      : undefined,
  );
  const [items] = useState(() =>
    saved
      ? saved.ids.map((id) => pool.find((x) => key(x) === id)!)
      : page === 'daily'
        ? dailyCards(day())
        : page === 'misses'
          ? misses
          : page === 'stars'
            ? stars
            : page === 'due'
              ? due
              : page === 'custom'
                ? j.custom.filter((x) => String(x.lecture.id) === deck)
                : page === 'timed'
                  ? shuffled(cards).slice(0, amount)
                  : null,
  );
  const go = (page: string, params: Record<string, string> = {}) =>
    router.push({ pathname: '/learning', params: { page, ...params } });
  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/home'));
  const tx = [TYPE.bodyM, { color: c.text }];
  const sub = [TYPE.bodyS, { color: c.textSecondary }];
  const field = (label: string, value: string, change: (v: string) => void, multi = false) => (
    <View style={{ gap: 6 }}>
      <Text style={sub}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        placeholder={label}
        maxLength={multi ? 50000 : 80}
        multiline={multi}
        onChangeText={change}
        placeholderTextColor={c.textMuted}
        style={{
          fontSize: 16,
          color: c.text,
          padding: 12,
          minHeight: multi ? 130 : 48,
          borderWidth: 1,
          borderColor: c.borderStrong,
          borderRadius: 12,
        }}
      />
    </View>
  );
  const link = (id: string, icon: keyof typeof Ionicons.glyphMap, caption: string) => (
    <ListRow
      key={id}
      title={titles[id]}
      subtitle={caption}
      leading={<Ionicons name={icon} size={21} color={c.focusRing} />}
      showChevron
      onPress={() => go(id)}
    />
  );
  const empty = (msg: string) => (
    <Card style={{ alignItems: 'center', padding: 26, gap: 12 }}>
      <Ionicons name="book-outline" size={46} color={c.focusRing} />
      <Text style={tx}>{msg}</Text>
      <ActionButton label="Browse lessons" onPress={() => router.push('/reviewer')} />
    </Card>
  );
  const addDate = () => {
    if (
      !name.trim() ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date ||
      date < day()
    ) {
      setError('Enter a title and a valid date today or later.');
      return;
    }
    update((old) => ({
      deadlines: [...old.deadlines, { date, course: subject, title: name.trim() }],
    }));
    setName('');
    setError('');
  };
  const upload = async () => {
    try {
      const r = await Picker.getDocumentAsync({
        type: ['text/plain', 'text/tab-separated-values', 'text/csv'],
        copyToCacheDirectory: true,
      });
      if (r.canceled) return;
      const f = r.assets[0];
      if ((f.size ?? 0) > 150000) throw Error();
      const value = f.file ? await f.file.text() : await new File(f.uri).text();
      if (value.length > 50000) throw Error();
      setText(value);
      setName(f.name);
      setError('');
    } catch {
      setError('Choose a UTF-8 text file under 50,000 characters.');
    }
  };
  const pickPhoto = async () => {
    try {
      const r = await Photos.launchImageLibraryAsync({
        base64: true,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
        mediaTypes: ['images'],
      });
      if (r.canceled) return;
      const a = r.assets[0];
      if (!a.base64 || a.base64.length > 650000) throw Error();
      const mime = Platform.OS === 'web' ? a.mimeType : 'image/jpeg';
      if (!mime || !['image/jpeg', 'image/png', 'image/webp'].includes(mime)) throw Error();
      setPhoto('data:' + mime + ';base64,' + a.base64);
      setError('');
    } catch {
      setError('Select a smaller JPEG, PNG or WebP photo under 450 KB.');
    }
  };
  const max = Math.max(1, ...Object.values(s.days));
  return (
    <View style={{ flex: 1, backgroundColor: c.canvas }}>
      <AppHeader showBack onBack={back} title={titles[page] || titles.tools} hideBell />
      <MiniTimer />
      {items?.length ? (
        <Study
          scope={lessons}
          items={items}
          saved={saved}
          label={
            page === 'timed'
              ? amount + '-item mock exam'
              : page === 'custom'
                ? items[0].lecture.title
                : titles[page]
          }
          daily={page === 'daily'}
          minutes={page === 'timed' ? amount : undefined}
          mode={page === 'daily' || page === 'timed' ? 'quiz' : 'cards'}
          onBack={back}
        />
      ) : (
        <ScreenScrollView bottomSafeArea contentContainerStyle={{ gap: 14, padding: 16 }}>
          {!!error && (
            <Text accessibilityRole="alert" style={{ color: c.dangerText }}>
              {error}
            </Text>
          )}
          {items &&
            empty(
              page === 'misses'
                ? 'No missed questions yet.'
                : page === 'stars'
                  ? 'Tap Save on a question to keep it here.'
                  : 'Nothing due right now.',
            )}
          {page === 'bookmarks' && (
            <>
              {stars.length > 0 && (
                <Card>{link('stars', 'bookmark-outline', stars.length + ' saved')}</Card>
              )}
              {pinned.map((l) => (
                <Card key={l.id}>
                  <ListRow
                    title={l.title}
                    subtitle={l.source.code + ' · Lesson ' + l.number}
                    showChevron
                    onPress={() =>
                      router.push({
                        pathname: '/reviewer',
                        params: { course: l.source.code, lesson: String(l.id) },
                      })
                    }
                  />
                </Card>
              ))}
              {!stars.length &&
                !pinned.length &&
                empty('Save a lesson or question to find it here.')}
            </>
          )}
          {page === 'tools' && (
            <>
              <Resume />
              <Card tone="tinted" style={{ gap: 10 }}>
                <Text style={[TYPE.h3, { color: c.text }]}>
                  Level {s.level} · {s.xp} XP
                </Text>
                <Text style={sub}>
                  {signed
                    ? 'Saved to this device for your account.'
                    : 'Guest activity is temporary. Sign in to save progress.'}{' '}
                  Starting a new activity replaces your resume point.
                </Text>
                <ActionButton
                  label={
                    j.daily === day()
                      ? 'Daily challenge · Completed'
                      : 'Daily challenge · 10 questions'
                  }
                  disabled={j.daily === day()}
                  onPress={() => go('daily')}
                />
              </Card>
              <Card>
                {link('exam', 'timer-outline', '20, 50 or 100 questions')}
                {link('misses', 'refresh-outline', misses.length + ' to revisit')}
                {link('due', 'calendar-outline', due.length + ' due now')}
                {link(
                  'bookmarks',
                  'bookmark-outline',
                  stars.length + ' questions · ' + pinned.length + ' lessons',
                )}
              </Card>
              <Card>
                {link('plan', 'list-outline', 'Goals, deadlines and recommended lessons')}
                {link('stats', 'stats-chart-outline', 'Scores, badges and weekly activity')}
                {link('notes', 'document-text-outline', 'Import your own study cards')}
                {link('tutor', 'bulb-outline', 'Ask about a topic')}
                {link('tour', 'compass-outline', 'How to use Astewrist')}
              </Card>
            </>
          )}
          {page === 'exam' && (
            <>
              <ActionButton label="Build a custom exam" icon="options-outline" onPress={() => router.push('/exam')} />
              <Text style={tx}>
                Mixed questions from all seven subjects. One minute per question. The clock keeps
                running if you leave. Unanswered questions count as missed when time runs out.
              </Text>
              {[20, 50, 100].map((n) => (
                <ActionButton
                  key={n}
                  label={n + ' questions · ' + n + ' min'}
                  onPress={() => go('timed', { size: String(n) })}
                />
              ))}
            </>
          )}
          {page === 'stats' && (
            <>
              <Card tone="tinted" style={{ gap: 10 }}>
                <Text style={[TYPE.h2, { color: c.text }]}>
                  Level {s.level} · {s.xp} XP
                </Text>
                <Text style={tx}>
                  {s.streak} day streak · {s.right}/{s.tries} correct or recalled
                </Text>
                <Text style={sub}>
                  {250 - (s.xp % 250)} XP to next level · 2 XP per attempt, 8 extra for success, 1
                  per focus minute
                </Text>
                <Text style={tx}>
                  Best score ·{' '}
                  {j.results.length
                    ? Math.max(...j.results.map((r) => percent(r.right, r.total))) + '%'
                    : '—'}
                </Text>
                <Text style={sub}>
                  Longest session · {formatDuration(Math.max(0, ...j.runs.map((r) => r.seconds)))}
                </Text>
              </Card>
              <SectionHeader title="Last seven days" />
              <View style={{ flexDirection: 'row', gap: 5 }}>
                {Array.from({ length: 7 }, (_, i) => day(Date.now(), i - 6)).map((d) => (
                  <View key={d} style={{ flex: 1, gap: 5, alignItems: 'center' }}>
                    <View
                      style={{
                        width: '100%',
                        height: 38,
                        borderRadius: 10,
                        backgroundColor: c.primary,
                        opacity: 0.1 + (0.9 * (s.days[d] || 0)) / max,
                      }}
                    />
                    <Text style={sub}>{d.slice(5)}</Text>
                    <Text style={sub}>{s.days[d] || 0}</Text>
                  </View>
                ))}
              </View>
              <Text style={sub}>Questions answered + focus minutes</Text>
              <SectionHeader title="Achievements" />
              {(
                [
                  ['First step', s.tries >= 1],
                  ['Century · 100 answers', s.tries >= 100],
                  ['Seven-day streak', s.streak >= 7],
                  ['Perfect ten', j.results.some((r) => r.total >= 10 && r.total === r.right)],
                  ['Focus hour', j.runs.some((r) => r.seconds >= 3600)],
                ] as const
              ).map(([badge, ok]) => (
                <Text style={[TYPE.bodyM, { color: ok ? c.successText : c.textMuted }]} key={badge}>
                  {ok ? '★' : '☆'} {badge}
                </Text>
              ))}
              <SectionHeader title="Subject mastery" />
              {subjects.map(([code]) => {
                const list = cards.filter((x) => x.lecture.code === code);
                const value = percent(
                  list.filter((x) => j.marks[key(x)]?.last).length,
                  list.length,
                );
                return (
                  <Pressable
                    key={code}
                    onPress={() => router.push({ pathname: '/reviewer', params: { course: code } })}
                    style={{ gap: 7 }}
                  >
                    <Text style={tx}>
                      {code} · {value}% mastered · {coverage(j, list)}% seen
                    </Text>
                    <View style={{ height: 6, borderRadius: 5, backgroundColor: c.surfaceMuted }}>
                      <View
                        style={{
                          height: 6,
                          width: (value + '%') as `${number}%`,
                          backgroundColor: c.primary,
                          borderRadius: 5,
                        }}
                      />
                    </View>
                  </Pressable>
                );
              })}
              <SectionHeader title="Recent scores" />
              {!j.results.length && (
                <Text style={sub}>Complete an activity to see your score.</Text>
              )}
              {j.results.slice(0, 30).map((r, i) => (
                <Text key={i} style={tx}>
                  {day(r.at)} · {r.label} · {r.right}/{r.total} ({percent(r.right, r.total)}%)
                </Text>
              ))}
              <SectionHeader title="Session summaries" />
              {j.runs.slice(0, 20).map((r) => (
                <Text key={r.id} style={tx}>
                  {day(r.at)} · {r.title} · {formatDuration(r.seconds)} ·{' '}
                  {r.completed ? 'Complete' : 'Ended early'}
                </Text>
              ))}
            </>
          )}
          {page === 'plan' && (
            <>
              <SectionHeader title="Daily focus goal" />
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {[30, 60, 90, 120].map((goal) => (
                  <ActionButton
                    style={{ flex: 1 }}
                    compact
                    variant={j.goal === goal ? 'primary' : 'secondary'}
                    key={goal}
                    label={goal + 'm'}
                    onPress={() => update(() => ({ goal }))}
                  />
                ))}
              </View>
              <SectionHeader title="Recommended next" />
              <Text style={sub}>Based on upcoming exams, due cards and missed questions.</Text>
              {s.topics.slice(0, 3).map(({ l, deadline, score, seen }) => (
                <Card key={l.id}>
                  <ListRow
                    title={l.title}
                    subtitle={
                      l.source.code +
                      ' · ' +
                      (seen ? score + '% recalled' : 'Unseen') +
                      (deadline ? ' · ' + deadline.date : '')
                    }
                    showChevron
                    onPress={() =>
                      router.push({
                        pathname: '/reviewer',
                        params: { course: l.source.code, lesson: String(l.id) },
                      })
                    }
                  />
                </Card>
              ))}
              <SectionHeader title="Needs practice" />
              {s.topics.filter((x) => x.seen && x.score < 75).length === 0 && (
                <Text style={sub}>Lessons below 75% recall will appear here.</Text>
              )}
              {s.topics
                .filter((x) => x.seen && x.score < 75)
                .map(({ l, score }) => (
                  <ListRow
                    key={l.id}
                    title={l.title}
                    subtitle={l.source.code + ' · ' + score + '%'}
                    showChevron
                    onPress={() =>
                      router.push({
                        pathname: '/reviewer',
                        params: { course: l.source.code, lesson: String(l.id) },
                      })
                    }
                  />
                ))}
              <SectionHeader title="Exam calendar" />
              {[...j.deadlines]
                .sort((a, b) => a.date.localeCompare(b.date))
                .map((d, i) => (
                  <Card key={i} style={{ gap: 6 }}>
                    <Text style={tx}>
                      {d.title} · {d.course}
                    </Text>
                    <Text style={sub}>
                      {d.date} ·{' '}
                      {d.date === day()
                        ? 'Today'
                        : d.date < day()
                          ? 'Past'
                          : (Date.parse(d.date) - Date.parse(day())) / 86400000 + ' days left'}
                    </Text>
                    <ActionButton
                      compact
                      variant="secondary"
                      label="Remove"
                      onPress={() =>
                        update((old) => ({ deadlines: old.deadlines.filter((v) => v !== d) }))
                      }
                    />
                  </Card>
                ))}
              {field('Exam or deadline', name, setName)}
              {field('Date (YYYY-MM-DD)', date, setDate)}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {subjects.map(([v]) => (
                  <ActionButton
                    compact
                    key={v}
                    variant={subject === v ? 'primary' : 'secondary'}
                    label={v}
                    onPress={() => setSubject(v)}
                  />
                ))}
              </View>
              <ActionButton label="Add deadline" onPress={addDate} />
            </>
          )}
          {page === 'notes' && (
            <>
              <Text style={tx}>
                One card per line. Separate the question, answer and optional explanation with | or
                a tab. Your files stay on this device.
              </Text>
              <Card>
                <Text selectable style={sub}>
                  What does FIFO mean? | First in, first out | A queue serves earlier arrivals
                  first.
                </Text>
              </Card>
              <ActionButton
                variant="secondary"
                label="Import TXT or TSV"
                onPress={() => void upload()}
              />
              {field('Reviewer title', name, setName)}
              {field('Question | Answer | Explanation', text, setText, true)}
              <ActionButton
                disabled={!name.trim() || !text.trim()}
                label="Save reviewer"
                onPress={() => {
                  try {
                    const batch = imported(text, name.trim(), -Date.now());
                    if (j.custom.length + batch.length > 500)
                      throw Error('This device can hold 500 custom cards. Remove a deck first.');
                    update((old) => ({ custom: [...old.custom, ...batch] }));
                    setName('');
                    setText('');
                    setError('');
                  } catch (e) {
                    setError((e as Error).message);
                  }
                }}
              />
              {[...new Set(j.custom.map((x) => x.lecture.id))].map((id) => {
                const group = j.custom.filter((x) => x.lecture.id === id);
                return (
                  <Card key={id} style={{ gap: 8 }}>
                    <Text style={tx}>
                      {group[0].lecture.title} · {group.length}
                    </Text>
                    <ActionButton
                      label="Study deck"
                      onPress={() => go('custom', { deck: String(id) })}
                    />
                    <ActionButton
                      label={removalId === id ? 'Confirm removal' : 'Remove deck'}
                      variant="ghost"
                      compact
                      onPress={() => {
                        if (removalId !== id) {
                          setRemovalId(id);
                          return;
                        }
                        update((old) => ({
                          custom: old.custom.filter((x) => x.lecture.id !== id),
                          saved: old.saved?.ids.some((k) => k.startsWith(id + '|'))
                            ? undefined
                            : old.saved,
                          stars: old.stars.filter((k) => !k.startsWith(id + '|')),
                          marks: Object.fromEntries(
                            Object.entries(old.marks).filter(([k]) => !k.startsWith(id + '|')),
                          ),
                        }));
                        setRemovalId(0);
                      }}
                    />
                  </Card>
                );
              })}
            </>
          )}
          {page === 'tutor' && <Tutor topic={topic || ''} items={pool} />}
          {page === 'profile' && signed && (
            <>
              <Text style={sub}>Your photo and profile edits are saved on this device.</Text>
              {!!photo && (
                <Image
                  source={{ uri: photo }}
                  style={{ width: 96, height: 96, borderRadius: 30, alignSelf: 'center' }}
                />
              )}
              <ActionButton
                variant="secondary"
                label="Choose photo"
                onPress={() => void pickPhoto()}
              />
              {!!photo && (
                <ActionButton label="Remove photo" variant="ghost" onPress={() => setPhoto('')} />
              )}
              {field('Display name', name, setName)}
              {field('Program and year', text, setText)}
              <ActionButton
                label="Save profile"
                disabled={!name.trim()}
                onPress={() => {
                  update(() => ({ name: name.trim(), course: text.trim(), photo }));
                  back();
                }}
              />
            </>
          )}
          {page === 'news' && (
            <>
              <ActionButton
                label="Mark all as read"
                variant="secondary"
                onPress={() => update(() => ({ readAt: Date.now() }))}
              />
              {s.deadlines.map((d, i) => (
                <ListRow
                  key={i}
                  title={d.title}
                  subtitle={d.date + ' · ' + d.course}
                  showChevron
                  onPress={() => go('plan')}
                />
              ))}
              {!!due.length && link('due', 'book-outline', due.length + ' ready for review')}
              {!logs.length && !s.deadlines.length && !due.length && empty('You’re all caught up.')}
              {logs.map((log) => (
                <Card key={log.id} style={{ gap: 4 }}>
                  <Text
                    style={[TYPE.h3, { color: log.createdAtMs > j.readAt ? c.focusRing : c.text }]}
                  >
                    {log.createdAtMs > j.readAt ? '● ' : ''}
                    {log.title}
                  </Text>
                  <Text style={sub}>
                    {log.subtitle} · {new Date(log.createdAtMs).toLocaleString()}
                  </Text>
                </Card>
              ))}
            </>
          )}
          {page === 'tour' && <AppGuide setup={deck === 'intro'} onBack={back} />}
        </ScreenScrollView>
      )}
    </View>
  );
}
