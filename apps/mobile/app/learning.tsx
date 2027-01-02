import { ReviewerGate } from '../src/reviewer/ReviewerAccess';
import React, { useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { Image, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Picker from 'expo-document-picker';
import * as Photos from 'expo-image-picker';
import { File } from 'expo-file-system';
import { AppIcon, type AppIconName } from '../src/components/icons';
import {
  ActionButton,
  AppHeader,
  Card,
  HairlineDivider,
  ListRow,
  ProgressBar,
  ScreenScrollView,
  SectionHeader,
  StatusPill,
  useAppTheme,
  useT,
  formatDuration,
} from '../src/components/ui';
import { nativePressStyle } from '../src/theme/responsive';
import { TYPE } from '../src/theme/tokens';
import { selectTopAlert, useAstewristStore } from '../src/store/useAstewristStore';
import { cards, lessons, subjects } from '../src/reviewer/decks';
import { MockExam, mockQuestions, mockScope } from '../src/learning/MockExam';
import { DailyBrief } from '../src/learning/DailyBrief';
import { AppGuide } from '../src/components/AppGuide';
import { Study } from '../src/reviewer/Study';
import { restoreCards } from '../src/learning/journalCore';
import { useInitialJournal, useJournalSelector, useJournalUpdate } from '../src/learning/Journal';
import { StudySyncStatus } from '../src/learning/StudySyncUI';
import { MiniTimer } from '../src/learning/MiniTimer';
import { Resume, FocusGoalOptions } from '../src/learning/Dashboard';
import { Tutor } from '../src/learning/Tutor';
import { stats, summaryStats, key, day, dailyCards, percent, imported, coverage } from '../src/learning/model';

const MAX_AVATAR_DIM = 512;
const MAX_AVATAR_BASE64 = 650_000;
const ALLOWED_AVATAR_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function inferAvatarMime(asset: Photos.ImagePickerAsset): string | null {
  if (asset.mimeType && ALLOWED_AVATAR_MIMES.has(asset.mimeType)) {
    return asset.mimeType;
  }
  const uri = asset.uri?.toLowerCase().split('?')[0] ?? '';
  if (uri.endsWith('.png')) return 'image/png';
  if (uri.endsWith('.webp')) return 'image/webp';
  if (uri.endsWith('.jpg') || uri.endsWith('.jpeg')) return 'image/jpeg';
  return Platform.OS === 'web' ? null : 'image/jpeg';
}

async function resizeWebAvatar(dataUri: string, preferredMime: string): Promise<string | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      const srcW = img.naturalWidth || img.width;
      const srcH = img.naturalHeight || img.height;
      if (!srcW || !srcH) {
        resolve(null);
        return;
      }
      const scale = Math.min(1, MAX_AVATAR_DIM / Math.max(srcW, srcH));
      const rawBase64 = dataUri.slice(dataUri.indexOf(',') + 1);
      // Preserve untouched lossless bytes when already <= 512px and under the storage cap.
      if (scale === 1 && rawBase64.length <= MAX_AVATAR_BASE64) {
        resolve(dataUri);
        return;
      }
      const targetW = Math.max(1, Math.round(srcW * scale));
      const targetH = Math.max(1, Math.round(srcH * scale));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawBase64.length <= MAX_AVATAR_BASE64 ? dataUri : null);
        return;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const candidates: Array<[string, number | undefined]> =
        preferredMime === 'image/png'
          ? [
              ['image/png', undefined],
              ['image/webp', 0.92],
              ['image/jpeg', 0.92],
              ['image/jpeg', 0.84],
            ]
          : preferredMime === 'image/webp'
            ? [
                ['image/webp', 0.92],
                ['image/jpeg', 0.92],
                ['image/jpeg', 0.84],
              ]
            : [
                ['image/jpeg', 0.92],
                ['image/jpeg', 0.84],
                ['image/jpeg', 0.75],
              ];

      for (const [mime, quality] of candidates) {
        const encoded =
          quality === undefined ? canvas.toDataURL(mime) : canvas.toDataURL(mime, quality);
        const comma = encoded.indexOf(',');
        if (comma < 0) continue;
        const header = encoded.slice(0, comma);
        if (!/^data:(image\/(?:jpeg|png|webp));base64$/i.test(header)) continue;
        const payload = encoded.slice(comma + 1);
        if (payload.length <= MAX_AVATAR_BASE64) {
          resolve(encoded);
          return;
        }
      }
      resolve(null);
    };
    img.onerror = () => resolve(null);
    img.src = dataUri;
  });
}

const titles: Record<string, string> = {
  brief: 'Daily Insight',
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
  const { page } = useLocalSearchParams<{ page?: string }>();
  if (page && ['brief', 'profile', 'news', 'tour'].includes(page)) {
    return <LearningContent key={page} />;
  }
  return <ReviewerGate><LearningContent /></ReviewerGate>;
}

function LearningContent() {
  const {
    page: requestedPage = 'tools',
    size,
    examSubject,
    examLesson,
    resume,
    deck,
    topic,
  } = useLocalSearchParams<Record<string, string>>();
  const page = Object.hasOwn(titles, requestedPage) ? requestedPage : 'tools';
  const router = useRouter();
  const { colors: c, mode } = useAppTheme();
  const tr = useT();
  const update = useJournalUpdate();
  const j = useJournalSelector(useShallow(({ saved, examAttempt, ...study }) => study));
  const fil = useAstewristStore((s) => s.locale === 'fil');
  const logs = useAstewristStore((s) => s.activityLogs);
  const topAlert = useAstewristStore(selectTopAlert);
  const configured = useAstewristStore((s) => s.cloudConfigured);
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
  const now = Date.now();
  const dayStart = new Date(now).setHours(0, 0, 0, 0);
  const s = useMemo(
    () => ['tools', 'stats', 'news'].includes(page) ? summaryStats(j, dayStart) : null,
    [page, j.marks, j.runs, j.days, j.deadlines, dayStart],
  );
  const topics = page === 'plan' ? stats(j, now).topics : [];
  const pool = useMemo(() => cards.concat(j.custom), [j.custom]);
  const misses = useMemo(() => page === 'tools' || page === 'misses'
    ? pool.filter((x) => j.marks[key(x)]?.last === false) : [], [pool, j.marks, page]);
  const due = ['tools', 'news', 'due'].includes(page)
    ? pool.filter((x) => j.marks[key(x)]?.due <= now) : [];
  const { pinned, stars } = useMemo(() => {
    if (!['tools', 'bookmarks', 'stars'].includes(page)) return { pinned: [], stars: [] };
    const savedKeys = new Set(j.stars);
    return {
      pinned: lessons.filter((l) => savedKeys.has('lesson:' + l.id)),
      stars: pool.filter((x) => savedKeys.has(key(x))),
    };
  }, [page, pool, j.stars]);
  const exam = useMemo(
    () => page === 'timed' ? mockScope(examSubject, examLesson) : undefined,
    [page, examSubject, examLesson],
  );
  const { saved, items } = useInitialJournal(({ saved }) => {
    if (['brief', 'profile', 'news', 'tour'].includes(page)) return { items: null };
    if (resume && saved?.params.page === page &&
        (page !== 'timed' ||
          (saved.params.examSubject === examSubject && saved.params.examLesson === examLesson))) {
      const restored = restoreCards(pool, saved.ids);
      if (restored) return { saved, items: restored };
    }
    switch (page) {
      case 'daily': return { items: dailyCards(day(now)) };
      case 'misses': return { items: misses };
      case 'stars': return { items: stars };
      case 'due': return { items: due };
      case 'custom': return { items: j.custom.filter((x) => String(x.lecture.id) === deck) };
      default: return { items: exam ? mockQuestions(exam, size) : null };
    }
  });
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
        onChangeText={(value) => {
          setError('');
          change(value);
        }}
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
  const link = (id: string, icon: AppIconName, caption: string) => (
    <ListRow
      key={id}
      title={titles[id]}
      subtitle={caption}
      leading={<AppIcon name={icon} size={21} color={c.focusRing} />}
      showChevron
      onPress={() => go(id)}
    />
  );
  const empty = (msg: string) => (
    <Card style={{ alignItems: 'center', padding: 26, gap: 12 }}>
      <AppIcon name="book-outline" size={46} color={c.focusRing} />
      <Text style={tx}>{msg}</Text>
      <ActionButton label="Browse lessons" onPress={() => router.navigate('/(tabs)/study')} />
    </Card>
  );
  const formError = error ? (
    <Text accessibilityRole="alert" style={[TYPE.bodyS, { color: c.dangerText }]}>
      {error}
    </Text>
  ) : null;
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
        quality: 0.92,
        mediaTypes: ['images'],
      });
      if (r.canceled) return;
      const a = r.assets[0];
      const mime = inferAvatarMime(a);
      if (!a.base64 || !mime || !ALLOWED_AVATAR_MIMES.has(mime)) throw Error();
      const rawUri = 'data:' + mime + ';base64,' + a.base64;
      if (Platform.OS === 'web') {
        const optimized = await resizeWebAvatar(rawUri, mime);
        if (!optimized) throw Error();
        setPhoto(optimized);
      } else {
        if (a.base64.length > MAX_AVATAR_BASE64) throw Error();
        setPhoto(rawUri);
      }
      setError('');
    } catch {
      setError('Select a smaller JPEG, PNG or WebP photo under 450 KB.');
    }
  };
  const max = page === 'stats' && s ? Math.max(1, ...Object.values(s.days)) : 1;
  const alertLogs = logs
    .filter(
      (l) =>
        l.category === 'alerts' || l.severity === 'warning' || l.severity === 'critical',
    )
    .slice(0, 10);
  const achievements = page === 'stats' && s ? [
    ['First step', 'Complete your first review prompt', s.tries >= 1],
    ['Century · 100 answers', 'Answer 100 review questions', s.tries >= 100],
    ['Seven-day streak', 'Study or focus for 7 days in a row', s.streak >= 7],
    [
      'Perfect ten',
      'Score 100% on a 10+ question set',
      j.results.some((r) => r.total >= 10 && r.total === r.right),
    ],
    ['Focus hour', 'Complete a 60-minute focus session', j.runs.some((r) => r.seconds >= 3600)],
  ] as const : [];
  return (
    <View style={{ flex: 1, backgroundColor: c.canvas }}>
      <AppHeader
        showBack
        onBack={back}
        title={page === 'brief' ? (fil ? 'Buod ng araw' : 'Daily Insight') : titles[page] || titles.tools}
        hideBell={page !== 'brief'}
      />
      <MiniTimer />
      {items?.length ? (
        <Study
          scope={exam?.scope ?? lessons}
          items={items}
          saved={saved}
          label={
            exam
              ? 'Mock exam · ' + exam.label
              : page === 'custom'
                ? items[0].lecture.title
                : titles[page]
          }
          daily={page === 'daily'}
          minutes={exam ? items.length : undefined}
          mode={page === 'daily' || page === 'timed' ? 'quiz' : 'cards'}
          onBack={back}
        />
      ) : (
        <ScreenScrollView bottomSafeArea contentContainerStyle={{ gap: 14, padding: 16 }}>
          {items && !exam &&
            empty(
              page === 'misses'
                ? 'No missed questions yet.'
                : page === 'stars'
                  ? 'Tap Save on a question to keep it here.'
                  : page === 'custom'
                    ? 'This reviewer is no longer available on this device.'
                    : 'Nothing due right now.',
            )}
          {page === 'brief' && <DailyBrief fil={fil} go={go} />}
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
          {page === 'tools' && s && (
            <>
              <Resume />
              <Card tone="tinted" style={{ gap: 10 }}>
                <Text style={[TYPE.h3, { color: c.text }]}>
                  Level {s.level} · {s.xp} XP
                </Text>
                {signed ? <StudySyncStatus compact /> : !configured ? (
                  <Text style={sub}>{tr('auth.guestNote')}</Text>
                ) : (
                  <Text style={sub}>{fil
                    ? 'Pansamantala ang aktibidad ng bisita. Mag-sign in para ma-save ang progreso.'
                    : 'Guest activity is temporary. Sign in to save progress.'}</Text>
                )}
                <Text style={sub}>{fil
                  ? 'Papalitan ng bagong aktibidad ang huli mong tinigilan.'
                  : 'Starting a new activity replaces your resume point.'}</Text>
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
                {link('exam', 'timer-outline', 'Mix subjects or focus on one subject or lesson')}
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
          {(page === 'exam' || exam) && <MockExam />}
          {page === 'stats' && s && (
            <>
              <Card tone="tinted" style={{ gap: 10 }}>
                <Text style={[TYPE.h2, { color: c.text }]}>
                  Level {s.level} · {s.xp} XP
                </Text>
                <ProgressBar value={percent(s.xp % 250, 250)} />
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
              <Card style={{ gap: 10 }}>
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
              </Card>
              <SectionHeader title="Achievements" />
              <Card style={{ paddingVertical: 4, paddingHorizontal: 14 }}>
                {achievements.map(([badge, desc, ok], i) => (
                  <React.Fragment key={badge}>
                    {i > 0 && <HairlineDivider inset={48} />}
                    <ListRow
                      title={badge}
                      subtitle={desc}
                      leading={
                        <View
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: 10,
                            backgroundColor: ok ? c.successBg : c.surfaceMuted,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <AppIcon
                            name={ok ? 'star' : 'star-outline'}
                            size={18}
                            color={ok ? c.successText : c.textMuted}
                          />
                        </View>
                      }
                      trailing={
                        <StatusPill
                          label={ok ? 'Earned' : 'Locked'}
                          variant={ok ? 'success' : 'neutral'}
                        />
                      }
                    />
                  </React.Fragment>
                ))}
              </Card>
              <SectionHeader title="Subject mastery" />
              <Card style={{ paddingVertical: 4, paddingHorizontal: 14 }}>
                {subjects.map(([code, subjectName], i) => {
                  const list = cards.filter((x) => x.lecture.code === code);
                  const value = percent(
                    list.filter((x) => j.marks[key(x)]?.last).length,
                    list.length,
                  );
                  const seenPct = coverage(j, list);
                  return (
                    <React.Fragment key={code}>
                      {i > 0 && <HairlineDivider />}
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${code} ${subjectName}`}
                        onPress={() =>
                          router.push({ pathname: '/reviewer', params: { course: code } })
                        }
                        style={({ pressed }) => [
                          { paddingVertical: 12, gap: 7 },
                          nativePressStyle(pressed),
                        ]}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <View style={{ flex: 1, gap: 2 }}>
                            <Text style={[TYPE.h4, { color: c.text }]}>{code}</Text>
                            <Text style={sub}>
                              {value}% mastered · {seenPct}% seen
                            </Text>
                          </View>
                          <AppIcon name="chevron-forward" size={16} color={c.textMuted} />
                        </View>
                        <ProgressBar value={value} />
                      </Pressable>
                    </React.Fragment>
                  );
                })}
              </Card>
              <SectionHeader title="Recent scores" />
              {!j.results.length ? (
                <Card>
                  <Text style={sub}>Complete an activity to see your score.</Text>
                </Card>
              ) : (
                <Card style={{ paddingVertical: 4, paddingHorizontal: 14 }}>
                  {j.results.slice(0, 30).map((r, i) => {
                    const scorePct = percent(r.right, r.total);
                    return (
                      <React.Fragment key={`${r.at}-${i}`}>
                        {i > 0 && <HairlineDivider />}
                        <ListRow
                          title={r.label}
                          subtitle={`${day(r.at)} · ${r.right}/${r.total} correct`}
                          trailing={
                            <StatusPill
                              label={`${scorePct}%`}
                              variant={
                                scorePct >= 75
                                  ? 'success'
                                  : scorePct >= 50
                                    ? 'warning'
                                    : 'neutral'
                              }
                            />
                          }
                        />
                      </React.Fragment>
                    );
                  })}
                </Card>
              )}
              <SectionHeader title="Session summaries" />
              {!j.runs.length ? (
                <Card>
                  <Text style={sub}>Finish a focus session to see summaries here.</Text>
                </Card>
              ) : (
                <Card style={{ paddingVertical: 4, paddingHorizontal: 14 }}>
                  {j.runs.slice(0, 20).map((r, i) => (
                    <React.Fragment key={r.id}>
                      {i > 0 && <HairlineDivider />}
                      <ListRow
                        title={r.title}
                        subtitle={`${day(r.at)} · ${formatDuration(r.seconds)}`}
                        trailing={
                          <StatusPill
                            label={r.completed ? 'Complete' : 'Ended early'}
                            variant={r.completed ? 'success' : 'neutral'}
                          />
                        }
                      />
                    </React.Fragment>
                  ))}
                </Card>
              )}
            </>
          )}
          {page === 'plan' && (
            <>
              <SectionHeader title="Daily focus goal" />
              <FocusGoalOptions />
              <SectionHeader title="Recommended next" />
              <Text style={sub}>Based on upcoming exams, due cards and missed questions.</Text>
              {topics.slice(0, 3).map(({ l, deadline, score, seen }) => (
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
              {topics.filter((x) => x.seen && x.score < 75).length === 0 && (
                <Text style={sub}>Lessons below 75% recall will appear here.</Text>
              )}
              {topics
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
              {formError}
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
              {formError || ((!name.trim() || !text.trim()) && (
                <Text style={sub}>Enter a title and at least one question and answer to save.</Text>
              ))}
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
          {page === 'profile' && !signed && (
            <Card style={{ gap: 10 }}>
              <Text style={tx}>{tr(configured ? 'auth.description' : 'auth.unavailable')}</Text>
              {configured && <ActionButton label={tr('auth.login')} onPress={() => router.push('/login')} />}
            </Card>
          )}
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
              {formError}
              {field('Display name', name, setName)}
              {field('Program and year', text, setText)}
              {!name.trim() && <Text style={sub}>Enter a display name to save your profile.</Text>}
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
          {page === 'news' && s && (
            <>
              <Text style={sub}>{tr('news.inboxSub')}</Text>
              <ActionButton
                label="Mark all as read"
                variant="secondary"
                compact
                onPress={() => update(() => ({ readAt: Date.now() }))}
              />
              {topAlert && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={topAlert.title}
                  onPress={() =>
                    router.push(
                      topAlert.sourceType === 'safety_net'
                        ? '/alerts/safety-net'
                        : '/alerts/session-alert',
                    )
                  }
                  style={({ pressed }) => nativePressStyle(pressed)}
                >
                  <Card
                    tone={topAlert.sourceType === 'safety_net' ? 'danger' : 'warm'}
                    style={{ gap: 6 }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <AppIcon
                        name={
                          topAlert.sourceType === 'safety_net'
                            ? 'shield-outline'
                            : 'notifications'
                        }
                        size={18}
                        color={
                          topAlert.sourceType === 'safety_net'
                            ? c.dangerText
                            : c.warningText
                        }
                      />
                      <Text
                        style={[
                          TYPE.h3,
                          {
                            flex: 1,
                            color:
                              topAlert.sourceType === 'safety_net'
                                ? c.dangerText
                                : c.warningText,
                          },
                        ]}
                      >
                        {topAlert.title}
                      </Text>
                      <StatusPill
                        label={`Stage ${topAlert.stage}`}
                        variant={topAlert.sourceType === 'safety_net' ? 'danger' : 'warning'}
                      />
                    </View>
                    <Text style={sub}>{topAlert.subtitle}</Text>
                  </Card>
                </Pressable>
              )}
              {s.deadlines.length > 0 && (
                <>
                  <SectionHeader title="Upcoming deadlines" />
                  <Card style={{ paddingVertical: 4, paddingHorizontal: 14 }}>
                    {s.deadlines.map((d, i) => (
                      <React.Fragment key={`${d.date}-${d.course}-${d.title}-${i}`}>
                        {i > 0 && <HairlineDivider inset={48} />}
                        <ListRow
                          title={d.title}
                          subtitle={d.date + ' · ' + d.course}
                          leading={
                            <View
                              style={{
                                width: 36,
                                height: 36,
                                borderRadius: 10,
                                backgroundColor: c.primarySoft,
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              <AppIcon name="calendar-outline" size={18} color={c.primary} />
                            </View>
                          }
                          trailing={
                            d.date === day() ? (
                              <StatusPill label="Today" variant="warning" />
                            ) : undefined
                          }
                          showChevron
                          onPress={() => go('plan')}
                        />
                      </React.Fragment>
                    ))}
                  </Card>
                </>
              )}
              {due.length > 0 && (
                <Card style={{ paddingVertical: 4, paddingHorizontal: 14 }}>
                  <ListRow
                    title="Due for review"
                    subtitle={`${due.length} ready for review`}
                    leading={
                      <View
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 10,
                          backgroundColor: c.primarySoft,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <AppIcon name="book-outline" size={18} color={c.primary} />
                      </View>
                    }
                    trailing={<StatusPill label={String(due.length)} variant="primary" />}
                    showChevron
                    onPress={() => go('due')}
                  />
                </Card>
              )}
              {alertLogs.length > 0 && (
                <>
                  <SectionHeader title="Recent alerts" />
                  <Card style={{ paddingVertical: 4, paddingHorizontal: 14 }}>
                    {alertLogs.map((log, i) => {
                      const unread = log.createdAtMs > j.readAt;
                      const color = mode === 'light' ? '#000000' : unread ? c.focusRing : c.text;
                      return (
                        <React.Fragment key={log.id}>
                          {i > 0 && <HairlineDivider />}
                          <View style={{ paddingVertical: 12, gap: 4 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                              <Text style={[TYPE.h4, { color, flex: 1 }]}>
                                {unread && <Text style={{ color: c.focusRing }}>● </Text>}
                                {log.title}
                              </Text>
                              {(log.severity === 'warning' || log.severity === 'critical') && (
                                <StatusPill
                                  label={log.severity === 'critical' ? 'Critical' : 'Warning'}
                                  variant={log.severity === 'critical' ? 'danger' : 'warning'}
                                />
                              )}
                            </View>
                            <Text style={sub}>
                              {log.subtitle} · {new Date(log.createdAtMs).toLocaleString()}
                            </Text>
                          </View>
                        </React.Fragment>
                      );
                    })}
                  </Card>
                </>
              )}
              {!topAlert && !s.deadlines.length && !due.length && !alertLogs.length && (
                <Card style={{ alignItems: 'center', padding: 24, gap: 8 }}>
                  <AppIcon name="checkmark-circle-outline" size={40} color={c.successText} />
                  <Text style={[TYPE.h3, { color: c.text }]}>You’re all caught up.</Text>
                  <Text style={[sub, { textAlign: 'center' }]}>{tr('news.inboxSub')}</Text>
                </Card>
              )}
              <ActionButton
                label={tr('news.viewFullLog')}
                icon="time-outline"
                variant="secondary"
                onPress={() => router.navigate('/(tabs)/log')}
              />
            </>
          )}
          {page === 'tour' && <AppGuide setup={deck === 'intro'} onBack={back} />}
        </ScreenScrollView>
      )}
    </View>
  );
}
