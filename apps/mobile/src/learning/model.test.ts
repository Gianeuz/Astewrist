import '../reviewer/libraryFixture';
import { describe, expect, it } from 'vitest';
import {
  accepted,
  cards,
  cardsBySubject,
  lessons,
  lessonsBySubject,
} from '../reviewer/decks';
import { searchStudyLibrary } from '../reviewer/search';
import {
  dailyBrief,
  stats,
  summaryStats,
  day,
  dailyCards,
  coverage,
  empty,
  record,
  key,
  imported,
  lessonProgress,
  missedReviewStatus,
  recommendNextActivity,
  summarizeQuizOutcome,
} from './model';
import { empty as coreEmpty, day as coreDay, percent as corePercent, restoreCards } from './journalCore';

describe('study journal', () => {
  it('restores the full saved order including custom cards and rejects missing IDs', () => {
    const custom = imported('Q|A', 'Practice', -1)[0];
    const pool = [cards[0], custom, { ...custom, answer: 'B' }];
    const ids = [key(custom), key(cards[0]), key(custom)];
    expect(restoreCards(pool, ids)).toEqual([custom, cards[0], custom]);
    expect(restoreCards([cards[0]], ids)).toBeUndefined();
    expect(restoreCards(pool, [])).toEqual([]);
  });

  it('advances intervals by confidence and clears mistakes on recall', () => {
    const j = empty(),
      c = cards[0];
    const missed = record(j, c, false, 'Hard', 0);
    expect(missed.marks[key(c)]).toMatchObject({ last: false, due: 600000 });
    const correct = record(missed, c, true, 'Easy', 600000);
    expect(correct.marks[key(c)]).toMatchObject({ last: true, interval: 4, right: 1, tries: 2 });
    expect(stats(correct).accuracy).toBe(50);
    expect(coverage(correct, [c, cards[1]])).toBe(50);
    expect(j.marks).toEqual({});
  });
  it('draws ten unique daily cards consistently', () => {
    const today = dailyCards('2026-12-17');
    expect(new Set(today.map(key)).size).toBe(10);
    expect(today).toEqual(dailyCards('2026-12-17'));
    expect(today).not.toEqual(dailyCards('2026-12-18'));
    expect(new Set(cards.map(key)).size).toBe(cards.length);
  });
  it('counts consecutive active dates and prioritizes weak lessons and deadlines', () => {
    const now = new Date(2026, 11, 17, 12).getTime();
    const j = record(empty(), cards[0], false, 'Hard', now);
    j.days[day(now, -1)] = 1;
    j.days[day(now, -3)] = 1;
    expect(stats(j, now).streak).toBe(2);
    expect(stats(j, now).topics[0].l.id).toBe(cards[0].lecture.id);
    j.deadlines = [{ date: day(now, 1), title: 'Exam', course: 'MATH 4' }];
    expect(stats(j, now).topics[0].l.source.code).toBe('MATH 4');
    expect(stats(j, now).topics.length).toBe(lessons.length);
  });
  it('validates locally imported cards and excludes PDF links', () => {
    expect(imported('Q | A | why', 'Lesson', -1)[0]).toMatchObject({
      question: 'Q',
      answer: 'A',
      why: 'why',
      lecture: { files: [] },
    });
    expect(() => imported('bad line', 'Test', -2)).toThrow();
    expect(() => imported('q|a\nq|b', 'Test', -2)).toThrow();
  });
});

describe('daily insight', () => {
  const now = new Date(2026, 11, 20, 12).getTime();
  it('keeps the summary and full stats consistent across the local day boundary', () => {
    const j = record(empty(), cards[0], true, 'Medium', now);
    j.runs = [59, 121].map((seconds) => ({
      seconds, at: now, title: 'Study', completed: true, id: String(seconds),
    }));
    j.deadlines = [{ date: day(now), title: 'Exam', course: 'COSC 90' }];
    const { topics, ...summary } = stats(j, now);
    expect(topics).toHaveLength(lessons.length);
    expect(summaryStats(j, now)).toEqual(summary);
    expect(summary).toMatchObject({ streak: 1, today: 180, xp: 12, days: { [day(now)]: 3 } });
    expect(summaryStats(j, new Date(2026, 11, 21).getTime()))
      .toMatchObject({ streak: 1, today: 0, deadlines: [] });
  });

  it('counts due cards while deduplicating missed questions in the brief', () => {
    const j = record(empty(), cards[0], false, 'Hard', now);
    j.custom = [cards[0]];
    expect(dailyBrief(j, now)).toMatchObject({ due: 0, missedCount: 1, waitingCount: 1 });
    expect(dailyBrief(j, now + 600000)).toMatchObject({ due: 2, dueNowCount: 1, waitingCount: 0 });
  });
  it('summarizes deadlines, pending tasks and due reviews together', () => {
    const j = record(empty(), cards[0], false, 'Hard', now - 600000);
    j.deadlines = [{ date: day(now, 1), title: 'Exam', course: 'Math' }];
    expect(dailyBrief(j, now - 1).due).toBe(0);
    j.deadlines.push({ date: day(now), title: 'Lab', course: 'Physics' });
    j.tasks = [{ title: 'Read' }, { title: 'Print' }];
    expect(dailyBrief(j, now).text).toBe('1 deadline · 2 tasks · 1 card due');
    expect(dailyBrief(j, now, true).text).toBe('1 deadline · 2 gawain · 1 card');
  });
  it('carries unfinished tasks forward and resets the challenge on a new local day', () => {
    const j = { ...empty(), daily: day(now), tasks: [{ title: 'Read' }, { title: 'Print', completedOn: day(now) }] };
    expect(dailyBrief(j, now)).toMatchObject({ complete: true, pending: 1 });
    expect(dailyBrief(j, now).tasks).toHaveLength(2);
    expect(dailyBrief(j, now + 86400000)).toMatchObject({ complete: false, tasks: [{ title: 'Read' }] });
  });
});

describe('trustworthy lesson progress and retry idempotency', () => {
  const cosc90L2 = lessons.find((l) => l.source.code === 'COSC 90' && l.number === '2')!;
  const cosc90L1 = lessons.find((l) => l.source.code === 'COSC 90' && l.number === '1')!;

  it('distinguishes unattempted lessons from a 0/9 score and never inflates unique attempts on retry', () => {
    expect(cosc90L2.title).toBe('Time complexity');
    expect(cosc90L2.cards).toHaveLength(9);

    const t0 = new Date(2026, 11, 21, 9, 0, 0).getTime();
    const fresh = empty();

    // Unattempted lesson is clearly distinct from a 0/9 score
    const before = lessonProgress(fresh, cosc90L2.cards, t0, cosc90L2.id);
    expect(before).toMatchObject({
      total: 9,
      attempted: 0,
      correct: 0,
      missedCount: 0,
      unattempted: true,
      masteryPct: 0,
      nextReviewAtMs: null,
    });

    // Miss all 9 questions in COSC 90 Lesson 2 at t = 0
    let j = fresh;
    for (const c of cosc90L2.cards) {
      j = record(j, c, false, 'Hard', t0);
    }
    j = {
      ...j,
      results: [{ at: t0, label: 'COSC 90 · Time complexity', right: 0, total: 9, lessonId: cosc90L2.id }],
    };

    const afterZero = lessonProgress(j, cosc90L2.cards, t0 + 60_000, cosc90L2.id);
    expect(afterZero).toMatchObject({
      total: 9,
      attempted: 9,
      correct: 0,
      missedCount: 9,
      unattempted: false,
      masteryPct: 0,
      lastScore: { right: 0, total: 9, at: t0 },
      nextReviewAtMs: t0 + 600_000,
    });
    expect(afterZero.missedCards).toHaveLength(9);

    // Unattempted sibling lesson still reports unattempted: true
    expect(lessonProgress(j, cosc90L1.cards, t0, cosc90L1.id).unattempted).toBe(true);

    // Retrying all 9 questions (getting 4 right, missing 5) must NOT inflate attempted past 9
    const tRetry = t0 + 120_000;
    cosc90L2.cards.forEach((c, idx) => {
      j = record(j, c, idx < 4, 'Medium', tRetry);
    });
    const afterRetry = lessonProgress(j, cosc90L2.cards, tRetry, cosc90L2.id);
    expect(afterRetry).toMatchObject({
      total: 9,
      attempted: 9,
      correct: 4,
      missedCount: 5,
      unattempted: false,
      masteryPct: 44,
    });
    expect(afterRetry.attempted).toBeLessThanOrEqual(afterRetry.total);
  });

  it('tracks real spaced-review wait timing in missedReviewStatus and dailyBrief', () => {
    const t0 = new Date(2026, 11, 21, 10, 0, 0).getTime();
    let j = empty();
    for (const c of cosc90L2.cards) {
      j = record(j, c, false, 'Hard', t0);
    }

    // At t = 1 min: 0 due now, 9 waiting, 9 min remaining until review
    const at1m = missedReviewStatus(j, cards, t0 + 60_000);
    expect(at1m).toEqual({
      missedCount: 9,
      dueNowCount: 0,
      waitingCount: 9,
      nextDueAtMs: t0 + 600_000,
      nextDueInMin: 9,
    });

    const brief1m = dailyBrief(j, t0 + 60_000, false);
    expect(brief1m.due).toBe(0);
    expect(brief1m.missedCount).toBe(9);
    expect(brief1m.nextDueInMin).toBe(9);
    expect(brief1m.text).toContain('9 missed');
    expect(brief1m.text).toContain('9 min');

    const brief1mFil = dailyBrief(j, t0 + 60_000, true);
    expect(brief1mFil.text).toContain('9 mali');

    // At t = 10 min: all 9 become due now
    const at10m = missedReviewStatus(j, cards, t0 + 600_000);
    expect(at10m).toEqual({
      missedCount: 9,
      dueNowCount: 9,
      waitingCount: 0,
      nextDueAtMs: null,
      nextDueInMin: null,
    });
  });
});

describe('smart study recommendations and time picker', () => {
  const now = new Date(2026, 11, 21, 14, 0, 0).getTime();
  const cosc90L2 = lessons.find((l) => l.source.code === 'COSC 90' && l.number === '2')!;

  it('gives an honest starter with no invented data for a new user', () => {
    const rec = recommendNextActivity(empty(), now);
    expect(rec.isNewUserDefault).toBe(true);
    expect(rec.kind).toBe('starter');
    expect(rec.estimatedMin).toBe(5);
    expect(rec.route.pathname).toBe('/reviewer');
    expect(rec.route.params?.mode).toBe('cards');
    expect(rec.reason.toLowerCase()).toContain('no study history');
  });

  it('prioritizes upcoming deadline with missed questions, then due cards, waiting misses, and resume', () => {
    let j = empty();
    j = record(j, cosc90L2.cards[0], false, 'Hard', now - 60_000);
    j = record(j, cosc90L2.cards[1], false, 'Hard', now - 60_000);
    j.deadlines = [{ course: 'COSC 90', title: 'Algorithms Quiz', date: day(now, 1) }];

    const recDeadline = recommendNextActivity(j, now);
    expect(recDeadline.kind).toBe('deadline_mistakes');
    expect(recDeadline.isNewUserDefault).toBe(false);
    expect(recDeadline.route.params).toMatchObject({
      course: 'COSC 90',
      lesson: String(cosc90L2.id),
      retryMissed: '1',
    });

    // Without deadlines: waiting misses suggest immediate retry
    const jWaiting = { ...j, deadlines: [] };
    const recWaiting = recommendNextActivity(jWaiting, now);
    expect(recWaiting.kind).toBe('retry_mistakes');
    expect(recWaiting.route).toEqual({ pathname: '/learning', params: { page: 'misses' } });

    // Once due time arrives (10 min later): suggests due_review
    const recDue = recommendNextActivity(jWaiting, now + 600_000);
    expect(recDue.kind).toBe('due_review');
    expect(recDue.route).toEqual({ pathname: '/learning', params: { page: 'due' } });

    // Unfinished saved session with no misses/due/deadlines suggests resume
    const jSaved = {
      ...empty(),
      saved: {
        params: { course: 'COSC 90', lesson: String(cosc90L2.id), mode: 'quiz' },
        title: 'COSC 90 · Time complexity',
        ids: [key(cosc90L2.cards[0]), key(cosc90L2.cards[1])],
        index: 1,
        missed: [],
      },
    };
    const recResume = recommendNextActivity(jSaved, now);
    expect(recResume.kind).toBe('resume');
    expect(recResume.route.params?.resume).toBe('1');
  });

  it('maps all 5 time buckets (5, 10, 15, 30, 60) cleanly including fallback when missedCount === 0', () => {
    const fresh = empty();
    expect(recommendNextActivity(fresh, now, 5).kind).toBe('flashcards');
    expect(recommendNextActivity(fresh, now, 5).estimatedMin).toBe(5);

    // 10 min fallback when 0 misses and 0 due cards -> flashcards (not empty mistake bank)
    const tenFresh = recommendNextActivity(fresh, now, 10);
    expect(tenFresh.kind).toBe('flashcards');
    expect(tenFresh.route.pathname).toBe('/reviewer');

    // 10 min with misses -> retry_mistakes
    const withMiss = record(fresh, cosc90L2.cards[0], false, 'Hard', now - 60_000);
    expect(recommendNextActivity(withMiss, now, 10).kind).toBe('retry_mistakes');

    // 10 min with 0 misses but due card -> due_review
    const withDue = record(fresh, cosc90L2.cards[0], true, 'Hard', now - 2 * 86_400_000);
    expect(recommendNextActivity(withDue, now, 10).kind).toBe('due_review');

    expect(recommendNextActivity(fresh, now, 15).kind).toBe('short_quiz');
    expect(recommendNextActivity(fresh, now, 30).kind).toBe('focused_lesson');
    expect(recommendNextActivity(fresh, now, 60).kind).toBe('mock_exam');

    // Filipino localization works
    const recFil = recommendNextActivity(fresh, now, 15, true);
    expect(recFil.actionLabel).toBe('Simulan ang quiz');
  });
});

describe('post-quiz outcome summary', () => {
  const cosc90L1 = lessons.find((l) => l.source.code === 'COSC 90' && l.number === '1')!;
  const cosc90L2 = lessons.find((l) => l.source.code === 'COSC 90' && l.number === '2')!;
  const cosc90L5 = lessons.find((l) => l.source.code === 'COSC 90' && l.number === '5')!;

  it('avoids generalizing mastery from 1 question and summarizes strengths, misses, and practice time', () => {
    const deck = [
      cosc90L1.cards[0], // 1 question in L1 -> right (must NOT be in strengths!)
      cosc90L2.cards[0], // 3 questions in L2 -> all missed
      cosc90L2.cards[1],
      cosc90L2.cards[2],
      cosc90L5.cards[0], // 2 questions in L5 -> all right (strength!)
      cosc90L5.cards[1],
    ];
    const missed = [cosc90L2.cards[0], cosc90L2.cards[1], cosc90L2.cards[2]];

    const summary = summarizeQuizOutcome(deck, missed, [cosc90L1, cosc90L2, cosc90L5]);
    expect(summary.right).toBe(3);
    expect(summary.total).toBe(6);
    expect(summary.accuracyPct).toBe(50);

    // 1-question topic goes to singleItemTopics, NOT strengths
    expect(summary.strengths.map((t) => t.lessonId)).toEqual([cosc90L5.id]);
    expect(summary.singleItemTopics.map((t) => t.lessonId)).toEqual([cosc90L1.id]);

    // Missed topic listed with count and estimated practice time
    expect(summary.missedTopics).toEqual([
      expect.objectContaining({
        lessonId: cosc90L2.id,
        course: 'COSC 90',
        title: 'Time complexity',
        missedCount: 3,
        total: 3,
        right: 0,
      }),
    ]);
    expect(summary.estimatedPracticeMin).toBe(3); // ceil(3 * 0.75) === 3
  });
});

describe('indexed full-text study search and bundle split', () => {
  it('finds COSC 90 Lesson 2 (Time complexity) first for "Big O" and tolerates spaces/case', () => {
    const res1 = searchStudyLibrary('Big O');
    expect(res1.lessons.length).toBeGreaterThan(0);
    expect(res1.lessons[0]).toMatchObject({
      course: 'COSC 90',
      lesson: expect.objectContaining({ id: 5, number: '2', title: 'Time complexity' }),
      practiceParams: { course: 'COSC 90', lesson: '5', mode: 'quiz' },
    });
    expect(res1.lessons[0].matchedTerms).toContain('Big O');
    expect(res1.lessons[0].previewQuestion).toBe('Which asymptotic notation gives an upper bound?');

    // Whitespace, case, and punctuation tolerance
    const res2 = searchStudyLibrary('  big   o  ');
    expect(res2.lessons[0].lesson.id).toBe(5);
    expect(res2.lessons[0].course).toBe('COSC 90');

    // Groups duplicate matches within the same lesson into one hit
    const ids = res1.lessons.map((h) => h.lesson.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(res1.lessons[0].matchCount).toBeGreaterThanOrEqual(1);
  });

  it('keeps quiz answers hidden when searching by question text or alias', () => {
    const byQuestion = searchStudyLibrary('upper bound');
    expect(byQuestion.lessons[0].lesson.id).toBe(5);
    expect(byQuestion.lessons[0].previewQuestion).toBe(
      'Which asymptotic notation gives an upper bound?',
    );
    // Must NEVER leak the untyped answer "Big O"
    expect(byQuestion.lessons[0].previewQuestion?.toLowerCase()).not.toContain('big o');
    expect(byQuestion.lessons[0].matchedTerms.join(' ').toLowerCase()).not.toContain('big o');

    // Searching by alias "BFS" finds Breadth-first traversal without exposing full answer text
    const byAlias = searchStudyLibrary('BFS');
    expect(byAlias.lessons[0]).toMatchObject({
      course: 'COSC 90',
      lesson: expect.objectContaining({ title: 'Breadth-first traversal' }),
    });
    expect(byAlias.lessons[0].matchedTerms).toContain('BFS');
    expect(byAlias.lessons[0].matchedTerms).not.toContain('Breadth-first search');
  });

  it('supports diacritic/punctuation normalization, course filtering, and precomputed deck maps', () => {
    const diacritic = searchStudyLibrary('Maximo Viola');
    expect(diacritic.lessons[0].course).toBe('GNED 09');

    const filtered = searchStudyLibrary('graph', undefined, 'COSC 90');
    expect(filtered.lessons.length).toBeGreaterThan(0);
    expect(filtered.lessons.every((h) => h.course === 'COSC 90')).toBe(true);
    expect(filtered.subjects.every(([code]) => code === 'COSC 90')).toBe(true);

    // Precomputed subject maps and exported aliases stay consistent with decks
    expect(cardsBySubject['COSC 90'].length).toBe(
      cards.filter((c) => c.lecture.code === 'COSC 90').length,
    );
    expect(lessonsBySubject['COSC 90'].length).toBe(
      lessons.filter((l) => l.source.code === 'COSC 90').length,
    );
    expect(accepted['Breadth-first search']).toContain('BFS');

    // journalCore helpers match model re-exports
    expect(coreEmpty()).toEqual(empty());
    expect(coreDay(0)).toBe(day(0));
    expect(corePercent(3, 4)).toBe(75);
  });
});
