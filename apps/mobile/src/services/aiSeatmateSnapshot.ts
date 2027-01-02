import { computeSeatmateFingerprint, type Locale, type SeatmateTone } from '@astewrist/core';
import {
  scrubSeatmateText,
  type SeatmateProgressSnapshot,
  type SeatmateWeakTopic,
} from '../../../../supabase/functions/_shared/ai-seatmate';
import { day, type Journal } from '../learning/journalCore';
import { dailyBrief, lessonProgress, summaryStats } from '../learning/model';
import { lessons as builtInLessons, type Lesson } from '../reviewer/decks';

export type SeatmateJournalSlice = Pick<
  Journal,
  'goal' | 'marks' | 'days' | 'runs' | 'results' | 'deadlines' | 'tasks' | 'custom'
>;

export interface BuildSeatmateSnapshotParams {
  journal: SeatmateJournalSlice;
  reviewerApproved: boolean;
  activeElapsedMin?: number;
  now?: number;
  lessonsList?: readonly Lesson[];
}

export function buildSeatmateProgressSnapshot({
  journal,
  reviewerApproved,
  activeElapsedMin = 0,
  now = Date.now(),
  lessonsList,
}: BuildSeatmateSnapshotParams): SeatmateProgressSnapshot {
  const dateKey = day(now);
  const yesterdayKey = day(now, -1);
  const sevenDayCutoffKey = day(now, -6);
  const hour = new Date(now).getHours();
  const timeOfDay: 'morning' | 'afternoon' | 'evening' =
    hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';

  const dayStart = new Date(now).setHours(0, 0, 0, 0);
  const progress = summaryStats(
    {
      marks: journal.marks,
      days: journal.days,
      runs: journal.runs,
      deadlines: journal.deadlines,
    },
    dayStart,
  );

  let yesterdaySec = 0;
  let last7dSec = 0;
  let sessionsCompletedToday = 0;
  let sessionsCompleted7d = 0;

  for (const run of journal.runs) {
    const runDay = day(run.at);
    const secs = Number.isFinite(run.seconds) && run.seconds > 0 ? run.seconds : 0;
    if (runDay === yesterdayKey) {
      yesterdaySec += secs;
    }
    if (runDay >= sevenDayCutoffKey && runDay <= dateKey) {
      last7dSec += secs;
      if (run.completed) sessionsCompleted7d += 1;
    }
    if (runDay === dateKey && run.completed) {
      sessionsCompletedToday += 1;
    }
  }

  const extraMin = Math.max(0, Math.floor(activeElapsedMin));
  const focusMinutesToday = Math.floor(progress.today / 60) + extraMin;
  const focusGoalMinutes = Math.max(5, Math.min(600, Math.round(journal.goal || 60)));

  const recentSessions = journal.runs.slice(0, 5).map((run) => ({
    title: scrubSeatmateText(run.title, 80) || 'Focus session',
    minutes: Math.max(0, Math.round(run.seconds / 60)),
    completed: Boolean(run.completed),
  }));

  const hasLocalStudySignals =
    Object.keys(journal.marks).length > 0 ||
    journal.results.length > 0 ||
    (journal.tasks?.length ?? 0) > 0 ||
    journal.deadlines.length > 0 ||
    journal.custom.length > 0;
  const studyAvailable = Boolean(reviewerApproved || hasLocalStudySignals);

  if (!studyAvailable) {
    return {
      dateKey,
      timeOfDay,
      focusMinutesToday,
      focusGoalMinutes,
      focusMinutesYesterday: Math.floor(yesterdaySec / 60),
      focusMinutes7d: Math.floor(last7dSec / 60) + extraMin,
      streakDays: progress.streak,
      sessionsCompletedToday,
      sessionsCompleted7d,
      recentSessions,
      studyAvailable: false,
    };
  }

  const brief = dailyBrief(
    {
      marks: journal.marks,
      custom: journal.custom,
      deadlines: journal.deadlines,
      tasks: journal.tasks,
      daily: undefined,
    },
    now,
    false,
  );

  const sourceLessons = lessonsList ?? builtInLessons;
  const weakCandidates: Array<SeatmateWeakTopic & { sortScore: number }> = [];
  for (const lesson of sourceLessons) {
    const lp = lessonProgress(
      { marks: journal.marks, results: journal.results },
      lesson.cards,
      now,
    );
    if (lp.unattempted) continue;
    if (lp.missedCount > 0 || lp.masteryPct < 80) {
      weakCandidates.push({
        title: scrubSeatmateText(lesson.title, 80) || 'Lesson',
        course: scrubSeatmateText(lesson.source.code, 24) || undefined,
        accuracyPct: lp.masteryPct,
        missedCount: lp.missedCount,
        sortScore: lp.missedCount * 100 + (100 - lp.masteryPct),
      });
    }
  }
  weakCandidates.sort((a, b) => b.sortScore - a.sortScore);
  const weakTopics: SeatmateWeakTopic[] = weakCandidates
    .slice(0, 4)
    .map(({ sortScore: _omit, ...topic }) => topic);

  const recentQuizzes = journal.results.slice(0, 3).map((r) => ({
    label: scrubSeatmateText(r.label, 80) || 'Practice quiz',
    right: Math.max(0, Math.min(r.total, r.right)),
    total: Math.max(1, r.total),
  }));

  let nearestDeadlineDays: number | null = null;
  if (progress.deadlines.length > 0) {
    const diffDays = (Date.parse(progress.deadlines[0].date) - Date.parse(dateKey)) / 86_400_000;
    if (Number.isFinite(diffDays)) {
      nearestDeadlineDays = Math.max(0, Math.round(diffDays));
    }
  }

  return {
    dateKey,
    timeOfDay,
    focusMinutesToday,
    focusGoalMinutes,
    focusMinutesYesterday: Math.floor(yesterdaySec / 60),
    focusMinutes7d: Math.floor(last7dSec / 60) + extraMin,
    streakDays: progress.streak,
    sessionsCompletedToday,
    sessionsCompleted7d,
    recentSessions,
    studyAvailable: true,
    quizAccuracyPct: progress.tries > 0 ? progress.accuracy : null,
    totalQuizTries: progress.tries,
    xp: progress.xp,
    level: progress.level,
    missedCount: brief.missedCount,
    dueCount: brief.due,
    weakTopics,
    recentQuizzes,
    pendingTasksCount: brief.pending,
    upcomingDeadlinesCount: progress.deadlines.length,
    nearestDeadlineDays,
  };
}

export function buildSeatmateCheckInFingerprint(params: {
  snapshot: SeatmateProgressSnapshot;
  locale: Locale;
  tone: SeatmateTone;
  nickname?: string;
  studyGoal?: string;
  quizResultCount: number;
}): string {
  return computeSeatmateFingerprint({
    dateKey: params.snapshot.dateKey,
    locale: params.locale,
    tone: params.tone,
    nickname: params.nickname,
    studyGoal: params.studyGoal,
    focusMinutesToday: params.snapshot.focusMinutesToday,
    focusGoalMinutes: params.snapshot.focusGoalMinutes,
    sessionsCompletedToday: params.snapshot.sessionsCompletedToday,
    quizResultCount: params.quizResultCount,
    pendingTasksCount: params.snapshot.pendingTasksCount ?? 0,
    dueCount: params.snapshot.dueCount ?? 0,
    missedCount: params.snapshot.missedCount ?? 0,
    studyAvailable: params.snapshot.studyAvailable,
  });
}
