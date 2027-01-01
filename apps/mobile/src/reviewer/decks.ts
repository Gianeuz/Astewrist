import type { lessonData } from '../../../../supabase/functions/pabantay-reviewer-library/lessons';
import type { practice } from '../../../../supabase/functions/pabantay-reviewer-library/practice';
import type { scenarios as cases } from '../../../../supabase/functions/pabantay-reviewer-library/scenarios';
import catalog from './catalog.json';

export const subjects = [
  ['COSC 90', 'Design and Analysis of Algorithms', 'git-network-outline'],
  ['COSC 95', 'Programming Languages and Compilers', 'code-slash-outline'],
  ['COSC 106', 'Game Development', 'game-controller-outline'],
  ['DCIT 60', 'Methods of Research', 'search-outline'],
  ['GNED 09', 'Buhay at mga Akda ni Rizal', 'book-outline'],
  ['ITEC 85', 'Information Security', 'shield-checkmark-outline'],
  ['MATH 4', 'Statistics', 'stats-chart-outline'],
] as const;

export type Subject = (typeof subjects)[number][0];
export const lectures = catalog;
export type Lecture = (typeof lectures)[number];

function card(
  source: number,
  question: string,
  answer: string,
  distractor: string,
  other: string,
  why: string,
) {
  const lecture = lectures.find((item) => item.id === source);
  if (!lecture) throw new Error('Missing lecture ' + source);
  return { lecture, question, answer, choices: [answer, distractor, other], why };
}

export type ReviewCard = ReturnType<typeof card> & { pages?: string };

export function shuffled<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Bundled lectures and alternate editions share the primary lesson's activities.
const supplements: Record<number, number[]> = {
  22: [18, 19, 20, 21],
  12: [14, 15, 16, 17],
  38: [39, 40, 41],
  52: [51],
  54: [53],
};

export type Library = {
  lessonData: typeof lessonData;
  practice: typeof practice;
  scenarios: typeof cases;
  accepted: Readonly<Record<string, readonly string[]>>;
};

function buildLessons(data: Library) {
  const practiceCards = data.practice.map((args) => card(...args));
  return data.lessonData.map(({ id, number, title, topics }) => {
    const source = lectures.find((l) => l.id === id)!;
    const files = lectures.filter((l) => l.id === id || supplements[l.id]?.includes(id));
    const checks: ReviewCard[] = topics.map(([page, answer, question, why], i) => {
      const end = (topics.find(([start]) => start > page)?.[0] ?? source.pages + 1) - 1;
      const other = (offset: number) => topics[(i + offset) % topics.length][1];
      return {
        ...card(id, question, answer, other(1), other(2), why),
        pages: page === end ? String(page) : page + '–' + end,
      };
    });
    return {
      id,
      number,
      title,
      source,
      files,
      checks,
      cards: [...checks, ...practiceCards.filter((c) => c.lecture.id === id)],
    };
  });
}

export type Lesson = ReturnType<typeof buildLessons>[number];
export let lessons: Lesson[] = [];
export let cards: ReviewCard[] = [];
export let scenarios: Library['scenarios'] = {};
export let accepted: Library['accepted'] = {};
export const lessonsBySubject = {} as Record<Subject, Lesson[]>;
export const cardsBySubject = {} as Record<Subject, ReviewCard[]>;

// Keep the protected material in memory only for the current approved account.
export function setLibrary(data: Library | null) {
  lessons = data ? buildLessons(data) : [];
  cards = lessons.flatMap((lesson) => lesson.cards);
  scenarios = data?.scenarios ?? {};
  accepted = data?.accepted ?? {};
  for (const [code] of subjects) {
    lessonsBySubject[code] = lessons.filter((lesson) => lesson.source.code === code);
    cardsBySubject[code] = lessonsBySubject[code].flatMap((lesson) => lesson.cards);
  }
}
setLibrary(null);

export const activities = [
  ['guide', 'book-outline'],
  ['cards', 'albums-outline'],
  ['quiz', 'checkmark-circle-outline'],
  ['recall', 'create-outline'],
  ['match', 'grid-outline'],
  ['truth', 'swap-horizontal-outline'],
] as const;
export type Activity = (typeof activities)[number][0];

export function matches(input: string, answer: string) {
  const normalize = (v: string) =>
    v
      .normalize('NFD')
      .toLowerCase()
      .replace(/[\u0300-\u036f’'.,\s]/g, '')
      .replace(/−/g, '-')
      .replace(/-(?![0-9])/g, '');
  const value = normalize(input);
  return !!value && [answer, ...(accepted[answer] ?? [])].some((a) => normalize(a) === value);
}

export function matchGroups(items: ReviewCard[]) {
  // Keep terms within the same lesson to avoid duplicate answers across subjects.
  const groups: ReviewCard[][] = [];
  for (const id of new Set(items.map((c) => c.lecture.id))) {
    const pool = shuffled(items.filter((c) => c.lecture.id === id));
    while (pool.length) groups.push(pool.splice(0, pool.length === 4 ? 2 : 3));
  }
  return groups;
}
