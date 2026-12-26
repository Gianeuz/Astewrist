import React, { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ActionButton, Card, ScreenScrollView, useAppTheme } from '../components/ui';
import { useJournalSelector, useJournalUpdate } from '../learning/Journal';
import { record } from '../learning/model';
import { TYPE } from '../theme/tokens';
import { nativePressStyle } from '../theme/responsive';
import { shuffled, type Lesson, type ReviewCard } from './decks';
import { saveScore, scoreKey, type Game } from './games';
import { bosses, LessonBoss } from './LessonBoss';
import { Assemble, Stars } from './GameBoards';

const energyCost = 2;
const maxLives = 3;

export function BossBattle({
  lesson,
  game,
  next,
  nextTitle,
  back,
}: {
  lesson: Lesson;
  game: Game;
  next?: () => void;
  nextTitle?: string;
  back: () => void;
}) {
  const { colors } = useAppTheme();
  const update = useJournalUpdate();
  const bestScore = useJournalSelector((j) => j.gameBest?.[scoreKey(game, lesson)]);
  const course = lesson.source.code as keyof typeof bosses;
  const boss = bosses[course];
  const [queue, setQueue] = useState<ReviewCard[]>(() => shuffled(lesson.cards));
  const [choices, setChoices] = useState(() => shuffled(queue[0].choices));
  const [lives, setLives] = useState(maxLives);
  const [energy, setEnergy] = useState(1);
  const [hidden, setHidden] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [answer, setAnswer] = useState('');
  const [reviving, setReviving] = useState(false);
  const [repairTries, setRepairTries] = useState(0);
  const lock = useRef(false);
  const card = queue[0];
  const correct = card?.answer === answer;
  const hp = queue.length - Number(correct);
  const total = lesson.cards.length;
  const canSpend = energy >= energyCost;
  const victory = hp === 0;

  function attack(selection: string) {
    if (lock.current) return;
    lock.current = true;
    const ok = selection === card.answer;
    setAnswer(selection);
    setAttempts(attempts + 1);
    if (ok) setEnergy(Math.min(energy + 1, 3));
    else setLives(lives - 1);
    update((old) => {
      const journal = record(old, card, ok, hidden ? 'Hard' : 'Medium');
      if (!ok || queue.length > 1) return journal;
      return { ...journal, ...saveScore(journal, game, lesson, total, attempts + 1) };
    });
  }

  function deal(deck: typeof queue) {
    setQueue(deck);
    if (deck.length) setChoices(shuffled(deck[0].choices));
    setAnswer('');
    setHidden('');
    setReviving(false);
    setRepairTries(0);
    lock.current = false;
  }

  function advance() {
    // A missed card must still be cleared, even after a successful revival.
    deal(correct ? queue.slice(1) : [...queue.slice(1), card]);
  }
  function replay() {
    setLives(maxLives);
    setEnergy(1);
    setAttempts(0);
    deal(shuffled(lesson.cards));
  }

  if (!queue.length)
    return (
      <ScreenScrollView bottomSafeArea contentContainerStyle={{ gap: 14, padding: 16 }}>
        <Card tone="tinted" style={{ gap: 10, alignItems: 'center' }}>
          <Stars right={total} total={attempts} />
          <Text style={[TYPE.h2, { color: colors.text, textAlign: 'center' }]}>
            {boss.name} defeated
          </Text>
          <Text style={[TYPE.bodyM, { color: colors.textSecondary, textAlign: 'center' }]}>
            {lesson.title}
          </Text>
          <Text style={[TYPE.display, { color: colors.text }]}>
            {total} / {attempts}
          </Text>
          <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>
            Hits per attempt · Best {bestScore}%
          </Text>
          <Text style={[TYPE.bodyM, { color: colors.successText, textAlign: 'center' }]}>
            {total === attempts
              ? 'Perfect run! Every answer landed.'
              : 'You solved every question, including the ones you missed.'}
          </Text>
        </Card>
        {next && (
          <ActionButton icon="arrow-forward" label={'Next battle · ' + nextTitle} onPress={next} />
        )}
        <ActionButton
          label="Rematch"
          variant={next ? 'secondary' : 'primary'}
          icon="repeat-outline"
          onPress={replay}
        />
        <ActionButton label="Back to games" variant="ghost" onPress={back} />
      </ScreenScrollView>
    );

  if (reviving)
    return (
      <ScreenScrollView
        key={repairTries}
        bottomSafeArea
        contentContainerStyle={{ gap: 12, padding: 16 }}
      >
        <Text style={[TYPE.h2, { color: colors.text }]}>Repair your shield</Text>
        <Text
          accessibilityLiveRegion="polite"
          style={[TYPE.bodyM, { color: colors.textSecondary }]}
        >
          {repairTries
            ? 'Try again. Rebuild “' + card.answer + '” to recover three hearts.'
            : 'Rebuild the answer you just learned to recover three hearts. Your progress stays intact.'}
        </Text>
        <Assemble
          card={card}
          sentence={false}
          finish={(ok) => {
            if (!ok) return setRepairTries(repairTries + 1);
            setLives(maxLives);
            advance();
          }}
        />
        <ActionButton label="Restart battle" variant="ghost" onPress={replay} />
      </ScreenScrollView>
    );

  return (
    <ScreenScrollView bottomSafeArea contentContainerStyle={{ gap: 12, padding: 16 }}>
      <Text style={[TYPE.h3, { color: colors.text }]}>
        {lesson.number} · {lesson.title}
      </Text>
      <View style={{ backgroundColor: '#112650', borderRadius: 18, padding: 14, gap: 10 }}>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <LessonBoss
            course={course}
            size={82}
            state={victory ? 'defeated' : correct ? 'hit' : answer ? 'attack' : 'ready'}
          />
          <View style={{ flex: 1, gap: 7 }}>
            <Text style={[TYPE.h3, { color: '#fff' }]}>{boss.name}</Text>
            <View
              accessibilityRole="progressbar"
              accessibilityLabel="Boss health"
              accessibilityValue={{ now: hp, min: 0, max: total }}
              style={{ flexDirection: 'row', gap: 3 }}
            >
              {lesson.cards.map((_, i) => (
                <View
                  key={i}
                  style={{
                    flex: 1,
                    borderRadius: 3,
                    height: 9,
                    backgroundColor: i < hp ? boss.color : '#385078',
                  }}
                />
              ))}
            </View>
            <Text style={[TYPE.bodyS, { color: '#C1D6FA' }]}>
              {hp} / {total} HP
            </Text>
          </View>
        </View>
        <View
          style={{
            borderTopWidth: 1,
            borderColor: '#304978',
            paddingTop: 10,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5,
            flexWrap: 'wrap',
          }}
        >
          <Text style={[TYPE.bodyM, { color: '#fff' }]}>You</Text>
          <View
            accessible
            accessibilityLabel={lives + ' hearts left'}
            style={{ flexDirection: 'row', gap: 3, marginRight: 'auto' }}
          >
            {[1, 2, 3].map((n) => (
              <Ionicons
                key={n}
                name={n <= lives ? 'heart' : 'heart-outline'}
                color={n <= lives ? '#FF829D' : '#9AAFD1'}
                size={19}
              />
            ))}
          </View>
          <Ionicons name="flash" size={17} color="#FFD06C" />
          <Text style={[TYPE.bodyS, { color: '#FFE4A3' }]}>Energy {energy}/3</Text>
        </View>
      </View>
      {answer ? (
        <>
          <Card tone={correct ? 'tinted' : 'warm'} style={{ gap: 8 }} animateIn>
            <Text
              accessibilityLiveRegion="polite"
              style={[TYPE.h3, { color: correct ? colors.successText : colors.warningText }]}
            >
              {victory
                ? 'Final hit!'
                : correct
                  ? 'Hit! −1 boss HP'
                  : !lives
                    ? 'Out of hearts · Repair to continue'
                    : '−1 heart · This question will return'}
            </Text>
            <Text style={[TYPE.bodyM, { color: colors.text }]}>{card.question}</Text>
            {!correct && (
              <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
                Your pick · {answer}
              </Text>
            )}
            <Text style={[TYPE.h3, { color: colors.focusRing }]}>{card.answer}</Text>
            <Text style={[TYPE.bodyM, { color: colors.text }]}>{card.why}</Text>
            {card.pages && (
              <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
                PDF · p. {card.pages}
              </Text>
            )}
          </Card>
          <ActionButton
            label={victory ? 'See results' : !lives ? 'Repair shield' : 'Next turn'}
            icon={!lives ? 'shield-outline' : 'arrow-forward'}
            onPress={() => (!lives ? setReviving(true) : advance())}
          />
        </>
      ) : (
        <>
          <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>
            {attempts === 0
              ? 'Tap the right answer to hit the boss and earn energy. A miss costs one heart.'
              : 'Choose your attack.'}
          </Text>
          <Text style={[TYPE.h3, { color: colors.text }]}>{card.question}</Text>
          {choices.map((choice, i) => (
            <Pressable
              key={choice}
              accessibilityRole="button"
              disabled={choice === hidden}
              accessibilityLabel={choice === hidden ? 'Removed wrong answer' : choice}
              onPress={() => attack(choice)}
              style={({ pressed }) => [
                {
                  backgroundColor: pressed ? colors.primarySoft : colors.surface,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: colors.borderStrong,
                  padding: 11,
                  flexDirection: 'row',
                  gap: 12,
                  alignItems: 'center',
                  opacity: choice === hidden ? 0.45 : 1,
                },
                nativePressStyle(pressed),
              ]}
            >
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 9,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: colors.primarySoft,
                }}
              >
                <Text style={[TYPE.bodyM, { color: colors.focusRing }]}>{'ABC'[i]}</Text>
              </View>
              <Text
                style={[
                  TYPE.bodyM,
                  {
                    flex: 1,
                    color: colors.text,
                    textDecorationLine: choice === hidden ? 'line-through' : 'none',
                  },
                ]}
              >
                {choice}
              </Text>
            </Pressable>
          ))}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <ActionButton
              label="Scan"
              compact
              variant="secondary"
              icon="scan-outline"
              disabled={!canSpend || !!hidden}
              style={{ flex: 1 }}
              onPress={() => {
                setEnergy(energy - energyCost);
                setHidden(shuffled(choices.filter((choice) => choice !== card.answer))[0]);
              }}
            />
            <ActionButton
              label="Heal"
              compact
              variant="secondary"
              icon="heart-outline"
              disabled={!canSpend || lives === maxLives}
              style={{ flex: 1 }}
              onPress={() => {
                setEnergy(energy - energyCost);
                setLives(lives + 1);
              }}
            />
          </View>
          <Text style={[TYPE.bodyS, { color: colors.textSecondary, textAlign: 'center' }]}>
            Spend 2 energy to remove one wrong choice or restore one heart.
          </Text>
        </>
      )}
    </ScreenScrollView>
  );
}
