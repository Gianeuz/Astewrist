import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import {
  ActionButton,
  Card,
  ScreenScrollView,
  SectionHeader,
  useAppTheme,
  useT,
} from '../components/ui';
import { TYPE } from '../theme/tokens';
import { matches, shuffled, type ReviewCard, type Lesson, type Activity } from './decks';
import { Matching } from './Matching';
import { LectureLink, LibraryAccess } from './LectureLink';

type Props = { scope: Lesson[]; mode: Activity; onBack: () => void };
export function Study({ scope, mode, onBack }: Props) {
  if (mode === 'match') return <Matching items={scope.flatMap((l) => l.checks)} onBack={onBack} />;
  return <Questions scope={scope} mode={mode} onBack={onBack} />;
}
function Questions({ scope, mode, onBack }: Props) {
  const quiz = mode === 'quiz';
  const typed = mode === 'recall';
  const graded = quiz || typed;
  const all = scope.flatMap((l) => (quiz || mode === 'cards' ? l.cards : l.checks));
  const round = (items: ReviewCard[]) =>
    mode === 'guide'
      ? items
      : shuffled(items).map((item) => ({ ...item, choices: shuffled(item.choices) }));
  const [draft, setDraft] = useState('');
  const [hint, setHint] = useState(false);
  const { colors } = useAppTheme();
  const tr = useT();

  const [deck, setDeck] = useState(() => round(all));
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [missed, setMissed] = useState<ReviewCard[]>([]);
  const card = deck[index];
  const retry = (items: ReviewCard[]) => {
    setDeck(round(items));
    setIndex(0);
    setAnswer('');
    setDraft('');
    setHint(false);
    setMissed([]);
  };
  const next = (again: boolean) => {
    if (again) setMissed([...missed, card]);
    setIndex(index + 1);
    setAnswer('');
    setDraft('');
    setHint(false);
  };
  const correct = card && (typed ? matches(answer, card.answer) : answer === card.answer);
  const current = scope.find((l) => l.id === card?.lecture.id);
  const submit = () => {
    if (draft.trim() && !answer) setAnswer(draft.trim());
  };
  return (
    <ScreenScrollView key={index} bottomSafeArea contentContainerStyle={{ padding: 16, gap: 16 }}>
      {!card ? (
        <>
          <Card tone="tinted" style={{ gap: 12, alignItems: 'center' }}>
            <Text style={[TYPE.h3, { color: colors.textSecondary }]}>
              {tr(graded ? 'review.scoreTotal' : 'review.reviewed')}
            </Text>
            <Text style={[TYPE.h1, { color: colors.text }]}>
              {graded ? deck.length - missed.length : deck.length} / {deck.length}
            </Text>
          </Card>
          {missed.length > 0 && (
            <ActionButton
              label={tr(graded ? 'review.retry' : 'review.revisit') + ' · ' + missed.length}
              onPress={() => retry(missed)}
            />
          )}
          <ActionButton label={tr('review.again')} variant="secondary" onPress={() => retry(all)} />
          <ActionButton label={tr('review.return')} variant="ghost" onPress={onBack} />
        </>
      ) : (
        <>
          <SectionHeader title={tr(`review.${mode}`) + ' · ' + (index + 1) + ' / ' + deck.length} />
          <View style={{ height: 5, borderRadius: 5, backgroundColor: colors.surfaceMuted }}>
            <View
              style={{
                height: 5,
                borderRadius: 5,
                backgroundColor: colors.primary,
                width: `${(100 * (index + 1)) / deck.length}%`,
              }}
            />
          </View>
          <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
            {current?.number} · {current?.title}
            {card.pages ? ' · p. ' + card.pages : ''}
          </Text>
          <Card style={{ gap: 16 }}>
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
                <ActionButton
                  label={tr('review.check')}
                  disabled={!draft.trim()}
                  onPress={submit}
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
                    accessibilityRole="button"
                    disabled={!!answer}
                    onPress={() => setAnswer(choice)}
                    style={({ pressed }) => ({
                      padding: 14,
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
                          color: right
                            ? colors.successText
                            : wrong
                              ? colors.dangerText
                              : colors.text,
                        },
                      ]}
                    >
                      {right ? '✓ ' : wrong ? '✕ ' : ''}
                      {choice}
                    </Text>
                  </Pressable>
                );
              })}
            {!!answer && (
              <View accessibilityLiveRegion="polite" style={{ gap: 6 }}>
                {graded && (
                  <Text
                    style={[TYPE.h3, { color: correct ? colors.successText : colors.dangerText }]}
                  >
                    {tr(correct ? 'review.correct' : 'review.wrong')}
                  </Text>
                )}
                {(!quiz || !correct) && (
                  <Text style={[TYPE.h3, { color: colors.text }]}>{card.answer}</Text>
                )}
                <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>{card.why}</Text>
              </View>
            )}
          </Card>
          {!graded && !answer && (
            <ActionButton label={tr('review.show')} onPress={() => setAnswer(card.answer)} />
          )}
          {!!answer && (
            <>
              {graded ? (
                <ActionButton
                  label={tr(index + 1 === deck.length ? 'review.finish' : 'review.next')}
                  onPress={() => next(!correct)}
                />
              ) : (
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
              <SectionHeader title={tr('review.source')} />
              <LectureLink lecture={card.lecture} />
              <LibraryAccess />
            </>
          )}
        </>
      )}
    </ScreenScrollView>
  );
}
