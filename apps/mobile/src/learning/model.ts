import { cards, lessons, type ReviewCard } from '../reviewer/decks';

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
export type Result = { at: number; label: string; right: number; total: number };
export type Run = { at: number; title: string; seconds: number; completed: boolean; id: string };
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
  papers?: import('../exam/model').Paper[];
  examAttempt?: import('../exam/model').Attempt;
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
export function day(at = Date.now(), offset = 0) {
  const d = new Date(at);
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}
export function key(c: ReviewCard) {
  return c.lecture.id + '|' + c.question;
}
export function record(
  j: Journal,
  c: ReviewCard,
  ok: boolean,
  level: Level = 'Medium',
  now = Date.now(),
): Journal {
  const id = key(c),
    prev = j.marks[id];
  const interval = !ok
    ? 0
    : level === 'Hard'
      ? 1
      : Math.min(60, Math.ceil((prev?.interval || 1) * (level === 'Easy' ? 4 : 2)));
  const mark = {
    tries: (prev?.tries || 0) + 1,
    right: (prev?.right || 0) + Number(ok),
    last: ok,
    level,
    interval,
    due: now + (ok ? interval * 86400000 : 600000),
  };
  return {
    ...j,
    marks: { ...j.marks, [id]: mark },
    days: { ...j.days, [day(now)]: (j.days[day(now)] || 0) + 1 },
  };
}
export function percent(n: number, d: number) {
  return d ? Math.round((n * 100) / d) : 0;
}
export function coverage(j: Journal, items: ReviewCard[]) {
  return percent(items.filter((c) => j.marks[key(c)]).length, items.length);
}
export function dailyCards(date: string) {
  // A deterministic, non-repeating draw shared by all visits today.
  let seed = Number(date.replace(/-/g, ''));
  const all = [...cards];
  for (let i = all.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const n = seed % (i + 1);
    [all[i], all[n]] = [all[n], all[i]];
  }
  return all.slice(0, 10);
}
export function dailyBrief(j: Journal, now: number, fil = false) {
  const today = day(now);
  const tasks = (j.tasks ?? []).filter((task) => !task.completedOn || task.completedOn === today);
  const pending = tasks.filter((task) => !task.completedOn).length;
  const deadlines = j.deadlines.filter((item) => item.date === today);
  const due = [...cards, ...j.custom].filter((card) => j.marks[key(card)]?.due <= now).length;
  const complete = j.daily === today;
  const counts = [
    deadlines.length && (fil ? `${deadlines.length} deadline` : `${deadlines.length} deadline${deadlines.length === 1 ? '' : 's'}`),
    pending && (fil ? `${pending} gawain` : `${pending} task${pending === 1 ? '' : 's'}`),
    due && (fil ? `${due} card` : `${due} card${due === 1 ? '' : 's'} due`),
  ].filter(Boolean);
  const text = counts.join(' · ') || (fil ? 'Iskedyul, pag-aaral at mga device' : 'Your schedule, study progress and alerts');
  return { today, tasks, pending, deadlines, due, complete, text };
}

export function stats(j: Journal, now = Date.now()) {
  const marks = Object.values(j.marks);
  const tries = marks.reduce((a, m) => a + m.tries, 0),
    right = marks.reduce((a, m) => a + m.right, 0);
  const xp = tries * 2 + right * 8 + j.runs.reduce((a, r) => a + Math.floor(r.seconds / 60), 0);
  const days = { ...j.days };
  for (const r of j.runs)
    if (r.seconds >= 60) days[day(r.at)] = (days[day(r.at)] || 0) + Math.floor(r.seconds / 60);
  let streak = 0;
  for (let i = days[day(now)] ? 0 : 1; days[day(now, -i)]; i++) streak++;
  const today = j.runs.filter((r) => day(r.at) === day(now)).reduce((n, r) => n + r.seconds, 0);
  const accuracy = percent(right, tries);
  const deadlines = j.deadlines
    .filter((d) => d.date >= day(now))
    .sort((a, b) => a.date.localeCompare(b.date));
  const topics = lessons
    .map((l) => {
      const seen = l.cards.map((c) => j.marks[key(c)]).filter(Boolean);
      const score = percent(seen.filter((m) => m.last).length, seen.length);
      const deadline = deadlines.find((d) => d.course === l.source.code);
      const priority =
        (deadline
          ? Math.max(
              0,
              90 - Math.floor((Date.parse(deadline.date) - Date.parse(day(now))) / 86400000) * 4,
            )
          : 0) +
        (seen.length ? 100 - score : 30) +
        seen.filter((m) => m.due <= now).length * 5;
      return { l, score, seen: seen.length, priority, deadline };
    })
    .sort((a, b) => b.priority - a.priority);
  return {
    xp,
    tries,
    right,
    accuracy,
    days,
    streak,
    today,
    deadlines,
    topics,
    level: 1 + Math.floor(xp / 250),
  };
}
export function imported(text: string, title: string, id: number): ReviewCard[] {
  const rows = text
    .trim()
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((line) => line.split(/\t|\|/).map((v) => v.trim()));
  if (
    !rows.length ||
    rows.length > 200 ||
    rows.some(([q, a]) => !q || !a || q.length > 350 || a.length > 200) ||
    new Set(rows.map((r) => r[0])).size !== rows.length ||
    text.length > 50000
  )
    throw Error(
      'Use 1–200 unique questions, up to 350 characters each, and answers up to 200 characters. Separate fields with | or a tab.',
    );
  return rows.map(([question, answer, why]) => ({
    question,
    answer,
    why: why || title,
    choices: [answer],
    lecture: { code: 'My notes', id, title, files: [], pages: 0 },
  }));
}
