import type { Item } from './model';

export const puzzles = {
  mean: 'Mean',
  median: 'Median',
  range: 'Range',
  total: 'Total',
  shortest: 'Shortest path',
  tree: 'Spanning tree',
} as const;
export type Puzzle = keyof typeof puzzles;
export type Visual = { type: Puzzle; values: number[] };
export function isGraph(type: Puzzle) {
  return type === 'shortest' || type === 'tree';
}
export function makePuzzle(type: Puzzle, values: number[]): Item {
  const sorted = [...values].sort((a, b) => a - b);
  const total = values.reduce((a, b) => a + b, 0);
  const [ab, bd, ac, cd] = values;
  const top = ab + bd,
    bottom = ac + cd;
  const largest = sorted[sorted.length - 1];
  const graph = isGraph(type);
  if (
    values.length !== (graph ? 4 : 5) ||
    values.some((v) => !Number.isInteger(v) || v < 1 || v > 99)
  )
    throw Error('Use whole numbers from 1 to 99.');
  const solutions: Record<Puzzle, [string, number, string]> = {
    mean: [
      'What is the mean of the five values?',
      total / 5,
      'Add the heights and divide by five. ' + total + ' ÷ 5 = ' + total / 5 + '.',
    ],
    median: [
      'Find the median value.',
      sorted[2],
      'Sort the values (' + sorted.join(', ') + ') and take the middle one.',
    ],
    range: [
      'What is the range of the values?',
      largest - sorted[0],
      'Subtract the smallest bar from the largest. ' +
        largest +
        ' − ' +
        sorted[0] +
        ' = ' +
        (largest - sorted[0]) +
        '.',
    ],
    total: [
      'What is the combined value of all five bars?',
      total,
      values.join(' + ') + ' = ' + total + '.',
    ],
    shortest: [
      'What is the minimum cost to travel from A to D?',
      Math.min(top, bottom),
      'A → B → D costs ' + top + '. A → C → D costs ' + bottom + '. Choose the smaller cost.',
    ],
    tree: [
      'What is the weight of a minimum spanning tree?',
      total - largest,
      'This graph is a single cycle. Removing one heaviest edge connects all four vertices at cost ' +
        total +
        ' − ' +
        largest +
        ' = ' +
        (total - largest) +
        '.',
    ],
  };
  const [prompt, answer, why] = solutions[type];
  return {
    kind: 'numeric',
    prompt,
    answers: [String(answer)],
    wrong: [],
    clues: [],
    course: graph ? 'COSC 90' : 'MATH 4',
    why,
    visual: { type, values },
  };
}
export function randomPuzzle(type: Puzzle) {
  return makePuzzle(
    type,
    Array.from({ length: isGraph(type) ? 4 : 5 }, () => 1 + Math.floor(Math.random() * 18)),
  );
}
