import { shuffled, type Lesson, type ReviewCard } from './decks';
import { scenarios } from './scenarios';
import { percent, type Journal } from '../learning/model';

export const games = [
  {
    id: 'quest',
    title: 'Lesson Quest',
    icon: 'map-outline',
    info: 'Mix puzzles and cases, from the first topic to the last.',
  },
  {
    id: 'boss',
    title: 'Boss Battle',
    icon: 'flash-outline',
    info: 'Defeat the lesson boss. Earn energy to heal or remove a wrong answer.',
  },
  {
    id: 'sort',
    title: 'Case Sort',
    icon: 'file-tray-stacked-outline',
    info: 'Swipe examples into the right category.',
  },
  {
    id: 'forge',
    title: 'Word Forge',
    icon: 'extension-puzzle-outline',
    info: 'Build the answer from scrambled tiles.',
  },
  {
    id: 'rescue',
    title: 'Letter Rescue',
    icon: 'heart-outline',
    info: 'Find the term before four misses.',
  },
  {
    id: 'hunt',
    title: 'Concept Hunt',
    icon: 'locate-outline',
    info: 'Find each clue’s answer on the board.',
  },
  {
    id: 'swap',
    title: 'Spot the Swap',
    icon: 'swap-vertical-outline',
    info: 'Repair two mixed-up answers.',
  },
  {
    id: 'reason',
    title: 'Reason Builder',
    icon: 'layers-outline',
    info: 'Rebuild the explanation in order.',
  },
] as const;
export type Game = (typeof games)[number];

export const scoreKey = (game: Game, lesson: Lesson) => game.id + '/' + lesson.id;

export function starsFor(score: number) {
  return score === 100 ? 3 : score >= 75 ? 2 : score >= 50 ? 1 : 0;
}

export function saveScore(
  journal: Journal,
  game: Game,
  lesson: Lesson,
  right: number,
  total: number,
) {
  const id = scoreKey(game, lesson);
  const best = Math.max(journal.gameBest?.[id] ?? 0, percent(right, total));
  const summary = {
    at: Date.now(),
    label: [lesson.source.code, lesson.title, game.title].join(' · '),
    right,
    total,
  };
  return {
    gameBest: { ...journal.gameBest, [id]: best },
    results: [summary, ...journal.results].slice(0, 300),
  };
}

export type Turn =
  | { kind: 'sort'; prompt: string; answer: string; bins: string[]; why: string }
  | { kind: 'forge' | 'rescue' | 'reason'; card: ReviewCard }
  | { kind: 'hunt'; card: ReviewCard; board: ReviewCard[] }
  | { kind: 'swap'; group: ReviewCard[] };

export function rounds(lesson: Lesson, game: Exclude<Game['id'], 'boss'>): Turn[] {
  const { checks, cards } = lesson;
  const [a, b, why] = scenarios[lesson.id];
  const cases = shuffled(
    [a, b].flatMap(([answer, ...examples]) =>
      examples.map((prompt) => ({
        kind: 'sort' as const,
        prompt,
        answer,
        bins: [a[0], b[0]],
        why,
      })),
    ),
  );
  switch (game) {
    case 'sort':
      return cases;
    case 'hunt': {
      // Lesson checks have distinct terms. Extra quiz prompts can repeat those terms.
      const board = shuffled(checks);
      return shuffled(checks).map((card) => ({ kind: 'hunt', card, board }));
    }
    case 'swap': {
      const pool = shuffled(checks);
      const turns: Turn[] = [];
      // Leave at least three pairs on the final board so the swap isn't a given.
      while (pool.length)
        turns.push({ kind: 'swap', group: pool.splice(0, pool.length <= 5 ? pool.length : 3) });
      return turns;
    }
    case 'quest': {
      const kinds = ['forge', 'reason', 'rescue'] as const;
      const turns: Turn[] = cards.map((card, i) => ({ kind: kinds[i % kinds.length], card }));
      // Space application examples between topics, ending with a case.
      cases.forEach((item, i) =>
        turns.splice(Math.ceil((cards.length * (i + 1)) / cases.length) + i, 0, item),
      );
      return turns;
    }
    default:
      return cards.map((card) => ({ kind: game, card }));
  }
}

export function tiles(text: string, sentence: boolean) {
  const units = sentence ? text.split(/\s+/) : Array.from(text);
  const size = Math.ceil(units.length / (sentence ? 4 : 7));
  const parts: string[] = [];
  for (let i = 0; i < units.length; i += size)
    parts.push(units.slice(i, i + size).join(sentence ? ' ' : ''));
  const mix = shuffled(parts);
  if (parts.every((part, i) => part === mix[i])) mix.push(mix.shift()!);
  return mix;
}

export function letterBoard(answer: string) {
  const letters = [
    ...new Set(Array.from(answer.toUpperCase()).filter((ch) => /[\p{L}\p{N}]/u.test(ch))),
  ];
  const pool = Array.from(/^\d+$/.test(answer) ? '0123456789' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  const extra = shuffled(pool.filter((ch) => !letters.includes(ch))).slice(0, 8);
  return { letters, keys: [...letters, ...extra].sort() };
}
