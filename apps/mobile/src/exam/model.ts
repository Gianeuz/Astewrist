import { matches, shuffled, type ReviewCard } from '../reviewer/decks';
import { key, record, type Journal } from '../learning/model';

export const formats = {
  choice: 'Multiple choice',
  truth: 'True or false',
  recall: 'Identification',
  blank: 'Fill in the blank',
  multiple: 'Select all',
  match: 'Matching',
  list: 'Enumeration',
  order: 'Sequencing',
  essay: 'Written response',
  numeric: 'Numerical problem',
} as const;
export type Kind = keyof typeof formats;
export const kinds = Object.keys(formats) as Kind[];
export type Item = {
  visual?: import('./visual').Visual;
  kind: Kind;
  prompt: string;
  answers: string[];
  wrong: string[];
  clues: string[];
  why: string;
  course: string;
  source?: string;
};
export type Paper = {
  name: string;
  items: Item[];
  minutes: number;
  target: number;
  instant: boolean;
  shuffle: boolean;
};
export type Attempt = {
  paper: Paper;
  index: number;
  end?: number;
  responses: string[][];
  options: string[][];
  checked: boolean[];
  flags: boolean[];
  grades: (boolean | null)[];
  submitted: boolean;
};

export const defaults: Paper = {
  name: 'My exam',
  items: [],
  minutes: 0,
  target: 75,
  instant: true,
  shuffle: true,
};
export const isGroup = (kind: Kind) => ['match', 'list', 'multiple'].includes(kind);
export const isNumber = (s: string) =>
  /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s.trim()) && Number.isFinite(Number(s));
const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
const unique = (items: string[]) => [...new Map(items.map((x) => [norm(x), x])).values()];

export function validate(i: Item) {
  if (!i.prompt.trim() || !i.answers.length || i.answers.some((a) => !a.trim()))
    return 'Add a question and its answer.';
  if (i.kind === 'numeric' && !isNumber(i.answers[0])) return 'Enter a number as the answer.';
  if (i.kind === 'truth' && !['True', 'False'].includes(i.answers[0]))
    return 'Choose True or False.';
  if (i.kind === 'order' && i.answers.length < 2) return 'Enter at least two steps.';
  if (isGroup(i.kind) && i.answers.length < 2) return 'Enter at least two correct answers.';
  if (i.kind === 'match' && i.clues.length !== i.answers.length)
    return 'Add one clue per answer, in the same order.';
  if (['choice', 'multiple'].includes(i.kind) && !i.wrong.length)
    return 'Add at least one incorrect option.';
  const all = [...i.answers, ...i.wrong];
  if (unique(all).length !== all.length) return 'Use distinct answers and options.';
  return '';
}

export function buildItems(pool: ReviewCard[], types: Kind[], count: number, random: boolean) {
  const bank = random ? shuffled(pool) : pool;
  const items: Item[] = [];
  const remaining = new Set(types);
  const groups = new Set<string>();
  for (const card of bank) {
    if (items.length >= count) break;
    const { question, answer, why, lecture } = card;
    const same = bank.filter(
      (c) => c.lecture.code === lecture.code && c !== card && c.question !== question,
    );
    const wrong = unique(card.choices.filter((v) => norm(v) !== norm(answer)));
    const group = [card];
    // Nearby prompts rotate with the draw instead of repeating the same two clues.
    const offset = items.length % (same.length || 1);
    for (const c of [...same.slice(offset), ...same.slice(0, offset)]) {
      if (group.length >= 3) break;
      if (!group.some((g) => norm(g.answer) === norm(c.answer))) group.push(c);
    }
    const words = answer.trim().split(/\s+/);
    const steps = words.length > 1 ? words : Array.from(answer);
    const can = (k: Kind) => {
      if (k === 'numeric') return isNumber(answer);
      if (k === 'order')
        return steps.length > 1 && steps.length <= 12 && unique(steps).length === steps.length;
      if (k === 'choice' || k === 'truth') return !!wrong.length;
      if (isGroup(k))
        return (
          group.length > 1 &&
          (k !== 'multiple' ||
            same.some((c) => !group.some((g) => norm(g.answer) === norm(c.answer))))
        );
      return true;
    };
    const kind = [...remaining].find(can) ?? types.find(can);
    if (!kind) continue;
    remaining.delete(kind);
    // Rotate the mix even when a rare format has no eligible source yet.
    remaining.add(kind);
    const item: Item = {
      kind,
      prompt: question,
      answers: [answer],
      wrong: [],
      clues: [],
      why,
      course: lecture.code,
      source: key(card),
    };
    if (kind === 'choice') item.wrong = wrong;
    if (kind === 'truth') {
      const yes = Math.random() < 0.5;
      item.prompt = question + '\n\nProposed answer · ' + (yes ? answer : wrong[0]);
      item.answers = [yes ? 'True' : 'False'];
      item.why = answer + ' — ' + why;
    }
    if (kind === 'order') {
      item.answers = steps;
      item.prompt =
        question +
        '\n\n' +
        (words.length > 1 ? 'Build the answer in word order.' : 'Spell the answer in order.');
    }
    if (kind === 'essay') {
      item.prompt = question + ' Explain your reasoning.';
      item.answers = [answer + ' — ' + why];
      item.why = '';
    }
    if (isGroup(kind)) {
      const signature = kind + JSON.stringify(group.map(key).sort());
      if (groups.has(signature)) continue;
      groups.add(signature);
      item.answers = group.map((c) => c.answer);
      item.clues = group.map((c) => c.question);
      item.prompt =
        kind === 'match'
          ? 'Pair each clue with its answer.'
          : kind === 'list'
            ? 'List the answers to these clues in any order.'
            : 'Select every answer that solves one of these clues.';
      if (kind === 'multiple')
        item.wrong = unique(same.map((c) => c.answer))
          .filter((v) => !item.answers.some((a) => norm(a) === norm(v)))
          .slice(0, 2);
      item.why = group.map((c, i) => i + 1 + '. ' + c.answer + ' — ' + c.why).join('\n');
      delete item.source;
    }
    if (!validate(item)) items.push(item);
  }
  return items;
}

export function start(paper: Paper, now = Date.now()): Attempt {
  const items = paper.shuffle ? shuffled(paper.items) : paper.items;
  function options(i: Item) {
    if (i.kind === 'truth') return ['True', 'False'];
    if (!['match', 'order', 'multiple', 'choice'].includes(i.kind)) return [];
    const drawn = shuffled([...i.answers, ...i.wrong]);
    if ((i.kind === 'match' || i.kind === 'order') && drawn.every((v, n) => v === i.answers[n]))
      drawn.push(drawn.shift()!);
    return drawn;
  }
  return {
    paper: { ...paper, items },
    index: 0,
    end: paper.minutes ? now + paper.minutes * 60000 : undefined,
    responses: items.map(() => []),
    checked: items.map(() => false),
    flags: items.map(() => false),
    grades: items.map(() => null),
    submitted: false,
    options: items.map(options),
  };
}

function sameAnswer(value: string, answer: string) {
  if (isNumber(answer)) return isNumber(value) && Number(value) === Number(answer);
  return (
    norm(value) === norm(answer) ||
    (Object.hasOwn(Object.prototype, answer) ? false : matches(value, answer))
  );
}
export function grade(i: Item, values: string[]): boolean {
  if (!values.length || values.some((v) => !v.trim())) return false;
  if (i.kind === 'list' || i.kind === 'multiple') {
    const left = [...i.answers];
    for (const v of values) {
      const p = left.findIndex((a) => (i.kind === 'list' ? sameAnswer(v, a) : v === a));
      if (p < 0) return false;
      left.splice(p, 1);
    }
    return !left.length;
  }
  if (['numeric', 'recall', 'blank'].includes(i.kind)) return sameAnswer(values[0], i.answers[0]);
  return i.answers.length === values.length && values.every((v, n) => v === i.answers[n]);
}
export function submit(a: Attempt): Attempt {
  return {
    ...a,
    submitted: true,
    grades: a.paper.items.map((i, n) =>
      i.kind === 'essay' && a.responses[n][0]?.trim() ? null : grade(i, a.responses[n]),
    ),
  };
}
export function finish(j: Journal, a: Attempt, bank: ReviewCard[], at = Date.now()): Journal {
  if (!a.submitted || a.grades.includes(null)) return j;
  const lookup = new Map(bank.map((c) => [key(c), c]));
  let next = j;
  a.paper.items.forEach((i, n) => {
    const source = i.source && lookup.get(i.source);
    if (source && a.responses[n].some(Boolean))
      next = record(next, source, !!a.grades[n], 'Medium', at);
  });
  return {
    ...next,
    examAttempt: undefined,
    results: [
      { at, label: a.paper.name, right: a.grades.filter(Boolean).length, total: a.grades.length },
      ...j.results,
    ].slice(0, 300),
  };
}
