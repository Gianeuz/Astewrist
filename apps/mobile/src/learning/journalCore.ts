import type { Attempt, Paper } from '../exam/model';
import type { ReviewCard } from '../reviewer/decks';

export type Level = 'Hard' | 'Medium' | 'Easy';

export type Mark = {
  tries: number;
  right: number;
  last: boolean;
  due: number;
  interval: number;
  level: Level;
};

export type Deadline = { title: string; course: string; date: string };

export type Result = {
  at: number;
  label: string;
  right: number;
  total: number;
  lessonId?: number;
};

export type Run = {
  at: number;
  title: string;
  seconds: number;
  completed: boolean;
  id: string;
};

export type Saved = {
  params: Record<string, string>;
  title: string;
  ids: string[];
  index: number;
  missed: string[];
  end?: number;
  answer?: string;
  draft?: string;
  confidence?: Level;
  matched?: string[];
  groups?: number[];
};

export type BriefTask = { title: string; completedOn?: string };

export type Journal = {
  tasks?: BriefTask[];
  gameBest?: Record<string, number>;
  papers?: Paper[];
  examAttempt?: Attempt;
  goal: number;
  name: string;
  course: string;
  photo: string;
  custom: ReviewCard[];
  marks: Record<string, Mark>;
  stars: string[];
  days: Record<string, number>;
  results: Result[];
  runs: Run[];
  deadlines: Deadline[];
  saved?: Saved;
  daily?: string;
  readAt: number;
};

export function empty(): Journal {
  return {
    goal: 60,
    name: '',
    course: '',
    photo: '',
    custom: [],
    marks: {},
    stars: [],
    days: {},
    results: [],
    runs: [],
    deadlines: [],
    readAt: 0,
  };
}

export function day(at = Date.now(), offset = 0): string {
  const d = new Date(at);
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}

export function percent(n: number, d: number): number {
  return d ? Math.round((n * 100) / d) : 0;
}

export function key(c: ReviewCard): string {
  return c.lecture.id + '|' + c.question;
}
