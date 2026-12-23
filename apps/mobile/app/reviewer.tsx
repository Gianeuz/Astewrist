import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ActionButton,
  AppHeader,
  Card,
  HairlineDivider,
  ListRow,
  ScreenScrollView,
  SectionHeader,
  useAppTheme,
  useT,
} from '../src/components/ui';
import { MiniTimer } from '../src/learning/MiniTimer';
import { useJournal, useJournalSelector } from '../src/learning/Journal';
import { key, lessonProgress, type Saved } from '../src/learning/model';
import { Arcade } from '../src/reviewer/Arcade';
import {
  activities,
  cards,
  cardsBySubject,
  lectures,
  lessonsBySubject,
  subjects,
  type Activity,
  type Lesson,
  type Subject,
} from '../src/reviewer/decks';
import { games } from '../src/reviewer/games';
import { LectureLink, LibraryAccess } from '../src/reviewer/LectureLink';
import { ReviewerLibrary } from '../src/reviewer/ReviewerLibrary';
import { searchStudyLibrary } from '../src/reviewer/search';
import { Study } from '../src/reviewer/Study';
import { nativePressStyle, webDataSet } from '../src/theme/responsive';
import { MIN_TOUCH_TARGET, RADII, TYPE } from '../src/theme/tokens';

function RetryMissedStudy({
  scope,
  mode,
  saved,
  onBack,
}: {
  scope: Lesson[];
  mode: Activity;
  saved?: Saved;
  onBack: () => void;
}) {
  const { data } = useJournal();
  const [missedOnlyCards] = useState(() => {
    if (saved) return saved.ids.map((id) => cards.find((c) => key(c) === id)!);
    const pool = scope.flatMap((l) => l.cards);
    const missed = pool.filter((c) => data.marks[key(c)]?.last === false);
    return missed.length > 0 ? missed : undefined;
  });
  return <Study scope={scope} saved={saved} items={missedOnlyCards} mode={mode} onBack={onBack} />;
}

export default function ReviewerScreen() {
  const { course, mode, lesson, resume, game, retryMissed } = useLocalSearchParams<{
    game?: string;
    resume?: string;
    course?: string;
    mode?: string;
    lesson?: string;
    retryMissed?: string;
  }>();
  const journalSaved = useJournalSelector((d) => (resume ? d.saved : undefined));
  const [saved] = useState(() =>
    resume &&
    journalSaved?.params.course === course &&
    journalSaved?.params.lesson === lesson &&
    journalSaved?.params.mode === mode &&
    journalSaved?.ids.every((id) => cards.some((c) => key(c) === id))
      ? journalSaved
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
  const courseLessons = subject ? lessonsBySubject[subject[0]] : [];
  const selected = courseLessons.find((l) => String(l.id) === lesson);
  const study = activities.find(([name]) => name === mode)?.[0];
  const studyScope = selected ? [selected] : courseLessons;
  const studyKey = `${course}/${lesson}/${study}${retryMissed === '1' ? '/retry' : ''}`;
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
          scope={studyScope}
          gameId={game}
          back={back}
        />
      ) : study && subject ? (
        retryMissed === '1' && !saved ? (
          <RetryMissedStudy key={studyKey} scope={studyScope} mode={study} onBack={back} />
        ) : (
          <Study
            key={studyKey}
            scope={studyScope}
            saved={saved}
            items={saved?.ids.map((id) => cards.find((c) => key(c) === id)!)}
            mode={study}
            onBack={back}
          />
        )
      ) : (
        <ScreenScrollView bottomSafeArea contentContainerStyle={{ padding: 16, gap: 14 }}>
          {subject ? (
            selected || lesson === 'all' ? (
              <Activities code={subject[0]} selected={selected} scope={courseLessons} />
            ) : (
              <Course code={subject[0]} title={subject[1]} />
            )
          ) : (
            <ReviewerLibrary />
          )}
        </ScreenScrollView>
      )}
    </View>
  );
}

function Course({ code, title }: { code: Subject; title: string }) {
  const router = useRouter();
  const tr = useT();
  const { colors, mode: themeMode } = useAppTheme();
  const { data } = useJournal();
  const [query, setQuery] = useState('');
  const search = query.trim();
  const courseLessons = lessonsBySubject[code];
  const courseCards = cardsBySubject[code];
  const courseProg = lessonProgress(data, courseCards);
  const searchHits = useMemo(
    () => (search ? searchStudyLibrary(search, undefined, code).lessons : null),
    [search, code],
  );
  const open = (lesson: string) =>
    router.push({ pathname: '/reviewer', params: { course: code, lesson } });

  const quickActions: Array<{
    key: string;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    primary?: boolean;
    onPress: () => void;
  }> = [
    {
      key: 'all',
      label: tr('review.all'),
      icon: 'layers-outline',
      primary: true,
      onPress: () => open('all'),
    },
    {
      key: 'games',
      label: 'Games',
      icon: 'game-controller-outline',
      onPress: () =>
        router.push({
          pathname: '/reviewer',
          params: { course: code, lesson: 'all', mode: 'games' },
        }),
    },
    {
      key: 'exam',
      label: 'Exam',
      icon: 'options-outline',
      onPress: () => router.push({ pathname: '/exam', params: { course: code } }),
    },
  ];

  const courseProgressLabel = courseProg.unattempted
    ? tr('progress.notStarted')
    : `${courseProg.masteryPct}% ${tr('progress.mastered')} · ${courseProg.attempted}/${courseProg.total} ${tr('progress.attempted')}`;

  const visibleCount = searchHits ? searchHits.length : courseLessons.length;

  return (
    <>
      <View style={styles.courseHeader}>
        <Text style={[TYPE.h2, { color: colors.text }]}>{title}</Text>
        <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
          {courseLessons.length} {tr('review.lessons')} · {courseCards.length} {tr('review.cards')}{' '}
          · {courseProgressLabel}
        </Text>
      </View>

      <View style={styles.actionRow}>
        {quickActions.map((action) => (
          <Pressable
            key={action.key}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            {...webDataSet({ glass: 'control' })}
            onPress={action.onPress}
            style={({ pressed }) => [
              styles.actionChip,
              {
                backgroundColor: action.primary
                  ? pressed
                    ? colors.primaryPressed
                    : colors.primary
                  : pressed
                    ? colors.surfaceMuted
                    : colors.primarySoft,
                borderColor: action.primary
                  ? 'transparent'
                  : themeMode === 'dark'
                    ? colors.border
                    : 'transparent',
                borderWidth: action.primary ? 0 : 1,
              },
              nativePressStyle(pressed),
            ]}
          >
            <Ionicons
              name={action.icon}
              size={18}
              color={action.primary ? colors.primaryTextOn : colors.actionText}
            />
            <Text
              numberOfLines={2}
              style={[
                TYPE.h5,
                styles.actionChipLabel,
                { color: action.primary ? colors.primaryTextOn : colors.actionText },
              ]}
            >
              {action.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <SectionHeader title={tr('review.lessons') + ' · ' + visibleCount} />

      <View
        style={[
          styles.searchWrap,
          { borderColor: colors.borderStrong, backgroundColor: colors.surface },
        ]}
      >
        <Ionicons
          name="search-outline"
          size={18}
          color={colors.textMuted}
          style={styles.searchIcon}
        />
        <TextInput
          accessibilityLabel={tr('review.search')}
          value={query}
          onChangeText={setQuery}
          placeholder={tr('review.search')}
          placeholderTextColor={colors.textMuted}
          returnKeyType="search"
          style={[styles.searchInput, { color: colors.text }]}
        />
        {query.length > 0 && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            onPress={() => setQuery('')}
            style={({ pressed }) => [styles.clearBtn, nativePressStyle(pressed)]}
          >
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </Pressable>
        )}
      </View>

      {visibleCount === 0 && (
        <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>{tr('review.empty')}</Text>
      )}

      {searchHits
        ? searchHits.map((hit) => {
            const promptLabel = hit.matchCount === 1 ? tr('search.prompt') : tr('search.prompts');
            const detailParts = [
              `${tr('review.lesson')} ${hit.lesson.number}`,
              hit.matchCount > 0 ? `${hit.matchCount} ${promptLabel}` : null,
              hit.matchedTerms.length > 0
                ? `${tr('search.matchedIn')}: ${hit.matchedTerms.slice(0, 2).join(', ')}`
                : null,
            ].filter(Boolean);
            return (
              <Card key={hit.lesson.id} style={styles.lessonCard}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${hit.lesson.title} · ${detailParts.join(' · ')}`}
                  onPress={() => open(String(hit.lesson.id))}
                  style={({ pressed }) => [styles.lessonRowPressable, nativePressStyle(pressed)]}
                >
                  <View
                    style={[
                      styles.lessonNumBadge,
                      { backgroundColor: colors.primarySoft },
                    ]}
                  >
                    <Text style={[TYPE.h3, { color: colors.focusRing }]}>{hit.lesson.number}</Text>
                  </View>
                  <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                    <Text style={[TYPE.h3, { color: colors.text }]}>{hit.lesson.title}</Text>
                    <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
                      {detailParts.join(' · ')}
                    </Text>
                    {hit.previewQuestion ? (
                      <Text
                        numberOfLines={2}
                        style={[TYPE.bodyS, { color: colors.textSecondary }]}
                      >
                        {hit.previewQuestion}
                      </Text>
                    ) : null}
                  </View>
                  <Ionicons name="chevron-forward" size={17} color={colors.textMuted} />
                </Pressable>
                <View style={styles.lessonActionRow}>
                  <ActionButton
                    compact
                    variant="primary"
                    icon="play-outline"
                    label={tr('search.practice')}
                    onPress={() =>
                      router.push({
                        pathname: '/reviewer',
                        params: hit.practiceParams,
                      })
                    }
                  />
                </View>
              </Card>
            );
          })
        : courseLessons.map((l) => {
            const prog = lessonProgress(data, l.cards, undefined, l.id);
            const detail = prog.unattempted
              ? `${tr('progress.notStarted')} · ${l.cards.length} ${tr('review.cards')} · ${l.files.length} PDF`
              : `${prog.attempted}/${prog.total} ${tr('progress.attempted')} · ${prog.correct} ${tr('progress.correct')}` +
                (prog.lastScore
                  ? ` · ${tr('progress.lastQuiz')} ${prog.lastScore.right}/${prog.lastScore.total}`
                  : '');
            return (
              <Row
                key={l.id}
                title={l.title}
                detail={detail}
                badge={l.number}
                onPress={() => open(String(l.id))}
                action={
                  prog.missedCount > 0 ? (
                    <ActionButton
                      compact
                      variant="secondary"
                      icon="refresh-outline"
                      label={`${tr('progress.retry')} ${prog.missedCount}`}
                      onPress={() =>
                        router.push({
                          pathname: '/reviewer',
                          params: {
                            course: code,
                            lesson: String(l.id),
                            mode: 'quiz',
                            retryMissed: '1',
                          },
                        })
                      }
                    />
                  ) : undefined
                }
              />
            );
          })}
    </>
  );
}

function Row({
  title,
  detail,
  badge,
  icon,
  action,
  onPress,
}: {
  title: string;
  detail: string;
  badge?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  action?: React.ReactNode;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <Card style={styles.lessonCard}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title} · ${detail}`}
        onPress={onPress}
        style={({ pressed }) => [styles.lessonRowPressable, nativePressStyle(pressed)]}
      >
        <View
          style={[
            styles.lessonNumBadge,
            { backgroundColor: colors.primarySoft },
          ]}
        >
          {icon ? (
            <Ionicons name={icon} size={22} color={colors.primary} />
          ) : (
            <Text style={[TYPE.h3, { color: colors.focusRing }]}>{badge}</Text>
          )}
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
          <Text style={[TYPE.h3, { color: colors.text }]}>{title}</Text>
          <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>{detail}</Text>
        </View>
        <Ionicons name="chevron-forward" size={17} color={colors.textMuted} />
      </Pressable>
      {action ? <View style={styles.lessonActionRow}>{action}</View> : null}
    </Card>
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
  const isBookmarked = selected ? data.stars.includes(pin) : false;
  const files = selected?.files ?? lectures.filter((l) => l.code === code);
  const active = selected ? [selected] : scope;
  const lessonParam = String(selected?.id ?? 'all');

  const countFor = (mode: Activity) =>
    active.reduce(
      (n, l) => n + (mode === 'quiz' || mode === 'cards' ? l.cards : l.checks).length,
      0,
    );

  const openMode = (mode: Activity | 'games') =>
    router.push({
      pathname: '/reviewer',
      params: { course: code, lesson: lessonParam, mode },
    });

  const coreTiles: Array<{
    key: string;
    title: string;
    desc: string;
    icon: keyof typeof Ionicons.glyphMap;
    badge: string;
    tinted?: boolean;
    onPress: () => void;
  }> = [
    {
      key: 'guide',
      title: tr('review.guide'),
      desc: tr('review.guideDesc'),
      icon: 'book-outline',
      badge: String(countFor('guide')),
      onPress: () => openMode('guide'),
    },
    {
      key: 'cards',
      title: tr('review.cards'),
      desc: tr('review.cardsDesc'),
      icon: 'albums-outline',
      badge: String(countFor('cards')),
      onPress: () => openMode('cards'),
    },
    {
      key: 'quiz',
      title: tr('review.quiz'),
      desc: tr('review.quizDesc'),
      icon: 'checkmark-circle-outline',
      badge: String(countFor('quiz')),
      onPress: () => openMode('quiz'),
    },
    {
      key: 'games',
      title: 'Lesson games',
      desc: 'Boss battle, puzzles & Quest.',
      icon: 'game-controller-outline',
      badge: 'Play',
      tinted: true,
      onPress: () => openMode('games'),
    },
  ];

  const secondaryModes: Array<{ mode: Activity; icon: keyof typeof Ionicons.glyphMap }> = [
    { mode: 'recall', icon: 'create-outline' },
    { mode: 'truth', icon: 'swap-horizontal-outline' },
    { mode: 'match', icon: 'grid-outline' },
  ];

  return (
    <>
      <View style={styles.lessonHeaderRow}>
        <View style={styles.lessonHeaderCopy}>
          <Text style={[TYPE.bodyS, { color: colors.focusRing }]}>
            {selected ? tr('review.lesson') + ' ' + selected.number : tr('review.activities')}
          </Text>
          <Text style={[TYPE.h2, { color: colors.text }]}>
            {selected?.title ?? tr('review.all')}
          </Text>
        </View>
        {selected && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isBookmarked ? 'Remove lesson bookmark' : 'Save lesson'}
            accessibilityState={{ selected: isBookmarked }}
            {...webDataSet({ glass: 'control' })}
            onPress={() =>
              update((old) => ({
                stars: old.stars.includes(pin)
                  ? old.stars.filter((item) => item !== pin)
                  : [...old.stars, pin],
              }))
            }
            style={({ pressed }) => [
              styles.bookmarkBtn,
              {
                backgroundColor: isBookmarked ? colors.primarySoft : colors.surface,
                borderColor: isBookmarked ? colors.primary : colors.borderStrong,
              },
              nativePressStyle(pressed),
            ]}
          >
            <Ionicons
              name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
              size={20}
              color={isBookmarked ? colors.primary : colors.textSecondary}
            />
          </Pressable>
        )}
      </View>

      <SectionHeader title={tr('review.coreStudy')} />
      <View style={styles.coreGrid}>
        {[coreTiles.slice(0, 2), coreTiles.slice(2, 4)].map((pair, rowIndex) => (
          <View key={rowIndex} style={styles.coreRow}>
            {pair.map((tile) => (
              <Pressable
                key={tile.key}
                accessibilityRole="button"
                accessibilityLabel={tile.title}
                onPress={tile.onPress}
                style={({ pressed }) => [styles.corePressable, nativePressStyle(pressed)]}
              >
                <Card tone={tile.tinted ? 'tinted' : 'default'} style={styles.coreCard}>
                  <View style={styles.coreCardTop}>
                    <View
                      style={[
                        styles.coreIconBox,
                        {
                          backgroundColor: tile.tinted ? colors.canvas : colors.primarySoft,
                        },
                      ]}
                    >
                      <Ionicons name={tile.icon} size={20} color={colors.primary} />
                    </View>
                    <Text style={[TYPE.h5, { color: colors.actionText }]}>{tile.badge}</Text>
                  </View>
                  <Text style={[TYPE.h4, { color: colors.text }]}>{tile.title}</Text>
                  <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>{tile.desc}</Text>
                </Card>
              </Pressable>
            ))}
          </View>
        ))}
      </View>

      <SectionHeader title={tr('review.morePractice')} />
      <Card style={styles.groupedCard}>
        {secondaryModes.map(({ mode, icon }, i) => (
          <React.Fragment key={mode}>
            {i > 0 && <HairlineDivider inset={48} />}
            <ListRow
              title={`${tr(`review.${mode}`)} · ${countFor(mode)}`}
              subtitle={tr(`review.${mode}Desc`)}
              leading={
                <View style={[styles.rowIcon, { backgroundColor: colors.primarySoft }]}>
                  <Ionicons name={icon} size={18} color={colors.primary} />
                </View>
              }
              showChevron
              onPress={() => openMode(mode)}
            />
          </React.Fragment>
        ))}
        <HairlineDivider inset={48} />
        <ListRow
          title="Customize an exam"
          subtitle="Choose formats, question counts and pace"
          leading={
            <View style={[styles.rowIcon, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="options-outline" size={18} color={colors.primary} />
            </View>
          }
          showChevron
          onPress={() =>
            router.push({
              pathname: '/exam',
              params: { course: code, lesson: lessonParam },
            })
          }
        />
      </Card>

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

const styles = StyleSheet.create({
  courseHeader: {
    gap: 2,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionChip: {
    flex: 1,
    minHeight: 56,
    borderRadius: RADII.button,
    paddingHorizontal: 8,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  actionChipLabel: {
    textAlign: 'center',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingLeft: 12,
    paddingRight: 4,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    minHeight: 46,
    fontSize: 16,
    paddingVertical: 8,
  },
  clearBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lessonHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  lessonHeaderCopy: {
    flex: 1,
    gap: 3,
  },
  bookmarkBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    borderRadius: RADII.button,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  coreGrid: {
    gap: 10,
  },
  coreRow: {
    flexDirection: 'row',
    gap: 10,
  },
  corePressable: {
    flex: 1,
  },
  coreCard: {
    flex: 1,
    padding: 14,
    gap: 6,
  },
  coreCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  coreIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupedCard: {
    paddingVertical: 4,
    paddingHorizontal: 14,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lessonCard: {
    padding: 14,
    gap: 10,
  },
  lessonRowPressable: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    minHeight: MIN_TOUCH_TARGET,
  },
  lessonNumBadge: {
    minWidth: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  lessonActionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    paddingLeft: 56,
  },
});
