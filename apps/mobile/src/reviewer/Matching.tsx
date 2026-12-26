import { webDataSet } from '../theme/responsive';
import { useLocalSearchParams } from 'expo-router';
import { useJournalUpdate } from '../learning/Journal';
import { key, record, type Saved } from '../learning/model';
import React, { useState } from 'react';
import { Pressable, Text } from 'react-native';
import {
  ActionButton,
  Card,
  ScreenScrollView,
  SectionHeader,
  useAppTheme,
  useT,
} from '../components/ui';
import { TYPE } from '../theme/tokens';
import { matchGroups, shuffled, type ReviewCard } from './decks';

function rounds(items: ReviewCard[]) {
  return matchGroups(items).map((questions) => ({ questions, terms: shuffled(questions) }));
}

export function Matching({
  items,
  onBack,
  saved,
}: {
  saved?: Saved;
  items: ReviewCard[];
  onBack: () => void;
}) {
  const { colors } = useAppTheme();
  const tr = useT();
  const update = useJournalUpdate(true);
  const params = useLocalSearchParams<Record<string, string>>();
  const [sets, setSets] = useState(() => {
    if (!saved?.groups) return rounds(items);
    const pool = [...items]; // Already restored in saved order by the route.
    return saved.groups.map((size) => {
      const questions = pool.splice(0, size);
      return { questions, terms: shuffled(questions) };
    });
  });
  const [index, setIndex] = useState(saved?.index ?? 0);
  const [selected, select] = useState<{ item: ReviewCard; side: 'question' | 'answer' }>();
  const [done, setDone] = useState(() => items.filter((c) => saved?.matched?.includes(key(c))));
  const [missed, setMissed] = useState(() => items.filter((c) => saved?.missed?.includes(key(c))));
  const [wrong, setWrong] = useState<ReviewCard>();
  const set = sets[index];
  const ids = React.useMemo(() => sets.flatMap((s) => s.questions.map(key)), [sets]);
  const groups = React.useMemo(() => sets.map((s) => s.questions.length), [sets]);
  const total = ids.length;
  React.useEffect(() => {
    const { resume: _, ...route } = params;
    if (set)
      update(() => ({
        saved: {
          params: route,
          title: set.questions[0].lecture.code + ' · Match pairs',
          ids,
          groups,
          index,
          matched: done.map(key),
          missed: missed.map(key),
        },
      }));
    else
      update((j) => ({
        saved: undefined,
        results: [
          {
            label: items[0].lecture.code + ' · Match pairs',
            at: Date.now(),
            right: total - missed.length,
            total,
          },
          ...j.results,
        ].slice(0, 300),
      }));
  }, [index, sets, done, missed]);
  const reset = (pool: ReviewCard[]) => {
    setSets(rounds(pool));
    setIndex(0);
    setDone([]);
    setMissed([]);
    select(undefined);
    setWrong(undefined);
  };
  const choose = (item: ReviewCard, side: 'question' | 'answer') => {
    setWrong(undefined);
    if (!selected || selected.side === side) {
      select(selected?.item === item ? undefined : { item, side });
      return;
    }
    if (selected.item !== item) {
      const question = side === 'question' ? item : selected.item;
      setWrong(side === 'answer' ? item : selected.item);
      if (!missed.includes(question)) setMissed([...missed, question]);
      select({ item: question, side: 'question' });
      return;
    }
    update((j) => record(j, item, !missed.includes(item)));
    setDone([...done, item]);
    select(undefined);
  };
  if (!set)
    return (
      <ScreenScrollView bottomSafeArea contentContainerStyle={{ padding: 16, gap: 16 }}>
        <Card tone="tinted">
          <Text style={[TYPE.h3, { color: colors.textSecondary }]}>{tr('review.pairs')}</Text>
          <Text style={[TYPE.h1, { color: colors.text }]}>
            {total - missed.length} / {total}
          </Text>
        </Card>
        {!!missed.length && (
          <ActionButton
            label={tr('review.repeat')}
            onPress={() =>
              reset(
                sets
                  .filter((s) => s.questions.some((q) => missed.includes(q)))
                  .flatMap((s) => s.questions),
              )
            }
          />
        )}
        <ActionButton label={tr('review.again')} variant="secondary" onPress={() => reset(items)} />
        <ActionButton label={tr('review.return')} variant="ghost" onPress={onBack} />
      </ScreenScrollView>
    );
  return (
    <ScreenScrollView animateStep key={index} bottomSafeArea contentContainerStyle={{ padding: 16, gap: 12 }}>
      <SectionHeader title={tr('review.match') + ' · ' + (index + 1) + ' / ' + sets.length} />
      <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>{tr('review.directions')}</Text>
      {set.questions.map((q, i) => {
        const paired = done.includes(q);
        const active = selected?.side === 'question' && selected.item === q;
        return (
          <Pressable
            key={q.question}
            {...webDataSet({ glass: 'tile', ...(active ? { motion: 'selected' } : {}) })}
            accessibilityRole="button"
            accessibilityState={{ selected: active, disabled: paired }}
            disabled={paired}
            onPress={() => choose(q, 'question')}
            style={{
              borderWidth: 1,
              padding: 12,
              borderRadius: 12,
              gap: 6,
              borderColor: active ? colors.primary : paired ? colors.successBorder : colors.border,
              backgroundColor: active ? colors.primarySoft : colors.surface,
            }}
          >
            <Text style={[TYPE.bodyM, { color: colors.text }]}>
              {i + 1}. {q.question}
            </Text>
            {paired && (
              <Text style={[TYPE.bodyM, { color: colors.successText }]}>✓ {q.answer}</Text>
            )}
          </Pressable>
        );
      })}
      {wrong && (
        <Text accessibilityLiveRegion="polite" style={[TYPE.bodyM, { color: colors.dangerText }]}>
          {tr('review.mismatch')}
        </Text>
      )}
      {set.terms
        .filter((q) => !done.includes(q))
        .map((q) => (
          <ActionButton
            key={q.answer}
            label={q.answer}
            variant={
              wrong === q
                ? 'danger'
                : selected?.side === 'answer' && selected.item === q
                  ? 'primary'
                  : 'secondary'
            }
            onPress={() => choose(q, 'answer')}
          />
        ))}
      {done.length === set.questions.length && (
        <>
          <ActionButton
            label={tr(index + 1 === sets.length ? 'review.finish' : 'review.next')}
            onPress={() => {
              setIndex(index + 1);
              setDone([]);
            }}
          />
          {done.map((q) => (
            <Text key={q.answer} style={[TYPE.bodyM, { color: colors.textSecondary }]}>
              {q.answer} · {q.why}
            </Text>
          ))}
        </>
      )}
    </ScreenScrollView>
  );
}
