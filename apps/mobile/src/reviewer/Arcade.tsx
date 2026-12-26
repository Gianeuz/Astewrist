import React, { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { ActionButton, Card, ListRow, ScreenScrollView, useAppTheme } from '../components/ui';
import { Bar } from '../exam/Widgets';
import { useJournalSelector, useJournalUpdate } from '../learning/Journal';
import { percent, record } from '../learning/model';
import { TYPE } from '../theme/tokens';
import { subjects, type Lesson } from './decks';
import { Explanation, GameBoard, Hint, Stars } from './GameBoards';
import { BossBattle } from './BossBattle';
import { LessonBoss, bosses } from './LessonBoss';
import { games, rounds, saveScore, scoreKey, starsFor, type Game, type Turn } from './games';

const content = { padding: 16, gap: 14 };

export function GameLink({ course, lesson }: { course?: string; lesson?: string }) {
  const router = useRouter();
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() =>
        router.push({
          pathname: '/reviewer',
          params: { mode: 'games', ...(course ? { course, lesson: lesson ?? 'all' } : {}) },
        })
      }
      style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}
    >
      <Card tone="tinted" style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Ionicons name="game-controller" size={28} color={colors.focusRing} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[TYPE.h3, { color: colors.text }]}>Lesson games</Text>
          <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
            Take on a boss, play a puzzle or start Lesson Quest.
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.focusRing} />
      </Card>
    </Pressable>
  );
}

export function Arcade({
  scope,
  gameId,
  back,
}: {
  scope: Lesson[];
  gameId?: string;
  back: () => void;
}) {
  const { colors } = useAppTheme();
  const router = useRouter();
  const best = useJournalSelector((j) => j.gameBest) ?? {};
  const game = games.find((g) => g.id === gameId);
  const course = scope[0]?.source.code;
  const single = scope.length === 1;
  const [choosing, setChoosing] = useState(false);
  const start = (g: Game) =>
    Math.max(
      0,
      scope.findIndex((l) => best[scoreKey(g, l)] === undefined),
    );
  // Freeze the starting lesson while a score is saved.
  const [index, setIndex] = useState(() => (game ? start(game) : 0));
  if (!course)
    return (
      <ScreenScrollView bottomSafeArea contentContainerStyle={content}>
        <Text style={[TYPE.h2, { color: colors.text }]}>Choose a subject</Text>
        <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>
          Play through a subject in order or choose a single lesson.
        </Text>
        <View style={{ gap: 8 }}>
          {subjects.map(([code, title, icon]) => (
            <Card key={code} tone="tinted" style={{ padding: 0 }}>
              <ListRow
                title={code}
                subtitle={title}
                leading={
                  <View style={{ width: 24, marginLeft: 12, alignItems: 'center' }}>
                    <Ionicons name={icon} size={20} color={colors.focusRing} />
                  </View>
                }
                trailing={
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={colors.textMuted}
                    style={{ marginRight: 12 }}
                  />
                }
                onPress={() =>
                  router.push({
                    pathname: '/reviewer',
                    params: { course: code, mode: 'games', lesson: 'all' },
                  })
                }
              />
            </Card>
          ))}
        </View>
      </ScreenScrollView>
    );
  if (game) {
    const current = scope[index];
    const next = index + 1;
    const props = {
      lesson: current,
      back,
      next: next >= scope.length ? undefined : () => setIndex(next),
      nextTitle: scope[next]?.title,
    };
    return game.id === 'boss' ? (
      <BossBattle key={current.id} game={game} {...props} />
    ) : (
      <Play key={current.id} game={game} {...props} />
    );
  }
  const code = course as keyof typeof bosses;
  const collected = (lesson: Lesson) =>
    games.reduce((n, g) => n + starsFor(best[scoreKey(g, lesson)] ?? 0), 0);
  const available = games.length * 3;
  function entry(g: Game) {
    const completed = scope.filter((l) => best[scoreKey(g, l)] !== undefined).length;
    const featured = g.id === 'quest';
    const battle = g.id === 'boss';
    const status = single
      ? completed
        ? 'Best · ' + best[scoreKey(g, scope[0])] + '%'
        : ''
      : completed + ' / ' + scope.length + ' lessons';
    return (
      <Pressable
        key={g.id}
        accessibilityRole="button"
        onPress={() =>
          router.push({
            pathname: '/reviewer',
            params: {
              course,
              lesson: single ? String(scope[0].id) : 'all',
              mode: 'games',
              game: g.id,
            },
          })
        }
        style={({ pressed }) => ({
          flexBasis: featured || battle ? '100%' : '46%',
          flexGrow: 1,
          opacity: pressed ? 0.75 : 1,
        })}
      >
        {battle ? (
          <View
            style={{
              backgroundColor: '#112650',
              padding: 14,
              borderRadius: 16,
              gap: 12,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <LessonBoss course={code} size={76} />
            <View style={{ flex: 1, gap: 5 }}>
              <Text style={[TYPE.h3, { color: '#FFFFFF' }]}>{g.title}</Text>
              <Text style={[TYPE.bodyS, { color: '#D3E3FF' }]}>
                Face {bosses[code].name}. Charge up with each correct answer.
              </Text>
              <Text style={[TYPE.bodyS, { color: bosses[code].color }]}>
                {status || 'Start battle'}
              </Text>
            </View>
            <Ionicons name="play-circle" size={26} color={bosses[code].color} />
          </View>
        ) : (
          <Card tone={featured ? 'tinted' : 'default'} style={{ flex: 1, gap: 8, padding: 14 }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Ionicons
                name={g.icon}
                size={24}
                color={
                  featured
                    ? colors.focusRing
                    : g.id === 'rescue'
                      ? colors.dangerText
                      : colors.successText
                }
              />
              <Ionicons name="play-circle" size={22} color={colors.focusRing} />
            </View>
            <Text style={[TYPE.h3, { color: colors.text }]}>{g.title}</Text>
            <Text style={[TYPE.bodyS, { color: colors.textSecondary, flexGrow: 1 }]}>{g.info}</Text>
            {!!status && <Text style={[TYPE.bodyS, { color: colors.focusRing }]}>{status}</Text>}
            {featured && !single && (
              <>
                <Bar value={percent(completed, scope.length)} />
                <Text style={[TYPE.bodyM, { color: colors.text }]}>
                  {completed === scope.length ? 'Replay' : completed ? 'Continue' : 'Start'} ·{' '}
                  {scope[start(g)].title}
                </Text>
              </>
            )}
          </Card>
        )}
      </Pressable>
    );
  }
  return (
    <ScreenScrollView bottomSafeArea contentContainerStyle={content}>
      <Text style={[TYPE.h2, { color: colors.text }]}>
        {single ? scope[0].title : subjects.find((s) => s[0] === course)?.[1]}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
        <Text style={[TYPE.bodyM, { color: colors.textSecondary, flexGrow: 1 }]}>
          {single ? 'Lesson ' + scope[0].number : scope.length + ' lessons'}
        </Text>
        <Ionicons name="star" size={16} color={colors.amber} />
        <Text style={[TYPE.bodyM, { color: colors.text }]}>
          {scope.reduce((n, l) => n + collected(l), 0)} / {available * scope.length} stars
        </Text>
      </View>
      {!single && (
        <ActionButton
          variant="secondary"
          label={choosing ? 'Show all games' : 'Choose a lesson'}
          icon={choosing ? 'game-controller-outline' : 'list-outline'}
          onPress={() => setChoosing(!choosing)}
        />
      )}
      {choosing ? (
        scope.map((l) => (
          <Pressable
            key={l.id}
            accessibilityRole="button"
            style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}
            onPress={() =>
              router.push({
                pathname: '/reviewer',
                params: { course, lesson: String(l.id), mode: 'games' },
              })
            }
          >
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14 }}>
              <Text style={[TYPE.bodyM, { color: colors.text, flex: 1 }]}>
                {l.number} · {l.title}
              </Text>
              <Ionicons name="star" size={15} color={colors.amber} />
              <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
                {collected(l)} / {available}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </Card>
          </Pressable>
        ))
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{games.map(entry)}</View>
      )}
      <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
        Your best full round in each game earns one star at 50%, two at 75% and three at 100%.
      </Text>
    </ScreenScrollView>
  );
}

function Play({
  lesson,
  game,
  back,
  next,
  nextTitle,
}: {
  lesson: Lesson;
  game: Exclude<Game, { id: 'boss' }>;
  back: () => void;
  next?: () => void;
  nextTitle?: string;
}) {
  const { colors } = useAppTheme();
  const update = useJournalUpdate();
  const router = useRouter();
  const [turns, setTurns] = useState(() => rounds(lesson, game.id));
  const [position, setPosition] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [missed, setMissed] = useState<Turn[]>([]);
  const [retry, setRetry] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; attempt?: string }>();
  const locked = useRef(false);
  const turn = turns[position];
  const right = position + Number(!!result) - missed.length;
  const last = position === turns.length - 1;
  const id = scoreKey(game, lesson);
  const bestScore = useJournalSelector((j) => j.gameBest?.[id]);

  function finish(ok: boolean, attempt?: string) {
    if (locked.current) return;
    locked.current = true;
    setResult({ ok, attempt });
    setStreak(ok ? streak + 1 : 0);
    if (ok) setBestStreak(Math.max(bestStreak, streak + 1));
    if (!ok) setMissed([...missed, turn]);
    update((old) => {
      // Only direct recall games measure individual card performance.
      const journal =
        turn.kind === 'hunt' || turn.kind === 'forge' || turn.kind === 'rescue'
          ? record(old, turn.card, ok)
          : old;
      if (!last || retry) return journal;
      return { ...journal, ...saveScore(journal, game, lesson, right + Number(ok), turns.length) };
    });
  }
  function restart(onlyMissed: boolean) {
    setTurns(onlyMissed ? missed : rounds(lesson, game.id));
    setPosition(0);
    setMissed([]);
    setRetry(onlyMissed);
    setStreak(0);
    setBestStreak(0);
    setResult(undefined);
    locked.current = false;
  }
  if (!turn)
    return (
      <ScreenScrollView bottomSafeArea contentContainerStyle={content}>
        <Card tone="tinted" style={{ alignItems: 'center', gap: 10 }}>
          <Stars right={right} total={turns.length} />
          <Text style={[TYPE.h2, { color: colors.text, textAlign: 'center' }]}>{lesson.title}</Text>
          <Text style={[TYPE.display, { color: colors.text }]}>
            {right} / {turns.length}
          </Text>
          <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>
            {retry ? 'Retry' : game.title} · Best full round {bestScore}%
          </Text>
          <Text style={[TYPE.bodyM, { color: colors.successText }]}>
            Best streak · {bestStreak}
          </Text>
        </Card>
        {!!missed.length && (
          <ActionButton
            label={'Retry missed · ' + missed.length}
            icon="refresh-outline"
            onPress={() => restart(true)}
          />
        )}
        {next && (
          <ActionButton label={'Next lesson · ' + nextTitle} icon="arrow-forward" onPress={next} />
        )}
        {game.id === 'quest' && (
          <ActionButton
            label="Challenge the lesson boss"
            icon="flash-outline"
            variant={next ? 'secondary' : 'primary'}
            onPress={() =>
              router.replace({
                pathname: '/reviewer',
                params: {
                  course: lesson.source.code,
                  lesson: String(lesson.id),
                  mode: 'games',
                  game: 'boss',
                },
              })
            }
          />
        )}
        <ActionButton
          label="Replay lesson"
          variant="secondary"
          icon="repeat-outline"
          onPress={() => restart(false)}
        />
        <ActionButton label="Back to games" variant="ghost" onPress={back} />
      </ScreenScrollView>
    );
  return (
    <ScreenScrollView
      key={position + '/' + !!result}
      bottomSafeArea
      animateStep
      contentContainerStyle={content}
    >
      <Text style={[TYPE.h3, { color: colors.text }]}>
        {lesson.number} · {lesson.title}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <Text style={[TYPE.bodyS, { color: colors.focusRing, flexGrow: 1 }]}>
          {games.find((g) => g.id === turn.kind)?.title} · {position + 1}/{turns.length}
        </Text>
        <Ionicons name="flame" size={16} color={colors.warningText} />
        <Text style={[TYPE.bodyS, { color: colors.text }]}>
          {streak} streak · {right} correct
        </Text>
      </View>
      <View
        style={{ flexDirection: 'row', gap: 4 }}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: turns.length, now: position + Number(!!result) }}
      >
        {turns.map((item, i) => {
          const complete = i < position + Number(!!result);
          return (
            <View
              key={i}
              style={{
                flex: 1,
                height: 7,
                borderRadius: 4,
                backgroundColor: complete
                  ? missed.includes(item)
                    ? colors.warning
                    : colors.success
                  : i === position
                    ? colors.primary
                    : colors.borderStrong,
              }}
            />
          );
        })}
      </View>
      {result ? (
        <>
          <Explanation turn={turn} streak={streak} {...result} />
          <ActionButton
            label={last ? 'See results' : 'Next puzzle'}
            icon="arrow-forward"
            onPress={() => {
              setPosition(position + 1);
              setResult(undefined);
              locked.current = false;
            }}
          />
        </>
      ) : (
        <>
          <GameBoard
            turn={turn}
            finish={finish}
            found={turns
              .slice(0, position)
              .flatMap((t) => (t.kind === 'hunt' && !missed.includes(t) ? [t.card] : []))}
          />
          <Hint turn={turn} />
          <ActionButton
            variant="ghost"
            label="Show answer · counts as missed"
            onPress={() => finish(false)}
          />
        </>
      )}
    </ScreenScrollView>
  );
}
