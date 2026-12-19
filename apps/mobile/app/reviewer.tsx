import { Bar, ExamBanner } from '../src/exam/Widgets';
import { useJournal } from '../src/learning/Journal';
import { coverage, key } from '../src/learning/model';
import { StudyLinks, MiniTimer } from '../src/learning/Dashboard';
import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ActionButton,
  AppHeader,
  Card,
  ScreenScrollView,
  SectionHeader,
  useAppTheme,
  useT,
} from '../src/components/ui';
import {
  activities,
  cards,
  lectures,
  lessons,
  subjects,
  type Subject,
  type Lesson,
} from '../src/reviewer/decks';
import { LectureLink, LibraryAccess } from '../src/reviewer/LectureLink';
import { Study } from '../src/reviewer/Study';
import { Arcade, GameLink } from '../src/reviewer/Arcade';
import { games } from '../src/reviewer/games';
import { TYPE } from '../src/theme/tokens';

export default function ReviewerScreen() {
  const { data } = useJournal();
  const { course, mode, lesson, resume, game } = useLocalSearchParams<{
    game?: string;
    resume?: string;
    course?: string;
    mode?: string;
    lesson?: string;
  }>();
  const [saved] = useState(() =>
    resume &&
    data.saved?.params.course === course &&
    data.saved?.params.lesson === lesson &&
    data.saved?.params.mode === mode &&
    data.saved?.ids.every((id) => cards.some((c) => key(c) === id))
      ? data.saved
      : undefined,
  );
  const subject = subjects.find(([code]) => code === course);
  const router = useRouter();
  const tr = useT();
  const { colors } = useAppTheme();
  const back = () => {
    if (router.canGoBack()) return router.back();
    if (mode === 'games' && game && course)
      return router.replace({
        pathname: '/reviewer',
        params: { course, lesson: lesson ?? 'all', mode },
      });
    if (mode === 'games') return router.replace('/reviewer');
    router.replace('/(tabs)/home');
  };
  const courseLessons = lessons.filter((l) => l.source.code === course);
  const selected = courseLessons.find((l) => String(l.id) === lesson);
  const study = activities.find(([name]) => name === mode)?.[0];
  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <AppHeader
        title={
          mode === 'games'
            ? (games.find((g) => g.id === game)?.title ?? 'Lesson games')
            : (subject?.[0] ?? tr('review.title'))
        }
        showBack
        onBack={back}
        hideBell
      />
      <MiniTimer />
      {mode === 'games' ? (
        <Arcade
          key={[course, lesson, game].join('/')}
          scope={selected ? [selected] : courseLessons}
          gameId={game}
          back={back}
        />
      ) : study && subject ? (
        <Study
          key={course + '/' + lesson + '/' + study}
          scope={selected ? [selected] : courseLessons}
          saved={saved}
          items={saved?.ids.map((id) => cards.find((c) => key(c) === id)!)}
          mode={study}
          onBack={back}
        />
      ) : (
        <ScreenScrollView bottomSafeArea contentContainerStyle={{ padding: 16, gap: 14 }}>
          {subject ? (
            selected || lesson === 'all' ? (
              <Activities code={subject[0]} selected={selected} scope={courseLessons} />
            ) : (
              <Course code={subject[0]} title={subject[1]} />
            )
          ) : (
            <>
              <Text style={[TYPE.h2, { color: colors.text }]}>{tr('review.semester')}</Text>
              <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>
                {subjects.length} {tr('review.subjects')} · {cards.length} {tr('review.cards')} ·{' '}
                {lectures.length} PDFs
              </Text>
              <ExamBanner />
              <GameLink />
              <StudyLinks />
              {subjects.map(([code, name, icon]) => (
                <Pressable
                  key={code}
                  accessibilityRole="button"
                  accessibilityLabel={code + ' ' + name}
                  onPress={() => router.push({ pathname: '/reviewer', params: { course: code } })}
                  style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
                >
                  <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View
                      style={{ backgroundColor: colors.primarySoft, borderRadius: 14, padding: 11 }}
                    >
                      <Ionicons name={icon} size={22} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text style={[TYPE.h3, { color: colors.text }]}>
                        {code} ·{' '}
                        {coverage(
                          data,
                          cards.filter((c) => c.lecture.code === code),
                        )}
                        %
                      </Text>
                      <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>{name}</Text>
                      <Bar
                        value={coverage(
                          data,
                          cards.filter((c) => c.lecture.code === code),
                        )}
                      />
                    </View>
                    <Ionicons name="chevron-forward" size={17} color={colors.textMuted} />
                  </Card>
                </Pressable>
              ))}
            </>
          )}
        </ScreenScrollView>
      )}
    </View>
  );
}

function Course({ code, title }: { code: Subject; title: string }) {
  const router = useRouter();
  const tr = useT();
  const { colors } = useAppTheme();
  const { data } = useJournal();
  const [query, setQuery] = useState('');
  const search = query.trim().toLowerCase();
  const list = lessons.filter(
    (l) =>
      l.source.code === code &&
      [l.title, l.number, ...l.files.map((f) => f.title)].some((t) =>
        t.toLowerCase().includes(search),
      ),
  );
  const open = (lesson: string) =>
    router.push({ pathname: '/reviewer', params: { course: code, lesson } });
  return (
    <>
      <Text style={[TYPE.h2, { color: colors.text }]}>{title}</Text>
      <GameLink course={code} />
      <ActionButton icon="layers-outline" label={tr('review.all')} onPress={() => open('all')} />
      <ActionButton
        icon="options-outline"
        variant="secondary"
        label="Build a subject exam"
        onPress={() => router.push({ pathname: '/exam', params: { course: code } })}
      />
      <SectionHeader title={tr('review.lessons') + ' · ' + list.length} />
      <TextInput
        accessibilityLabel={tr('review.search')}
        value={query}
        onChangeText={setQuery}
        placeholder={tr('review.search')}
        placeholderTextColor={colors.textMuted}
        style={{
          minHeight: 46,
          paddingHorizontal: 14,
          fontSize: 16,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: colors.borderStrong,
          color: colors.text,
        }}
      />

      {!list.length && (
        <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>{tr('review.empty')}</Text>
      )}
      {list.map((l) => (
        <Row
          key={l.id}
          title={l.title}
          detail={
            coverage(data, l.cards) +
            '% · ' +
            l.cards.length +
            ' ' +
            tr('review.cards') +
            ' · ' +
            l.files.length +
            ' PDF'
          }
          badge={l.number}
          onPress={() => open(String(l.id))}
        />
      ))}
    </>
  );
}

function Row({
  title,
  detail,
  badge,
  icon,
  onPress,
}: {
  title: string;
  detail: string;
  badge?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
    >
      <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'center', padding: 14 }}>
        <View
          style={{
            backgroundColor: colors.primarySoft,
            minWidth: 44,
            height: 44,
            borderRadius: 12,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {icon ? (
            <Ionicons name={icon} size={22} color={colors.primary} />
          ) : (
            <Text style={[TYPE.h3, { color: colors.focusRing }]}>{badge}</Text>
          )}
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[TYPE.h3, { color: colors.text }]}>{title}</Text>
          <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>{detail}</Text>
        </View>
        <Ionicons name="chevron-forward" size={17} color={colors.textMuted} />
      </Card>
    </Pressable>
  );
}

function Activities({
  code,
  selected,
  scope,
}: {
  code: Subject;
  selected?: Lesson;
  scope: Lesson[];
}) {
  const router = useRouter();
  const tr = useT();
  const { colors } = useAppTheme();
  const { data, update } = useJournal();
  const pin = 'lesson:' + selected?.id;
  const files = selected?.files ?? lectures.filter((l) => l.code === code);
  const active = selected ? [selected] : scope;
  return (
    <>
      <Text style={[TYPE.bodyS, { color: colors.focusRing }]}>
        {selected ? tr('review.lesson') + ' ' + selected.number : tr('review.activities')}
      </Text>
      <Text style={[TYPE.h2, { color: colors.text }]}>{selected?.title ?? tr('review.all')}</Text>
      <GameLink course={code} lesson={String(selected?.id ?? 'all')} />
      {selected && (
        <ActionButton
          compact
          variant="ghost"
          icon={data.stars.includes(pin) ? 'bookmark' : 'bookmark-outline'}
          label={data.stars.includes(pin) ? 'Remove lesson bookmark' : 'Save lesson'}
          onPress={() =>
            update((old) => ({
              stars: old.stars.includes(pin)
                ? old.stars.filter((item) => item !== pin)
                : [...old.stars, pin],
            }))
          }
        />
      )}
      <ActionButton
        label="Customize an exam"
        icon="options-outline"
        variant="secondary"
        onPress={() =>
          router.push({
            pathname: '/exam',
            params: { course: code, lesson: String(selected?.id ?? 'all') },
          })
        }
      />
      {activities.map(([mode, icon]) => {
        const count = active.reduce(
          (n, l) => n + (mode === 'quiz' || mode === 'cards' ? l.cards : l.checks).length,
          0,
        );
        return (
          <Row
            key={mode}
            icon={icon}
            title={tr(`review.${mode}`) + ' · ' + count}
            detail={tr(`review.${mode}Desc`)}
            onPress={() =>
              router.push({
                pathname: '/reviewer',
                params: { course: code, lesson: String(selected?.id ?? 'all'), mode },
              })
            }
          />
        );
      })}
      <SectionHeader title={tr('review.pdf') + ' · ' + files.length} />
      <LibraryAccess>
        {files.map((lecture) => (
          <Card key={lecture.id}>
            <LectureLink lecture={lecture} />
          </Card>
        ))}
      </LibraryAccess>
    </>
  );
}
