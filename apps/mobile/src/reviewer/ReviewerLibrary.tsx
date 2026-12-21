import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
  Card,
  HairlineDivider,
  ListRow,
  ProgressBar,
  SectionHeader,
  SegmentedControl,
  StatusPill,
  useAppTheme,
  useT,
} from '../components/ui';
import { ExamBanner } from '../exam/Widgets';
import { Resume } from '../learning/Dashboard';
import { useJournal } from '../learning/Journal';
import { coverage, day, key } from '../learning/model';
import { nativePressStyle } from '../theme/responsive';
import { MIN_TOUCH_TARGET, TYPE } from '../theme/tokens';
import { GameLink } from './Arcade';
import { cards, lectures, lessons, subjects } from './decks';

type ReviewerTab = 'subjects' | 'tools';

export function ReviewerLibrary() {
  const router = useRouter();
  const { data } = useJournal();
  const { colors } = useAppTheme();
  const tr = useT();
  const [tab, setTab] = useState<ReviewerTab>('subjects');
  const [query, setQuery] = useState('');

  const search = query.trim().toLowerCase();

  const matchingLessons = useMemo(() => {
    if (!search) return [];
    return lessons.filter(
      (l) =>
        l.title.toLowerCase().includes(search) ||
        l.number.toLowerCase().includes(search) ||
        l.source.code.toLowerCase().includes(search) ||
        l.files.some((f) => f.title.toLowerCase().includes(search)),
    );
  }, [search]);

  const matchingSubjects = useMemo(() => {
    if (!search) return subjects;
    return subjects.filter(
      ([code, name]) =>
        code.toLowerCase().includes(search) ||
        name.toLowerCase().includes(search) ||
        matchingLessons.some((l) => l.source.code === code),
    );
  }, [search, matchingLessons]);

  const pool = useMemo(() => [...cards, ...data.custom], [data.custom]);
  const dueCount = pool.filter((x) => data.marks[key(x)]?.due <= Date.now()).length;
  const missCount = pool.filter((x) => data.marks[key(x)]?.last === false).length;
  const starCount = pool.filter((x) => data.stars.includes(key(x))).length;
  const pinnedCount = lessons.filter((l) => data.stars.includes('lesson:' + l.id)).length;
  const dailyDone = data.daily === day();

  const goLearning = (page: string) =>
    router.push({ pathname: '/learning', params: { page } });

  const renderIconTile = (name: keyof typeof Ionicons.glyphMap) => (
    <View style={[styles.rowIcon, { backgroundColor: colors.primarySoft }]}>
      <Ionicons name={name} size={18} color={colors.primary} />
    </View>
  );

  return (
    <>
      <SegmentedControl<ReviewerTab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'subjects', label: tr('review.tabSubjects') },
          { value: 'tools', label: tr('review.tabTools') },
        ]}
      />

      {tab === 'subjects' ? (
        <>
          <View style={styles.headerBlock}>
            <Text style={[TYPE.h2, { color: colors.text }]}>{tr('review.semester')}</Text>
            <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
              {subjects.length} {tr('review.subjects')} · {cards.length} {tr('review.cards')} ·{' '}
              {lectures.length} PDFs
            </Text>
          </View>

          <Resume />

          <View
            style={[
              styles.searchWrap,
              {
                borderColor: colors.borderStrong,
                backgroundColor: colors.surface,
              },
            ]}
          >
            <Ionicons
              name="search-outline"
              size={18}
              color={colors.textMuted}
              style={styles.searchIcon}
            />
            <TextInput
              accessibilityLabel={tr('review.searchAll')}
              value={query}
              onChangeText={setQuery}
              placeholder={tr('review.searchAll')}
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

          {!matchingSubjects.length && !matchingLessons.length && (
            <Card style={styles.emptyCard}>
              <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>
                {tr('review.empty')}
              </Text>
            </Card>
          )}

          {matchingSubjects.map(([code, name, icon]) => {
            const pct = coverage(
              data,
              cards.filter((c) => c.lecture.code === code),
            );
            return (
              <Pressable
                key={code}
                accessibilityRole="button"
                accessibilityLabel={code + ' ' + name}
                onPress={() => router.push({ pathname: '/reviewer', params: { course: code } })}
                style={({ pressed }) => nativePressStyle(pressed)}
              >
                <Card style={styles.subjectCard}>
                  <View
                    style={[styles.subjectIcon, { backgroundColor: colors.primarySoft }]}
                  >
                    <Ionicons name={icon} size={22} color={colors.primary} />
                  </View>
                  <View style={styles.subjectBody}>
                    <Text style={[TYPE.h3, { color: colors.text }]}>
                      {code} · {pct}%
                    </Text>
                    <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>{name}</Text>
                    <ProgressBar value={pct} />
                  </View>
                  <Ionicons name="chevron-forward" size={17} color={colors.textMuted} />
                </Card>
              </Pressable>
            );
          })}

          {search.length > 0 && matchingLessons.length > 0 && (
            <>
              <SectionHeader title={`${tr('review.lessons')} · ${matchingLessons.length}`} />
              <Card style={styles.groupedCard}>
                {matchingLessons.slice(0, 12).map((l, i) => (
                  <React.Fragment key={l.id}>
                    {i > 0 && <HairlineDivider inset={48} />}
                    <ListRow
                      title={l.title}
                      subtitle={`${l.source.code} · ${tr('review.lesson')} ${l.number} · ${l.cards.length} ${tr('review.cards')}`}
                      leading={
                        <View
                          style={[
                            styles.lessonBadge,
                            { backgroundColor: colors.primarySoft },
                          ]}
                        >
                          <Text style={[TYPE.h5, { color: colors.focusRing }]}>{l.number}</Text>
                        </View>
                      }
                      showChevron
                      onPress={() =>
                        router.push({
                          pathname: '/reviewer',
                          params: { course: l.source.code, lesson: String(l.id) },
                        })
                      }
                    />
                  </React.Fragment>
                ))}
              </Card>
            </>
          )}
        </>
      ) : (
        <>
          <SectionHeader title={tr('review.exams')} />
          <ExamBanner />
          <Card style={styles.groupedCard}>
            <ListRow
              title={tr('review.quickMock')}
              subtitle={tr('review.quickMockDesc')}
              leading={renderIconTile('timer-outline')}
              showChevron
              onPress={() => goLearning('exam')}
            />
          </Card>

          <SectionHeader title={tr('review.gamesAndDaily')} />
          <GameLink />
          <Card style={styles.groupedCard}>
            <ListRow
              title="Daily challenge · 10 questions"
              subtitle={
                dailyDone
                  ? 'Completed for today'
                  : 'Ten fresh questions shared across all subjects'
              }
              leading={renderIconTile('flame-outline')}
              trailing={
                dailyDone ? (
                  <StatusPill label="Completed" variant="success" icon="checkmark" />
                ) : undefined
              }
              showChevron
              onPress={() => goLearning('daily')}
            />
          </Card>

          <SectionHeader title={tr('review.reviewQueue')} />
          <Card style={styles.groupedCard}>
            <ListRow
              title="Due for review"
              subtitle={`${dueCount} due now`}
              leading={renderIconTile('calendar-outline')}
              trailing={
                dueCount > 0 ? (
                  <StatusPill label={String(dueCount)} variant="primary" />
                ) : undefined
              }
              showChevron
              onPress={() => goLearning('due')}
            />
            <HairlineDivider inset={48} />
            <ListRow
              title="Mistake bank"
              subtitle={`${missCount} to revisit`}
              leading={renderIconTile('refresh-outline')}
              trailing={
                missCount > 0 ? (
                  <StatusPill label={String(missCount)} variant="warning" />
                ) : undefined
              }
              showChevron
              onPress={() => goLearning('misses')}
            />
            <HairlineDivider inset={48} />
            <ListRow
              title="Bookmarks"
              subtitle={`${starCount} questions · ${pinnedCount} lessons`}
              leading={renderIconTile('bookmark-outline')}
              showChevron
              onPress={() => goLearning('bookmarks')}
            />
          </Card>

          <SectionHeader title={tr('review.workspace')} />
          <Card style={styles.groupedCard}>
            <ListRow
              title="Study plan"
              subtitle="Goals, deadlines and recommended lessons"
              leading={renderIconTile('list-outline')}
              showChevron
              onPress={() => goLearning('plan')}
            />
            <HairlineDivider inset={48} />
            <ListRow
              title="Your progress"
              subtitle="Scores, badges and weekly activity"
              leading={renderIconTile('stats-chart-outline')}
              showChevron
              onPress={() => goLearning('stats')}
            />
            <HairlineDivider inset={48} />
            <ListRow
              title="My reviewers"
              subtitle="Import your own study cards"
              leading={renderIconTile('document-text-outline')}
              showChevron
              onPress={() => goLearning('notes')}
            />
            <HairlineDivider inset={48} />
            <ListRow
              title="Study tutor"
              subtitle="Ask about a topic"
              leading={renderIconTile('bulb-outline')}
              showChevron
              onPress={() => goLearning('tutor')}
            />
            <HairlineDivider inset={48} />
            <ListRow
              title="App guide"
              subtitle="How to use Astewrist"
              leading={renderIconTile('compass-outline')}
              showChevron
              onPress={() => goLearning('tour')}
            />
          </Card>
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  headerBlock: {
    gap: 2,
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
  emptyCard: {
    alignItems: 'center',
    padding: 20,
  },
  subjectCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  subjectIcon: {
    borderRadius: 14,
    padding: 11,
  },
  subjectBody: {
    flex: 1,
    gap: 4,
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
  lessonBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
