import {
  cards,
  lessons,
  lessonsBySubject,
  cardsBySubject,
  type Lesson,
  type ReviewCard,
  type Subject,
} from '../reviewer/decks';
import {
  day,
  empty,
  key,
  percent,
  type BriefTask,
  type Deadline,
  type Journal,
  type Level,
  type Mark,
  type Result,
  type Run,
  type Saved,
} from './journalCore';

export {
  day,
  empty,
  key,
  percent,
  type BriefTask,
  type Deadline,
  type Journal,
  type Level,
  type Mark,
  type Result,
  type Run,
  type Saved,
};

export interface LessonProgress {
  total: number;
  attempted: number;
  correct: number;
  missedCount: number;
  missedCards: ReviewCard[];
  unattempted: boolean;
  masteryPct: number;
  lastScore?: { right: number; total: number; at: number };
  nextReviewAtMs: number | null;
}

export interface MissedReviewStatus {
  missedCount: number;
  dueNowCount: number;
  waitingCount: number;
  nextDueAtMs: number | null;
  nextDueInMin: number | null;
}

export type AvailableMinutes = 5 | 10 | 15 | 30 | 60;

export interface StudyRecommendation {
  kind:
    | 'deadline_mistakes'
    | 'due_review'
    | 'retry_mistakes'
    | 'resume'
    | 'flashcards'
    | 'short_quiz'
    | 'focused_lesson'
    | 'mock_exam'
    | 'starter';
  title: string;
  reason: string;
  actionLabel: string;
  estimatedMin: number;
  route: { pathname: string; params?: Record<string, string> };
  isNewUserDefault: boolean;
}

export interface QuizTopicSummary {
  lessonId: number;
  course: string;
  title: string;
  right: number;
  total: number;
  missedCount: number;
}

export interface QuizOutcomeSummary {
  right: number;
  total: number;
  accuracyPct: number;
  strengths: QuizTopicSummary[];
  singleItemTopics: QuizTopicSummary[];
  missedTopics: QuizTopicSummary[];
  estimatedPracticeMin: number;
}

export const RETRY_MINUTES = 10;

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
    due: now + (ok ? interval * 86400000 : RETRY_MINUTES * 60_000),
  };
  return {
    ...j,
    marks: { ...j.marks, [id]: mark },
    days: { ...j.days, [day(now)]: (j.days[day(now)] || 0) + 1 },
  };
}

export function coverage(j: Journal, items: ReviewCard[]) {
  return percent(items.filter((c) => j.marks[key(c)]).length, items.length);
}

export function lessonProgress(
  j: Pick<Journal, 'marks' | 'results'>,
  items: ReviewCard[],
  now = Date.now(),
  lessonId?: number,
): LessonProgress {
  const seenKeys = new Set<string>();
  let attempted = 0;
  let correct = 0;
  const missedCards: ReviewCard[] = [];
  let earliestFutureDue: number | null = null;

  for (const item of items) {
    const id = key(item);
    if (seenKeys.has(id)) continue;
    seenKeys.add(id);
    const mark = j.marks[id];
    if (!mark) continue;
    attempted += 1;
    if (mark.last) {
      correct += 1;
    } else {
      missedCards.push(item);
      if (mark.due > now) {
        earliestFutureDue =
          earliestFutureDue === null ? mark.due : Math.min(earliestFutureDue, mark.due);
      }
    }
  }

  let lastScore: { right: number; total: number; at: number } | undefined;
  if (lessonId !== undefined) {
    for (const r of j.results) {
      if (r.lessonId === lessonId && (!lastScore || r.at > lastScore.at)) {
        lastScore = { right: r.right, total: r.total, at: r.at };
      }
    }
  }

  const total = seenKeys.size;
  return {
    total,
    attempted,
    correct,
    missedCount: missedCards.length,
    missedCards,
    unattempted: attempted === 0,
    masteryPct: percent(correct, total),
    ...(lastScore ? { lastScore } : {}),
    nextReviewAtMs: earliestFutureDue,
  };
}

export function missedReviewStatus(
  j: Pick<Journal, 'marks'>,
  pool: ReviewCard[],
  now = Date.now(),
): MissedReviewStatus {
  return reviewCounts(j.marks, pool, now).missed;
}

function reviewCounts(marks: Journal['marks'], pool: ReviewCard[], now: number) {
  const seenKeys = new Set<string>();
  let due = 0;
  let dueNowCount = 0;
  let waitingCount = 0;
  let earliestFutureDue: number | null = null;

  for (const item of pool) {
    const id = key(item);
    const mark = marks[id];
    if (!mark) continue;
    // Due counts describe the whole deck. Mistakes are unique by question key.
    if (mark.due <= now) due++;
    if (mark.last !== false || seenKeys.has(id)) continue;
    seenKeys.add(id);
    if (mark.due <= now) {
      dueNowCount += 1;
    } else {
      waitingCount += 1;
      earliestFutureDue =
        earliestFutureDue === null ? mark.due : Math.min(earliestFutureDue, mark.due);
    }
  }

  const missedCount = dueNowCount + waitingCount;
  const nextDueInMin =
    earliestFutureDue !== null
      ? Math.max(1, Math.ceil((earliestFutureDue - now) / 60_000))
      : null;

  return {
    due,
    missed: { missedCount, dueNowCount, waitingCount, nextDueAtMs: earliestFutureDue, nextDueInMin },
  };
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

export function dailyBrief(
  j: Pick<Journal, 'tasks' | 'deadlines' | 'marks' | 'custom' | 'daily'>,
  now: number,
  fil = false,
) {
  const today = day(now);
  const tasks = (j.tasks ?? []).filter((task) => !task.completedOn || task.completedOn === today);
  const pending = tasks.filter((task) => !task.completedOn).length;
  const deadlines = j.deadlines.filter((item) => item.date === today);
  const { due, missed } = reviewCounts(j.marks, cards.concat(j.custom), now);
  const complete = j.daily === today;
  const waitingText =
    due === 0 && missed.missedCount > 0
      ? missed.nextDueInMin !== null
        ? fil
          ? `${missed.missedCount} mali · balikan sa ${missed.nextDueInMin} min`
          : `${missed.missedCount} missed · review in ${missed.nextDueInMin} min`
        : fil
          ? `${missed.missedCount} mali`
          : `${missed.missedCount} missed`
      : '';
  const counts = [
    deadlines.length &&
      (fil
        ? `${deadlines.length} deadline`
        : `${deadlines.length} deadline${deadlines.length === 1 ? '' : 's'}`),
    pending && (fil ? `${pending} gawain` : `${pending} task${pending === 1 ? '' : 's'}`),
    due && (fil ? `${due} card` : `${due} card${due === 1 ? '' : 's'} due`),
    waitingText,
  ].filter(Boolean);
  const text =
    counts.join(' · ') ||
    (fil ? 'Iskedyul, pag-aaral at mga device' : 'Your schedule, study progress and alerts');
  return {
    today,
    tasks,
    pending,
    deadlines,
    due,
    complete,
    text,
    ...missed,
  };
}

function isBuiltInSubject(code: string): code is Subject {
  return Object.prototype.hasOwnProperty.call(lessonsBySubject, code);
}

function deadlineWhenLabel(dateStr: string, todayStr: string, fil: boolean): string {
  const diffDays = Math.round((Date.parse(dateStr) - Date.parse(todayStr)) / 86_400_000);
  if (diffDays <= 0) return fil ? 'ngayon' : 'today';
  if (diffDays === 1) return fil ? 'bukas' : 'tomorrow';
  return fil ? `sa loob ng ${diffDays} araw` : `in ${diffDays} days`;
}

function pickBestLessonForCourse(
  j: Pick<Journal, 'marks' | 'results'>,
  courseLessons: Lesson[],
  now: number,
): { lesson: Lesson; prog: LessonProgress } {
  let chosen: { lesson: Lesson; prog: LessonProgress } | undefined;
  let bestScore = -1;

  for (const lesson of courseLessons) {
    // Ranking uses current marks only. Skip the last-score lookup through every past quiz.
    const prog = lessonProgress(j, lesson.cards, now);
    // Prioritize lessons with outstanding missed cards, then weak attempted lessons, then first unattempted.
    let score = 0;
    if (prog.missedCount > 0) {
      score = 1000 + prog.missedCount * 10 + (100 - prog.masteryPct);
    } else if (!prog.unattempted && prog.masteryPct < 85) {
      score = 500 + (100 - prog.masteryPct);
    } else if (prog.unattempted) {
      score = 200;
    } else {
      score = 100 - prog.masteryPct;
    }
    if (score > bestScore) {
      bestScore = score;
      chosen = { lesson, prog };
    }
  }
  return chosen!;
}

export function recommendNextActivity(
  j: Pick<Journal, 'custom' | 'marks' | 'deadlines' | 'runs' | 'results'> & {
    saved?: Pick<Saved, 'title' | 'params' | 'index' | 'ids' | 'groups'>;
    examAttempt?: Pick<NonNullable<Journal['examAttempt']>, 'paper'>;
  },
  now = Date.now(),
  availableMin?: AvailableMinutes | null,
  fil = false,
): StudyRecommendation {
  const todayStr = day(now);
  const { due, missed } = reviewCounts(j.marks, cards.concat(j.custom), now);
  const upcomingDeadlines = j.deadlines
    .filter((d) => d.date >= todayStr)
    .sort((a, b) => a.date.localeCompare(b.date));

  const isNewUser =
    Object.keys(j.marks).length === 0 &&
    !j.saved &&
    !j.examAttempt &&
    upcomingDeadlines.length === 0 &&
    j.runs.length === 0 &&
    j.results.length === 0;

  // Locate earliest upcoming deadline tied to a built-in subject
  let deadlineMatch: {
    deadline: Deadline;
    course: Subject;
    lesson: Lesson;
    prog: LessonProgress;
  } | null = null;
  for (const d of upcomingDeadlines) {
    if (isBuiltInSubject(d.course)) {
      const courseLessons = lessonsBySubject[d.course];
      if (courseLessons.length > 0) {
        const picked = pickBestLessonForCourse(j, courseLessons, now);
        deadlineMatch = { deadline: d, course: d.course, ...picked };
        break;
      }
    }
  }

  // Resume, due review and mock exams don't need a full-library lesson ranking.
  const target = () => deadlineMatch ?? pickBestLessonForCourse(j, lessons, now);

  // Time-picker constrained recommendations
  if (availableMin != null) {
    if (availableMin === 5) {
      const { lesson: targetLesson, prog: targetProg } = target();
      const reason = deadlineMatch
        ? fil
          ? `Mabilisang 5-min flashcards para sa "${deadlineMatch.deadline.title}" (${deadlineWhenLabel(deadlineMatch.deadline.date, todayStr, true)}).`
          : `Quick 5-min flashcards to prep for "${deadlineMatch.deadline.title}" (${deadlineWhenLabel(deadlineMatch.deadline.date, todayStr, false)}).`
        : targetProg.missedCount > 0
          ? fil
            ? `Balikan nang mabilis ang ${targetProg.missedCount} konseptong namali sa araling ito.`
            : `Quick 5-min flashcard refresh for ${targetProg.missedCount} missed concept${targetProg.missedCount === 1 ? '' : 's'} here.`
          : isNewUser
            ? fil
              ? 'Mabilisang 5-min flashcards sa Aralin 1 para makapagsimula agad.'
              : 'Quick 5-min flashcard warm-up on Lesson 1 to get started.'
            : fil
              ? 'Mabilisang 5-min flashcards para manatiling sariwa ang mga termino.'
              : 'Quick 5-min flashcard pass to keep key terms fresh.';

      return {
        kind: 'flashcards',
        title: `${targetLesson.source.code} · ${targetLesson.title}`,
        reason,
        actionLabel: fil ? 'Buksan ang flashcards' : 'Open flashcards',
        estimatedMin: 5,
        route: {
          pathname: '/reviewer',
          params: {
            course: targetLesson.source.code,
            lesson: String(targetLesson.id),
            mode: 'cards',
          },
        },
        isNewUserDefault: isNewUser,
      };
    }

    if (availableMin === 10) {
      if (missed.missedCount > 0) {
        return {
          kind: 'retry_mistakes',
          title: fil
            ? `Ulitin ang ${missed.missedCount} maling tanong`
            : `Retry ${missed.missedCount} missed question${missed.missedCount === 1 ? '' : 's'}`,
          reason:
            missed.nextDueInMin !== null
              ? fil
                ? `Sakto sa 10 min — ulitin ang mga mali ngayon (naka-iskedyul ang review sa ${missed.nextDueInMin} min).`
                : `Fits 10 min — retry your mistakes now (next scheduled review in ${missed.nextDueInMin} min).`
              : fil
                ? `Sakto sa 10 min — ituon muna sa ${missed.missedCount} tanong na namali mo.`
                : `Fits 10 min — focus directly on the ${missed.missedCount} question${missed.missedCount === 1 ? '' : 's'} you missed.`,
          actionLabel: fil ? 'Ulitin ang mga mali' : 'Retry mistakes',
          estimatedMin: Math.min(10, Math.max(2, Math.ceil(missed.missedCount * 0.75))),
          route: { pathname: '/learning', params: { page: 'misses' } },
          isNewUserDefault: false,
        };
      }
      if (due > 0) {
        return {
          kind: 'due_review',
          title: fil
            ? `Balikan ang ${due} due na card`
            : `Review ${due} due card${due === 1 ? '' : 's'}`,
          reason: fil
            ? 'Walang maling tanong ngayon — gamitin ang 10 min sa mga card na due para sa review.'
            : 'No missed questions right now — use your 10 min on cards due for spaced review.',
          actionLabel: fil ? 'Balikan ang due cards' : 'Review due cards',
          estimatedMin: Math.min(10, Math.max(3, Math.ceil(due * 0.75))),
          route: { pathname: '/learning', params: { page: 'due' } },
          isNewUserDefault: false,
        };
      }
      const { lesson: targetLesson } = target();
      return {
        kind: 'flashcards',
        title: `${targetLesson.source.code} · ${targetLesson.title}`,
        reason: fil
          ? 'Walang maling tanong o due card ngayon — subukan ang mabilisang flashcards sa araling ito.'
          : 'No missed or due questions right now — run a short flashcard round instead.',
        actionLabel: fil ? 'Simulan ang flashcards' : 'Start flashcards',
        estimatedMin: 10,
        route: {
          pathname: '/reviewer',
          params: {
            course: targetLesson.source.code,
            lesson: String(targetLesson.id),
            mode: 'cards',
          },
        },
        isNewUserDefault: isNewUser,
      };
    }

    if (availableMin === 15) {
      const { lesson: targetLesson, prog: targetProg } = target();
      const reason = deadlineMatch
        ? fil
          ? `15-min practice quiz para sa "${deadlineMatch.deadline.title}" (${deadlineWhenLabel(deadlineMatch.deadline.date, todayStr, true)}).`
          : `15-min practice quiz to prepare for "${deadlineMatch.deadline.title}" (${deadlineWhenLabel(deadlineMatch.deadline.date, todayStr, false)}).`
        : targetProg.missedCount > 0
          ? fil
            ? `May ${targetProg.missedCount} mali ka pa dito — mag-practice quiz para tumibay ang mastery.`
            : `You have ${targetProg.missedCount} missed question${targetProg.missedCount === 1 ? '' : 's'} here — run a short quiz to rebuild recall.`
          : isNewUser
            ? fil
              ? 'Subukan ang maikling quiz sa Aralin 1 para makita ang panimulang score mo.'
              : 'Try a short Lesson 1 quiz to establish a real starting baseline.'
            : fil
              ? 'Maikling practice quiz para masubukan ang pag-unawa mo sa araling ito.'
              : 'Short practice quiz to test your recall on this lesson.';

      return {
        kind: 'short_quiz',
        title: `${targetLesson.source.code} · ${targetLesson.title}`,
        reason,
        actionLabel: fil ? 'Simulan ang quiz' : 'Start short quiz',
        estimatedMin: 15,
        route: {
          pathname: '/reviewer',
          params: {
            course: targetLesson.source.code,
            lesson: String(targetLesson.id),
            mode: 'quiz',
          },
        },
        isNewUserDefault: isNewUser,
      };
    }

    if (availableMin === 30) {
      const { lesson: targetLesson, prog: targetProg } = target();
      const reason = deadlineMatch
        ? fil
          ? `30-min nakatutok na aralin para sa "${deadlineMatch.deadline.title}" (${deadlineWhenLabel(deadlineMatch.deadline.date, todayStr, true)}).`
          : `30-min focused lesson review for "${deadlineMatch.deadline.title}" (${deadlineWhenLabel(deadlineMatch.deadline.date, todayStr, false)}).`
        : targetProg.missedCount > 0
          ? fil
            ? `May sapat na oras para balikan ang walkthrough, mga paliwanag at ${targetProg.missedCount} maling tanong dito.`
            : `Enough time to walk through concepts, explanations, and clear ${targetProg.missedCount} mistake${targetProg.missedCount === 1 ? '' : 's'} here.`
          : fil
            ? '30-min nakatutok na review — dumaan sa walkthrough, flashcards at lecture notes.'
            : '30-min focused lesson review — cover the walkthrough, practice, and lecture references.',
        title = `${targetLesson.source.code} · ${targetLesson.title}`;
      return {
        kind: 'focused_lesson',
        title,
        reason,
        actionLabel: fil ? 'Buksan ang aralin' : 'Open lesson review',
        estimatedMin: 30,
        route: {
          pathname: '/reviewer',
          params: {
            course: targetLesson.source.code,
            lesson: String(targetLesson.id),
          },
        },
        isNewUserDefault: isNewUser,
      };
    }

    // availableMin === 60 -> Mock exam (or subject practice if too few questions)
    if (deadlineMatch) {
      const subjectCards = cardsBySubject[deadlineMatch.course];
      if (subjectCards.length < 10) {
        return {
          kind: 'short_quiz',
          title: `${deadlineMatch.course} · ${fil ? 'Pagsasanay' : 'Subject practice'}`,
          reason: fil
            ? `Kulang pa ang tanong para sa buong mock exam — magsanay muna sa lahat ng tanong sa ${deadlineMatch.course}.`
            : `Too few questions for a full mock exam — practice all available ${deadlineMatch.course} questions instead.`,
          actionLabel: fil ? 'Simulan ang pagsasanay' : 'Practice subject',
          estimatedMin: Math.max(10, subjectCards.length),
          route: {
            pathname: '/reviewer',
            params: { course: deadlineMatch.course, lesson: 'all', mode: 'quiz' },
          },
          isNewUserDefault: false,
        };
      }
      const examSize = subjectCards.length >= 50 ? 50 : subjectCards.length >= 20 ? 20 : 10;
      return {
        kind: 'mock_exam',
        title: `${deadlineMatch.course} · ${fil ? `Mock exam (${examSize} tanong)` : `Mock exam (${examSize} questions)`}`,
        reason: fil
          ? `60 min na libre — mag-timed mock exam para sa "${deadlineMatch.deadline.title}" (${deadlineWhenLabel(deadlineMatch.deadline.date, todayStr, true)}).`
          : `With 60 min free, run a timed ${deadlineMatch.course} mock exam for "${deadlineMatch.deadline.title}" (${deadlineWhenLabel(deadlineMatch.deadline.date, todayStr, false)}).`,
        actionLabel: fil ? 'Simulan ang mock exam' : 'Start mock exam',
        estimatedMin: examSize,
        route: {
          pathname: '/learning',
          params: { page: 'timed', examSubject: deadlineMatch.course, size: String(examSize) },
        },
        isNewUserDefault: false,
      };
    }

    return {
      kind: 'mock_exam',
      title: fil ? 'Timed mock exam (50 tanong)' : 'Timed mock exam (50 questions)',
      reason: fil
        ? 'Sa 60 min na libre, subukan ang timed mock exam sa lahat ng asignatura para makita ang kailangang balikan.'
        : 'With 60 min free, simulate timed exam pacing across subjects to uncover weak areas.',
      actionLabel: fil ? 'Simulan ang mock exam' : 'Start mock exam',
      estimatedMin: 50,
      route: { pathname: '/learning', params: { page: 'timed', size: '50' } },
      isNewUserDefault: isNewUser,
    };
  }

  // Auto-recommendation priority order (no time picker override):
  // 1. Upcoming deadline with missed or weak lesson
  if (deadlineMatch) {
    const { deadline, lesson, prog } = deadlineMatch;
    const whenText = deadlineWhenLabel(deadline.date, todayStr, fil);
    if (prog.missedCount > 0) {
      return {
        kind: 'deadline_mistakes',
        title: `${lesson.source.code} · ${lesson.title}`,
        reason: fil
          ? `Malapit na ang "${deadline.title}" (${whenText}) at may ${prog.missedCount} mali ka pa sa araling ito.`
          : `"${deadline.title}" is ${whenText} and you have ${prog.missedCount} missed question${prog.missedCount === 1 ? '' : 's'} here.`,
        actionLabel: fil ? `Ulitin ang ${prog.missedCount} mali` : `Retry ${prog.missedCount} missed`,
        estimatedMin: Math.max(2, Math.min(15, Math.ceil(prog.missedCount * 0.75))),
        route: {
          pathname: '/reviewer',
          params: {
            course: lesson.source.code,
            lesson: String(lesson.id),
            mode: 'quiz',
            retryMissed: '1',
          },
        },
        isNewUserDefault: false,
      };
    }
    const diffDays = Math.round((Date.parse(deadline.date) - Date.parse(todayStr)) / 86_400_000);
    if ((!prog.unattempted && prog.masteryPct < 80) || diffDays <= 3) {
      return {
        kind: 'deadline_mistakes',
        title: `${lesson.source.code} · ${lesson.title}`,
        reason: fil
          ? `Malapit na ang "${deadline.title}" (${whenText}) — mag-practice quiz sa araling ito.`
          : `"${deadline.title}" is ${whenText} — practice this lesson to strengthen recall.`,
        actionLabel: fil ? 'Magsanay ngayon' : 'Practice lesson',
        estimatedMin: Math.max(5, Math.min(15, Math.ceil(lesson.cards.length * 0.75))),
        route: {
          pathname: '/reviewer',
          params: {
            course: lesson.source.code,
            lesson: String(lesson.id),
            mode: 'quiz',
          },
        },
        isNewUserDefault: false,
      };
    }
  }

  // 2. Cards due now
  if (due > 0) {
    return {
      kind: 'due_review',
      title: fil
        ? `Balikan ang ${due} due na card`
        : `Review ${due} due card${due === 1 ? '' : 's'}`,
      reason: fil
        ? `Handa na ngayon ang ${due} spaced-review card para mas tumatak sa isip.`
        : `${due} spaced-review card${due === 1 ? ' is' : 's are'} ready now to reinforce recall.`,
      actionLabel: fil ? 'Balikan ngayon' : 'Review due cards',
      estimatedMin: Math.max(2, Math.min(15, Math.ceil(due * 0.75))),
      route: { pathname: '/learning', params: { page: 'due' } },
      isNewUserDefault: false,
    };
  }

  // 3. Missed cards waiting for spaced review (immediate retry still available)
  if (missed.missedCount > 0) {
    return {
      kind: 'retry_mistakes',
      title: fil
        ? `Ulitin ang ${missed.missedCount} maling tanong`
        : `Retry ${missed.missedCount} missed question${missed.missedCount === 1 ? '' : 's'}`,
      reason:
        missed.nextDueInMin !== null
          ? fil
            ? `Naka-iskedyul ang susunod na review sa ${missed.nextDueInMin} min, pero puwede mo nang ulitin ang mga mali ngayon.`
            : `Next scheduled review is in ${missed.nextDueInMin} min, or you can retry your mistakes right now.`
          : fil
            ? 'Balikan ang mga tanong na namali mo para malinis ang iyong mistake bank.'
            : 'Revisit the questions you missed to clear your mistake bank.',
      actionLabel: fil ? 'Ulitin ang mga mali' : 'Retry mistakes',
      estimatedMin: Math.max(2, Math.min(15, Math.ceil(missed.missedCount * 0.75))),
      route: { pathname: '/learning', params: { page: 'misses' } },
      isNewUserDefault: false,
    };
  }

  // 4. Unfinished resume point
  if (j.saved) {
    const totalCount = j.saved.groups?.length ?? j.saved.ids.length;
    const remaining = Math.max(1, totalCount - j.saved.index);
    return {
      kind: 'resume',
      title: j.saved.title,
      reason: fil
        ? `Ituloy kung saan ka tumigil (tanong ${j.saved.index + 1} sa ${totalCount}).`
        : `Pick up where you left off (question ${j.saved.index + 1} of ${totalCount}).`,
      actionLabel: fil ? 'Ituloy' : 'Continue',
      estimatedMin: Math.max(2, Math.min(20, Math.ceil(remaining * 0.75))),
      route: {
        pathname: j.saved.params.course ? '/reviewer' : '/learning',
        params: { ...j.saved.params, resume: '1' },
      },
      isNewUserDefault: false,
    };
  }
  if (j.examAttempt) {
    return {
      kind: 'resume',
      title: j.examAttempt.paper.name,
      reason: fil
        ? 'May hindi pa tapos na custom exam na puwedeng ituloy.'
        : 'You have an unfinished custom exam ready to resume.',
      actionLabel: fil ? 'Ituloy ang exam' : 'Resume exam',
      estimatedMin: Math.max(
        5,
        j.examAttempt.paper.minutes || Math.ceil(j.examAttempt.paper.items.length * 0.75),
      ),
      route: { pathname: '/exam' },
      isNewUserDefault: false,
    };
  }

  // 5. Upcoming deadline (further out) or returning user's next unstudied lesson or honest new-user starter
  if (deadlineMatch) {
    const { deadline, lesson } = deadlineMatch;
    const whenText = deadlineWhenLabel(deadline.date, todayStr, fil);
    return {
      kind: 'short_quiz',
      title: `${lesson.source.code} · ${lesson.title}`,
      reason: fil
        ? `Maghanda nang maaga para sa "${deadline.title}" (${whenText}).`
        : `Get ahead on "${deadline.title}" (${whenText}) with a quick practice run.`,
      actionLabel: fil ? 'Magsanay' : 'Practice lesson',
      estimatedMin: Math.max(5, Math.min(15, Math.ceil(lesson.cards.length * 0.75))),
      route: {
        pathname: '/reviewer',
        params: { course: lesson.source.code, lesson: String(lesson.id), mode: 'quiz' },
      },
      isNewUserDefault: false,
    };
  }

  if (!isNewUser) {
    const { lesson: targetLesson } = target();
    return {
      kind: 'flashcards',
      title: `${targetLesson.source.code} · ${targetLesson.title}`,
      reason: fil
        ? 'Wala pang due o maling tanong — simulan ang susunod na aralin gamit ang flashcards.'
        : 'No due or missed cards right now — warm up on the next lesson with flashcards.',
      actionLabel: fil ? 'Buksan ang flashcards' : 'Open flashcards',
      estimatedMin: 5,
      route: {
        pathname: '/reviewer',
        params: {
          course: targetLesson.source.code,
          lesson: String(targetLesson.id),
          mode: 'cards',
        },
      },
      isNewUserDefault: false,
    };
  }

  // Honest new-user default with zero invented data
  const starterLesson = lessons[0];
  return {
    kind: 'starter',
    title: `${starterLesson.source.code} · ${starterLesson.title}`,
    reason: fil
      ? 'Wala pang study history — magsimula sa mabilisang 5-min flashcards sa Aralin 1.'
      : 'No study history yet — start with a quick 5-min flashcard warm-up on Lesson 1.',
    actionLabel: fil ? 'Simulan ang flashcards' : 'Start flashcards',
    estimatedMin: 5,
    route: {
      pathname: '/reviewer',
      params: {
        course: starterLesson.source.code,
        lesson: String(starterLesson.id),
        mode: 'cards',
      },
    },
    isNewUserDefault: true,
  };
}

export function summarizeQuizOutcome(
  deck: ReviewCard[],
  missed: ReviewCard[],
  scope: Lesson[],
): QuizOutcomeSummary {
  const lessonById = new Map<number, Lesson>(scope.map((l) => [l.id, l]));
  const missedKeyCounts = new Map<string, number>();
  for (const m of missed) {
    const id = key(m);
    missedKeyCounts.set(id, (missedKeyCounts.get(id) ?? 0) + 1);
  }

  const byLesson = new Map<number, QuizTopicSummary>();
  let totalMissed = 0;

  for (const card of deck) {
    const lessonId = card.lecture.id;
    const lesson = lessonById.get(lessonId);
    let summary = byLesson.get(lessonId);
    if (!summary) {
      summary = {
        lessonId,
        course: lesson?.source.code ?? card.lecture.code,
        title: lesson?.title ?? card.lecture.title,
        right: 0,
        total: 0,
        missedCount: 0,
      };
      byLesson.set(lessonId, summary);
    }

    summary.total += 1;
    const id = key(card);
    const remainingMissed = missedKeyCounts.get(id) ?? 0;
    if (remainingMissed > 0) {
      missedKeyCounts.set(id, remainingMissed - 1);
      summary.missedCount += 1;
      totalMissed += 1;
    } else {
      summary.right += 1;
    }
  }

  const strengths: QuizTopicSummary[] = [];
  const singleItemTopics: QuizTopicSummary[] = [];
  const missedTopics: QuizTopicSummary[] = [];

  for (const topic of byLesson.values()) {
    const ratio = topic.total > 0 ? topic.right / topic.total : 0;
    if (topic.total >= 2 && ((topic.missedCount === 0 && ratio >= 0.75) || ratio >= 0.8)) {
      strengths.push(topic);
    } else if (topic.total === 1 && topic.missedCount === 0) {
      singleItemTopics.push(topic);
    }
    if (topic.missedCount > 0) {
      missedTopics.push(topic);
    }
  }

  strengths.sort((a, b) => b.right / b.total - a.right / a.total || b.total - a.total);
  missedTopics.sort((a, b) => b.missedCount - a.missedCount || b.total - a.total);

  const total = deck.length;
  const right = Math.max(0, total - totalMissed);
  const estimatedPracticeMin = totalMissed > 0 ? Math.max(1, Math.ceil(totalMissed * 0.75)) : 0;

  return {
    right,
    total,
    accuracyPct: percent(right, total),
    strengths,
    singleItemTopics,
    missedTopics,
    estimatedPracticeMin,
  };
}

export function summaryStats(
  j: Pick<Journal, 'marks' | 'days' | 'runs' | 'deadlines'>,
  now = Date.now(),
) {
  let tries = 0;
  let right = 0;
  for (const mark of Object.values(j.marks)) {
    tries += mark.tries;
    right += mark.right;
  }
  let xp = tries * 2 + right * 8;
  const todayKey = day(now);
  let today = 0;
  const days = { ...j.days };
  for (const run of j.runs) {
    const date = day(run.at);
    const minutes = Math.floor(run.seconds / 60);
    xp += minutes;
    if (run.seconds >= 60) days[date] = (days[date] || 0) + minutes;
    if (date === todayKey) today += run.seconds;
  }
  let streak = 0;
  for (let i = days[todayKey] ? 0 : 1; days[day(now, -i)]; i++) streak++;
  const accuracy = percent(right, tries);
  const deadlines = j.deadlines
    .filter((d) => d.date >= todayKey)
    .sort((a, b) => a.date.localeCompare(b.date));
  return { xp, tries, right, accuracy, days, streak, today, deadlines, level: 1 + Math.floor(xp / 250) };
}

export function stats(j: Journal, now = Date.now()) {
  const summary = summaryStats(j, now);
  const today = Date.parse(day(now));
  const topics = lessons
    .map((l) => {
      const seen = l.cards.map((c) => j.marks[key(c)]).filter(Boolean);
      const score = percent(seen.filter((m) => m.last).length, seen.length);
      const deadline = summary.deadlines.find((d) => d.course === l.source.code);
      const priority =
        (deadline
          ? Math.max(
              0,
              90 - Math.floor((Date.parse(deadline.date) - today) / 86400000) * 4,
            )
          : 0) +
        (seen.length ? 100 - score : 30) +
        seen.filter((m) => m.due <= now).length * 5;
      return { l, score, seen: seen.length, priority, deadline };
    })
    .sort((a, b) => b.priority - a.priority);
  return { ...summary, topics };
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
