import React, { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import {
  ActionButton,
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
import { useJournalSelector } from '../learning/Journal';
import { day, key, lessonProgress } from '../learning/model';
import { MOTION_DURATION, MOTION_EASING } from '../theme/motion';
import { nativePressStyle, webDataSet } from '../theme/responsive';
import { MIN_TOUCH_TARGET, RADII, TYPE } from '../theme/tokens';
import { LibraryPdfRequest } from './LectureLink';
import { GameLink } from './Arcade';
import { cards, cardsBySubject, lectures, lessons, subjects } from './decks';
import { searchStudyLibrary, type LessonSearchHit } from './search';

type ReviewerTab = 'subjects' | 'tools';

const NATIVE_TAB_ENTER = FadeIn.duration(MOTION_DURATION.fast).easing(MOTION_EASING.out);

export function ReviewerLibrary() {
  const router = useRouter();
  const marks = useJournalSelector((j) => j.marks);
  const results = useJournalSelector((j) => j.results);
  const custom = useJournalSelector((j) => j.custom);
  const stars = useJournalSelector((j) => j.stars);
  const daily = useJournalSelector((j) => j.daily);
  const { colors } = useAppTheme();
  const tr = useT();
  const reduced = Boolean(useReducedMotion());
  const [tab, setTab] = useState<ReviewerTab>('subjects');
  const [hasSwitchedTab, setHasSwitchedTab] = useState(false);
  const [query, setQuery] = useState('');
  const [toolsNow, setToolsNow] = useState(Date.now);

  const handleTabChange = (nextTab: ReviewerTab) => {
    if (nextTab === tab) return;
    setHasSwitchedTab(true);
    setTab(nextTab);
  };

  useEffect(() => {
    if (tab !== 'tools') return;
    setToolsNow(Date.now());
    const timer = setInterval(() => setToolsNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [tab]);

  const search = query.trim();

  const searchResults = useMemo(() => {
    if (!search) return null;
    return searchStudyLibrary(search, custom);
  }, [search, custom]);

  const progress = useMemo(
    () => new Map(subjects.map(([code]) => [
      code, lessonProgress({ marks, results }, cardsBySubject[code]),
    ])),
    [marks, results],
  );
  const matchingLessons: LessonSearchHit[] = searchResults ? searchResults.lessons : [];
  const matchingSubjects = searchResults ? searchResults.subjects : subjects;

  const { dueCount, missCount, starCount, pinnedCount } = useMemo(() => {
    if (tab !== 'tools') {
      return { dueCount: 0, missCount: 0, starCount: 0, pinnedCount: 0 };
    }
    const pool = [...cards, ...custom];
    const starSet = new Set(stars);
    let due = 0;
    let miss = 0;
    let star = 0;
    for (const item of pool) {
      const k = key(item);
      const mark = marks[k];
      if (mark) {
        if (mark.due <= toolsNow) due++;
        if (mark.last === false) miss++;
      }
      if (starSet.has(k)) star++;
    }
    let pinned = 0;
    for (const l of lessons) {
      if (starSet.has('lesson:' + l.id)) pinned++;
    }
    return { dueCount: due, missCount: miss, starCount: star, pinnedCount: pinned };
  }, [tab, marks, stars, custom, toolsNow]);

  const dailyDone = daily === day();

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
        onChange={handleTabChange}
        options={[
          { value: 'subjects', label: tr('review.tabSubjects') },
          { value: 'tools', label: tr('review.tabTools') },
        ]}
      />

      <Animated.View
        key={tab}
        entering={
          hasSwitchedTab && Platform.OS !== 'web' && !reduced ? NATIVE_TAB_ENTER : undefined
        }
        {...(hasSwitchedTab
          ? webDataSet({ motion: tab === 'tools' ? 'step-next' : 'step-prev' })
          : {})}
        style={styles.tabBody}
      >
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
          <LibraryPdfRequest />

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

          {search.length > 0 && matchingLessons.length > 0 && (
            <>
              <SectionHeader title={`${tr('review.lessons')} · ${matchingLessons.length}`} />
              <Card style={styles.groupedCard}>
                {matchingLessons.slice(0, 12).map((hit, i) => {
                  const promptLabel =
                    hit.matchCount === 1 ? tr('search.prompt') : tr('search.prompts');
                  return (
                    <React.Fragment key={hit.lesson.id}>
                      {i > 0 && <HairlineDivider />}
                      <View style={styles.hitBlock}>
                        <View style={styles.hitTopRow}>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`${hit.lesson.title} · ${hit.course} · ${tr('review.lesson')} ${hit.lesson.number}`}
                            onPress={() =>
                              router.push({
                                pathname: '/reviewer',
                                params: { course: hit.course, lesson: String(hit.lesson.id) },
                              })
                            }
                            style={({ pressed }) => [
                              styles.hitPressable,
                              { backgroundColor: pressed ? colors.surfaceMuted : 'transparent' },
                              nativePressStyle(pressed),
                            ]}
                          >
                            <View
                              style={[
                                styles.lessonBadge,
                                { backgroundColor: colors.primarySoft },
                              ]}
                            >
                              <Text style={[TYPE.h5, { color: colors.focusRing }]}>
                                {hit.lesson.number}
                              </Text>
                            </View>
                            <View style={styles.hitCopy}>
                              <Text style={[TYPE.h4, { color: colors.text }]}>
                                {hit.lesson.title}
                              </Text>
                              <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
                                {hit.course} · {tr('review.lesson')} {hit.lesson.number}
                                {hit.matchCount > 0
                                  ? ` · ${hit.matchCount} ${promptLabel}`
                                  : ''}
                              </Text>
                              {hit.matchedTerms.length > 0 && (
                                <Text
                                  numberOfLines={1}
                                  style={[TYPE.caption, { color: colors.actionText }]}
                                >
                                  {tr('search.matchedIn')}: {hit.matchedTerms.slice(0, 2).join(', ')}
                                </Text>
                              )}
                            </View>
                          </Pressable>
                          <ActionButton
                            compact
                            variant="primary"
                            label={tr('search.practice')}
                            onPress={() =>
                              router.push({
                                pathname: '/reviewer',
                                params: hit.practiceParams,
                              })
                            }
                            style={styles.practiceBtn}
                          />
                        </View>
                        {hit.previewQuestion ? (
                          <Text
                            numberOfLines={2}
                            style={[TYPE.bodyS, styles.hitPreview, { color: colors.textSecondary }]}
                          >
                            {hit.previewQuestion}
                          </Text>
                        ) : null}
                      </View>
                    </React.Fragment>
                  );
                })}
              </Card>
            </>
          )}

          {search.length > 0 && matchingSubjects.length > 0 && (
            <SectionHeader title={`${tr('review.tabSubjects')} · ${matchingSubjects.length}`} />
          )}

          {matchingSubjects.map(([code, name, icon]) => {
            const prog = progress.get(code)!;
            const progressLabel = prog.unattempted
              ? tr('progress.notStarted')
              : `${prog.masteryPct}% ${tr('progress.mastered')} · ${prog.attempted}/${prog.total} ${tr('progress.attempted')}`;
            return (
              <Pressable
                key={code}
                accessibilityRole="button"
                accessibilityLabel={`${code} ${name} · ${progressLabel}`}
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
                    <Text style={[TYPE.h3, { color: colors.text }]}>{code}</Text>
                    <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>{name}</Text>
                    <Text style={[TYPE.caption, { color: colors.textSecondary }]}>
                      {progressLabel}
                    </Text>
                    <ProgressBar value={prog.masteryPct} />
                  </View>
                  <Ionicons name="chevron-forward" size={17} color={colors.textMuted} />
                </Card>
              </Pressable>
            );
          })}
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
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  tabBody: {
    gap: 14,
  },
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
  hitBlock: {
    paddingVertical: 10,
    gap: 6,
  },
  hitTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  hitPressable: {
    flex: 1,
    minWidth: 0,
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: RADII.sm,
    paddingVertical: 2,
  },
  hitCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  hitPreview: {
    paddingLeft: 46,
  },
  practiceBtn: {
    flexShrink: 0,
    paddingHorizontal: 12,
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
    flexShrink: 0,
  },
});

