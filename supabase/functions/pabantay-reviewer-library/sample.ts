// Synthetic data for local development and tests. IDs match the public catalog.
type Topic = [number, string, string, string];
type Bin = [string, string, string];

const examples: Record<number, Topic> = {
  5: [1, 'Big O', 'Which asymptotic notation gives an upper bound?', 'Think of a growth ceiling.'],
  8: [1, 'Breadth-first search', 'Which graph traversal visits neighbors first?', 'Use a queue.'],
  35: [1, 'Máximo Viola', 'Which name illustrates accent-insensitive search?', 'Try removing accents.'],
};
const titles: Record<number, string> = {
  5: 'Time complexity', 7: 'Graph fundamentals', 8: 'Breadth-first traversal',
};
export const accepted: Record<string, string[]> = {
  'Breadth-first search': ['BFS'], 'Depth-first search': ['DFS'],
};
export const practice: [number, string, string, string, string, string][] = [];
export const scenarios: Record<number, [Bin, Bin, string]> = {};

// Five catalog entries are supplementary editions without their own deck.
export const lessonData = Array.from({ length: 61 }, (_, id) => id)
  .filter(id => ![12, 22, 38, 52, 54].includes(id))
  .map(id => {
    const number = ({ 4: '1', 5: '2', 7: '5', 8: '6' } as Record<number, string>)[id] ?? String(id + 1);
    const title = titles[id] ?? 'Sample ' + id;
    const topics = Array.from({ length: 9 }, (_, i): Topic => {
      const n = 10 * id + i;
      return [1, String(n + 1), 'Which integer follows ' + n + '?', 'Add one.'];
    });
    if (examples[id]) topics[0] = examples[id];
    scenarios[id] = [['Even', '2', '4'], ['Odd', '1', '3'], 'Check the remainder after division by two.'];
    return { id, number, title, topics };
  });
