import { Resume } from '../learning/Dashboard';
import { useAstewristStore } from '../store/useAstewristStore';
import { webDataSet } from '../theme/responsive';
import { useJournalSelector, useJournalUpdate, useRemoteVersion } from '../learning/Journal';
import {
  day,
  key,
  record,
  RETRY_MINUTES,
  summarizeQuizOutcome,
  type Level,
  type Saved,
} from '../learning/model';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { AppIcon } from '../components/icons';
import {
  ActionButton,
  Card,
  HairlineDivider,
  ProgressBar,
  ScreenScrollView,
  SectionHeader,
  StatusPill,
  useAppTheme,
  useT,
} from '../components/ui';
import { SwipeCard } from './SwipeCard';
import { SeatmateReactionCard } from '../components/seatmate/SeatmateReactionCard';
import { MOTION_DURATION, MOTION_EASING } from '../theme/motion';
import { MIN_TOUCH_TARGET, TYPE } from '../theme/tokens';
import { matches, shuffled, type ReviewCard, type Lesson, type Activity } from './decks';
import { Matching } from './Matching';
import { useCountdown } from '../exam/useCountdown';
import { LectureLink, PdfAccess } from './LectureLink';

// True/false prompts transform the question, but progress always uses its source card.
type StudyCard = ReviewCard & { original?: ReviewCard };

function original(card: StudyCard) {
  return card.original ?? card;
}

type Props = {
  scope: Lesson[];
  mode: Activity;
  onBack: () => void;
  items?: ReviewCard[];
  label?: string;
  minutes?: number;
  daily?: boolean;
  saved?: Saved;
};
const SUMMARY_ENTER = FadeIn.duration(MOTION_DURATION.fast).easing(MOTION_EASING.out);

export function Study(props: Props) {
  const { scope, mode, onBack, saved } = props;
  const version = useRemoteVersion('practiceVersion');
  const [opened] = useState(version);
  const { colors } = useAppTheme();
  const fil = useAstewristStore((s) => s.locale === 'fil');
  if (opened !== version)
    return (
      <ScreenScrollView bottomSafeArea contentContainerStyle={{ gap: 16, padding: 16 }}>
        <Text accessibilityLiveRegion="polite" style={[TYPE.h3, { color: colors.text }]}>
          {fil ? 'Nagbago ang pagsasanay sa ibang device o tab.' : 'Practice changed on another device or tab.'}
        </Text>
        <Resume />
        <ActionButton variant="secondary" label={fil ? 'Bumalik' : 'Go back'} onPress={onBack} />
      </ScreenScrollView>
    );
  if (mode === 'match')
    return <Matching items={props.items ?? scope.flatMap((l) => l.checks)} onBack={onBack} saved={saved} />;
  return <Questions {...props} />;
}
// A timed mock exam has its own deadline, independent of the focus timer.
function ExamClock({ end, onExpire }: { end: number; onExpire: () => void }) {
  const { colors } = useAppTheme();
  const seconds = useCountdown(end, onExpire);
  return (
    <Text
      accessibilityRole="timer"
      style={[TYPE.h3, { color: colors.focusRing, fontVariant: ['tabular-nums'] }]}
    >
      Exam · {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')} left
    </Text>
  );
}

function Questions({ scope, mode, onBack, items, label, minutes, daily, saved }: Props) {
  const update = useJournalUpdate(true);
  const params = useLocalSearchParams<Record<string, string>>();
  const router = useRouter();
  const { colors } = useAppTheme();
  const tr = useT();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const reduced = Boolean(useReducedMotion());
  const insets = useSafeAreaInsets();
  const advanced = useRef<ReviewCard | null>(null);
  const hasMountedRef = useRef(false);
  const title =
    label ??
    scope[0].source.code + ' · ' + (scope.length === 1 ? scope[0].title : tr('review.all'));
  const quiz = mode === 'quiz' || mode === 'truth';
  const typed = mode === 'recall';
  const graded = quiz || typed;
  const [all] = useState(
    () =>
      items ??
      scope.flatMap((l) => ((quiz && mode !== 'truth') || mode === 'cards' ? l.cards : l.checks)),
  );
  const [end, setEnd] = useState(
    () => saved?.end ?? (minutes ? Date.now() + minutes * 60000 : undefined),
  );
  function prepare(items: ReviewCard[]) {
    return items.map((item) => {
      if (mode !== 'truth') return { ...item, choices: shuffled(item.choices) };
      const proposed = item.choices[(item.question.length + item.lecture.id) % 2];
      return {
        ...item,
        original: item,
        question: item.question + '\n\n“' + proposed + '”',
        answer: proposed === item.answer ? 'True' : 'False',
        choices: ['True', 'False'],
        why: item.answer + ' — ' + item.why,
      };
    });
  }
  const [deck, setDeck] = useState(() =>
    prepare(saved ? all : mode === 'guide' || daily ? all : shuffled(all)),
  );
  const [index, setIndex] = useState(saved?.index ?? 0);
  const [answer, setAnswer] = useState(saved?.answer ?? '');
  const [draft, setDraft] = useState(saved?.draft ?? '');
  const [hint, setHint] = useState(false);
  const [level, setLevel] = useState<Level>(saved?.confidence ?? 'Medium');
  const [missed, setMissed] = useState(() => {
    const ids = new Set(saved?.missed);
    return ids.size ? deck.filter((c) => ids.has(key(original(c)))) : [];
  });
  const [completedAt, setCompletedAt] = useState<number>(0);
  const card = deck[index];
  const correct = card && (typed ? matches(answer, card.answer) : answer === card.answer);
  const current = scope.find((l) => l.id === card?.lecture.id);
  const ids = useMemo(() => deck.map((c) => key(original(c))), [deck]);
  const missedIds = useMemo(() => missed.map((c) => key(original(c))), [missed]);
  const id = ids[index] ?? '';
  const bookmarked = useJournalSelector((j) => j.stars.includes(id));
  const submit = () => {
    if (draft.trim() && !answer) setAnswer(draft.trim());
  };
  const retry = (pool: ReviewCard[]) => {
    advanced.current = null;
    const sources = pool.map(original);
    setDeck(prepare(mode === 'guide' || daily ? sources : shuffled(sources)));
    setMissed([]);
    setIndex(0);
    setAnswer('');
    setDraft('');
    setHint(false);
    setLevel('Medium');
    if (minutes) {
      setEnd(Date.now() + pool.length * 60000);
    }
  };
  const [route] = useState(() => {
    const { resume: _, ...route } = params;
    return route;
  });
  const outcome = useMemo(
    () => (!card ? summarizeQuizOutcome(deck, missed, scope) : null),
    [card, deck, missed, scope],
  );
  const finish = (wrong: ReviewCard[]) => {
    const finishedAt = Date.now();
    setCompletedAt(finishedAt);
    setMissed(wrong);
    setIndex(deck.length);
    update((j) => ({
      saved: undefined,
      daily: daily ? day() : j.daily,
      results: [
        {
          at: finishedAt,
          label: title,
          right: deck.length - wrong.length,
          total: deck.length,
          lessonId: scope.length === 1 ? scope[0].id : undefined,
        },
        ...j.results,
      ].slice(0, 300),
    }));
  };
  const next = (again: boolean) => {
    if (!answer || advanced.current === card) return;
    advanced.current = card;
    const wrong = again ? [...missed, card] : missed;
    update((j) => record(j, original(card), !again, again ? 'Hard' : level));
    if (index + 1 === deck.length) finish(wrong);
    else {
      setMissed(wrong);
      setIndex(index + 1);
      setAnswer('');
      setDraft('');
      setHint(false);
      setLevel('Medium');
    }
  };
  // Keep saves immediate. Only the answer fields change while typing.
  useEffect(() => {
    if (!card || advanced.current === card) return;
    const snapshot: Saved = {
      params: route, title, ids, index, missed: missedIds, end, answer, draft, confidence: level,
    };
    update(() => ({ saved: snapshot }));
  }, [card, route, title, ids, index, missedIds, end, answer, draft, level, update]);
  const expireExam = () => {
    if (!card || advanced.current === card) return;
    advanced.current = card;
    const pending = deck.slice(index + (answer ? 1 : 0));
    // Unanswered questions count against the exam score but earn no practice XP.
    if (answer) update((j) => record(j, original(card), correct, correct ? level : 'Hard'));
    finish([...missed, ...(answer && !correct ? [card] : []), ...pending]);
  };
  useLayoutEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [index, deck]);
  const toggleStar = () =>
    update((j) => ({
      stars: bookmarked ? j.stars.filter((x) => x !== id) : Array.from(new Set([...j.stars, id])),
    }));
  const docked = graded && !!card;
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScreenScrollView
        ref={scrollRef}
        bottomSafeArea={!docked}
        contentContainerStyle={{ padding: 16, gap: docked ? 10 : 16 }}
      >
        {!card && outcome ? (
          <Animated.View
            key={`${index}-${deck.length}`}
            entering={Platform.OS !== 'web' && !reduced ? SUMMARY_ENTER : undefined}
            {...webDataSet({ studyCard: 'true' })}
            style={{ gap: 16 }}
          >
            <Card tone="tinted" style={{ gap: 10, alignItems: 'center' }}>
              <Text style={[TYPE.h3, { color: colors.textSecondary }]}>
                {tr(graded ? 'review.scoreTotal' : 'review.reviewed')}
              </Text>
              <Text style={[TYPE.h1, { color: colors.text, fontVariant: ['tabular-nums'] }]}>
                {graded ? outcome.right : outcome.total} / {outcome.total}
              </Text>
              {graded ? (
                <View style={{ alignSelf: 'center' }}>
                  <StatusPill
                    label={`${outcome.accuracyPct}%`}
                    variant={
                      outcome.accuracyPct >= 75
                        ? 'success'
                        : outcome.accuracyPct >= 50
                          ? 'warning'
                          : 'neutral'
                    }
                  />
                </View>
              ) : missed.length > 0 ? (
                <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
                  {outcome.right} {tr('review.known')} · {missed.length} {tr('review.revisit')}
                </Text>
              ) : null}
            </Card>

            {graded && (outcome.strengths.length > 0 || outcome.singleItemTopics.length > 0) && (
              <Card style={{ gap: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <AppIcon name="checkmark-circle-outline" size={18} color={colors.successText} />
                  <Text style={[TYPE.h3, { color: colors.text, flex: 1 }]}>
                    {tr('quiz.strengths')}
                  </Text>
                </View>
                {outcome.strengths.length > 0 ? (
                  outcome.strengths.map((topic, idx) => (
                    <React.Fragment key={topic.lessonId}>
                      {idx > 0 && <HairlineDivider />}
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                        }}
                      >
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text style={[TYPE.h4, { color: colors.text }]}>{topic.title}</Text>
                          <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
                            {topic.course}
                          </Text>
                        </View>
                        <StatusPill label={`${topic.right}/${topic.total}`} variant="success" />
                      </View>
                    </React.Fragment>
                  ))
                ) : (
                  <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
                    {tr('quiz.singleItemNote')}
                  </Text>
                )}
              </Card>
            )}

            {outcome.missedTopics.length > 0 && (
              <Card tone="warm" style={{ gap: 10 }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    flexWrap: 'wrap',
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <AppIcon name="refresh-outline" size={18} color={colors.warningText} />
                    <Text style={[TYPE.h3, { color: colors.text }]}>{tr('quiz.missedTopics')}</Text>
                  </View>
                  {outcome.estimatedPracticeMin > 0 && (
                    <StatusPill
                      label={`${tr('quiz.estDuration')} ~${outcome.estimatedPracticeMin} min`}
                      variant="warning"
                      icon="time-outline"
                    />
                  )}
                </View>
                {outcome.missedTopics.map((topic, idx) => (
                  <React.Fragment key={topic.lessonId}>
                    {idx > 0 && <HairlineDivider />}
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={[TYPE.h4, { color: colors.text }]}>{topic.title}</Text>
                        <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
                          {topic.course}
                        </Text>
                      </View>
                      <StatusPill
                        label={`${topic.missedCount} ${tr('progress.missed')}`}
                        variant="warning"
                      />
                    </View>
                  </React.Fragment>
                ))}
              </Card>
            )}

            <SeatmateReactionCard
              cacheKey={`quiz:${title}:${completedAt || outcome.total}:${outcome.right}/${outcome.total}`}
              kind="quiz_reaction"
              event={{
                id: `quiz-${completedAt || outcome.total}`,
                label: title,
                right: outcome.right,
                total: outcome.total,
                accuracyPct: outcome.accuracyPct,
                missedTopics: outcome.missedTopics.map((t) => `${t.course} · ${t.title}`),
                strengths: outcome.strengths.map((t) => `${t.course} · ${t.title}`),
              }}
            />

            {missed.length > 0 && (
              <ActionButton
                icon="refresh-outline"
                label={
                  graded
                    ? `${tr('quiz.practiceWeak')} (~${outcome.estimatedPracticeMin} min)`
                    : `${tr('review.revisit')} · ${missed.length} (~${outcome.estimatedPracticeMin} min)`
                }
                onPress={() => retry(missed)}
              />
            )}
            <ActionButton
              label={tr('review.again')}
              variant="secondary"
              onPress={() => retry(all)}
            />
            <ActionButton label={tr('review.return')} variant="ghost" onPress={onBack} />
          </Animated.View>
        ) : !card ? null : (
          <>
            {end && <ExamClock end={end} onExpire={expireExam} />}
            <SectionHeader
              title={tr(`review.${mode}`) + ' · ' + (index + 1) + ' / ' + deck.length}
            />
            <ProgressBar value={(100 * (index + 1)) / deck.length} />
            <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
              {minutes ? card.lecture.code + ' · ' : ''}
              {current ? current.number + ' · ' + current.title : card.lecture.title}
              {card.pages ? ' · p. ' + card.pages : ''}
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <ActionButton
                compact
                variant="secondary"
                style={{ flex: 1 }}
                icon={bookmarked ? 'bookmark' : 'bookmark-outline'}
                label={tr(bookmarked ? 'review.savedItem' : 'review.saveItem')}
                onPress={toggleStar}
              />
              {!end && (
                <ActionButton
                  compact
                  variant="secondary"
                  style={{ flex: 1 }}
                  icon="bulb-outline"
                  label="Tutor"
                  onPress={() =>
                    router.push({
                      pathname: '/learning',
                      params: { page: 'tutor', topic: original(card).answer },
                    })
                  }
                />
              )}
            </View>
            <SwipeCard
              key={`${index}-${deck.length}`}
              graded={graded}
              revealed={!!answer}
              onSwipe={
                mode === 'cards'
                  ? (left) => (answer ? next(left) : setAnswer(card.answer))
                  : undefined
              }
            >
              <Card style={{ gap: graded ? 12 : 16 }}>
                <Text style={[TYPE.h2, { color: colors.text }]}>{card.question}</Text>
                {mode === 'guide' &&
                  (!answer ? (
                    <TextInput
                      multiline
                      accessibilityLabel={tr('review.explain')}
                      placeholder={tr('review.explain')}
                      placeholderTextColor={colors.textMuted}
                      value={draft}
                      onChangeText={setDraft}
                      style={[
                        TYPE.bodyM,
                        {
                          fontSize: 16,
                          minHeight: 94,
                          textAlignVertical: 'top',
                          padding: 12,
                          borderRadius: 12,
                          borderWidth: 1,
                          borderColor: colors.borderStrong,
                          color: colors.text,
                        },
                      ]}
                    />
                  ) : draft.trim() ? (
                    <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>
                      {tr('review.input')} · {draft.trim()}
                    </Text>
                  ) : null)}
                {typed && !answer && (
                  <>
                    <TextInput
                      accessibilityLabel={tr('review.input')}
                      placeholder={tr('review.input')}
                      placeholderTextColor={colors.textMuted}
                      autoCapitalize="none"
                      autoCorrect={false}
                      value={draft}
                      onChangeText={setDraft}
                      onSubmitEditing={submit}
                      returnKeyType="done"
                      style={[
                        TYPE.bodyM,
                        {
                          fontSize: 16,
                          color: colors.text,
                          minHeight: 48,
                          borderColor: colors.borderStrong,
                          borderRadius: 12,
                          borderWidth: 1,
                          paddingHorizontal: 12,
                        },
                      ]}
                    />
                    {hint ? (
                      <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>
                        {card.answer.replace(/(\S)\S*/g, (w) => w[0] + '•'.repeat(w.length - 1))}
                      </Text>
                    ) : (
                      <ActionButton
                        label={tr('review.hint')}
                        variant="ghost"
                        onPress={() => setHint(true)}
                      />
                    )}
                    <ActionButton
                      label={tr('review.show')}
                      variant="secondary"
                      onPress={() => setAnswer(' ')}
                    />
                  </>
                )}
                {quiz &&
                  card.choices.map((choice) => {
                    const right = !!answer && choice === card.answer;
                    const wrong = answer === choice && !right;
                    return (
                      <Pressable
                        key={choice}
                        {...webDataSet({ glass: 'tile', noScale: 'true' })}
                        accessibilityRole="button"
                        accessibilityLabel={
                          right || wrong
                            ? choice + ', ' + tr(right ? 'review.correct' : 'review.wrong')
                            : choice
                        }
                        disabled={!!answer}
                        onPress={() => setAnswer((current) => current || choice)}
                        style={({ pressed }) => ({
                          minHeight: MIN_TOUCH_TARGET,
                          flexDirection: 'row',
                          alignItems: 'center',
                          paddingVertical: 12,
                          paddingHorizontal: 14,
                          gap: 8,
                          borderRadius: 12,
                          borderWidth: 1,
                          opacity: pressed ? 0.7 : 1,
                          backgroundColor: right
                            ? colors.successBg
                            : wrong
                              ? colors.dangerBg
                              : colors.canvas,
                          borderColor: right
                            ? colors.successBorder
                            : wrong
                              ? colors.dangerBorder
                              : colors.borderStrong,
                        })}
                      >
                        <Text
                          style={[
                            TYPE.bodyM,
                            {
                              flex: 1,
                              color: right
                                ? colors.successText
                                : wrong
                                  ? colors.dangerText
                                  : colors.text,
                            },
                          ]}
                        >
                          {choice}
                        </Text>
                        <Text
                          allowFontScaling={false}
                          style={[
                            TYPE.h3,
                            { width: 20, color: right ? colors.successText : colors.dangerText },
                          ]}
                        >
                          {right ? '✓' : wrong ? '✕' : ''}
                        </Text>
                      </Pressable>
                    );
                  })}
                {!!answer && (
                  <View
                    {...webDataSet(graded ? {} : { motion: 'panel' })}
                    accessibilityLiveRegion="polite"
                    style={{ gap: 6 }}
                  >
                    {graded && (
                      <Text
                        style={[
                          TYPE.h3,
                          { color: correct ? colors.successText : colors.dangerText },
                        ]}
                      >
                        {tr(correct ? 'review.correct' : 'review.wrong')}
                      </Text>
                    )}
                    {(!quiz || !correct) && (
                      <Text style={[TYPE.h3, { color: colors.text }]}>{card.answer}</Text>
                    )}
                    <Animated.View
                      entering={
                        graded && Platform.OS !== 'web' && !reduced ? SUMMARY_ENTER : undefined
                      }
                      {...webDataSet(graded ? { motion: 'explanation' } : {})}
                      style={{ gap: 8 }}
                    >
                      <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>{card.why}</Text>
                      {graded && !correct && (
                        <Text style={[TYPE.h4, { color: colors.actionText }]}>
                          {tr('review.reviewDue').replace('{minutes}', String(RETRY_MINUTES))}
                        </Text>
                      )}
                    </Animated.View>
                  </View>
                )}
              </Card>
            </SwipeCard>
            {mode === 'cards' && (
              <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
                {tr(answer ? 'review.swipeRate' : 'review.swipeReveal')}
              </Text>
            )}
            {answer !== '' && (!graded || correct) && (
              <View style={{ gap: 6 }}>
                <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
                  {tr('review.difficulty')}
                </Text>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {(['Hard', 'Medium', 'Easy'] as const).map((v) => (
                    <ActionButton
                      key={v}
                      label={tr('review.' + v)}
                      compact
                      style={{ flex: 1, paddingHorizontal: 3 }}
                      variant={level === v ? 'primary' : 'secondary'}
                      onPress={() => setLevel(v)}
                    />
                  ))}
                </View>
              </View>
            )}
            {!graded && !answer && (
              <ActionButton label={tr('review.show')} onPress={() => setAnswer(card.answer)} />
            )}
            {!!answer && (
              <>
                {!graded && (
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <ActionButton
                      style={{ flex: 1 }}
                      variant="secondary"
                      label={tr('review.revisit')}
                      onPress={() => next(true)}
                    />
                    <ActionButton
                      style={{ flex: 1 }}
                      label={tr('review.known')}
                      onPress={() => next(false)}
                    />
                  </View>
                )}
                {card.lecture.files.length > 0 && (
                  <>
                    <SectionHeader title={tr('review.source')} />
                    <PdfAccess>
                      <LectureLink lecture={card.lecture} />
                    </PdfAccess>
                  </>
                )}
              </>
            )}
          </>
        )}
      </ScreenScrollView>
      {docked && (
        <View
          {...webDataSet({ safeArea: 'footer' })}
          style={{
            paddingHorizontal: 16,
            paddingTop: 10,
            paddingBottom: 12 + insets.bottom,
            borderTopWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.canvas,
          }}
        >
          {typed && !answer ? (
            <ActionButton label={tr('review.check')} disabled={!draft.trim()} onPress={submit} />
          ) : (
            <ActionButton
              label={tr(index + 1 === deck.length ? 'review.finish' : 'review.next')}
              disabled={!answer}
              onPress={() => next(!correct)}
            />
          )}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}
