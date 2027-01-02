import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SEATMATE_PREFERENCES,
  SeatmateCardSchema,
  SeatmatePreferencesSchema,
  buildLocalSeatmateCard,
  buildLocalSeatmateReply,
  compactSeatmateMemory,
  computeSeatmateFingerprint,
  type LocalSeatmateSnapshot,
  type SeatmateTone,
} from './seatmate';
import { TRANSLATIONS } from '../i18n/translations';

const baseSnapshot: LocalSeatmateSnapshot = {
  dateKey: '2027-01-02',
  timeOfDay: 'morning',
  focusMinutesToday: 25,
  focusGoalMinutes: 60,
  focusMinutesYesterday: 40,
  focusMinutes7d: 145,
  streakDays: 4,
  sessionsCompletedToday: 1,
  sessionsCompleted7d: 5,
  recentSessions: [{ title: 'OS Scheduling', minutes: 25, completed: true }],
  studyAvailable: true,
  quizAccuracyPct: 78,
  totalQuizTries: 20,
  xp: 260,
  level: 2,
  missedCount: 3,
  dueCount: 2,
  weakTopics: [{ title: 'Deadlocks', course: 'COSC 75', accuracyPct: 50, missedCount: 3 }],
  recentQuizzes: [{ label: 'COSC 75 · Deadlocks', right: 3, total: 6 }],
  pendingTasksCount: 2,
  upcomingDeadlinesCount: 1,
  nearestDeadlineDays: 2,
};

const emptySnapshot: LocalSeatmateSnapshot = {
  dateKey: '2027-01-02',
  timeOfDay: 'morning',
  focusMinutesToday: 0,
  focusGoalMinutes: 60,
  focusMinutesYesterday: 0,
  focusMinutes7d: 0,
  streakDays: 0,
  sessionsCompletedToday: 0,
  sessionsCompleted7d: 0,
  recentSessions: [],
  studyAvailable: false,
};

const TONES: SeatmateTone[] = ['friendly', 'professional', 'motivational', 'casual'];

describe('Seatmate core schemas & fingerprint', () => {
  it('applies safe defaults and validates preference bounds', () => {
    expect(DEFAULT_SEATMATE_PREFERENCES).toEqual({
      enabled: true,
      tone: 'friendly',
      nickname: '',
      studyGoal: '',
      byokSessionOnly: false,
      byokModel: 'gemini-3.5-flash-lite',
    });
    expect(SeatmatePreferencesSchema.safeParse({ tone: 'unknown' }).success).toBe(false);
    expect(SeatmatePreferencesSchema.safeParse({ nickname: 'a'.repeat(40) }).success).toBe(false);
    expect(SeatmatePreferencesSchema.safeParse({ byokModel: 'gemini-helium' }).success).toBe(true);
  });

  it('buckets focus minutes in 5-min steps and invalidates on meaningful changes', () => {
    const base = {
      dateKey: '2027-01-02',
      locale: 'en' as const,
      tone: 'friendly' as const,
      nickname: 'Gia',
      studyGoal: 'Ace midterms',
      focusMinutesToday: 26,
      focusGoalMinutes: 60,
      sessionsCompletedToday: 1,
      quizResultCount: 2,
      pendingTasksCount: 1,
      dueCount: 0,
      missedCount: 2,
      studyAvailable: true,
    };
    // 26 and 29 fall in the same 25-min bucket
    expect(computeSeatmateFingerprint(base)).toBe(
      computeSeatmateFingerprint({ ...base, focusMinutesToday: 29 }),
    );
    // Crossing to 30 min invalidates
    expect(computeSeatmateFingerprint(base)).not.toBe(
      computeSeatmateFingerprint({ ...base, focusMinutesToday: 30 }),
    );
    // Tone, locale, date, completed session, quiz count, tasks, missed count all invalidate
    expect(computeSeatmateFingerprint(base)).not.toBe(
      computeSeatmateFingerprint({ ...base, tone: 'casual' }),
    );
    expect(computeSeatmateFingerprint(base)).not.toBe(
      computeSeatmateFingerprint({ ...base, locale: 'fil' }),
    );
    expect(computeSeatmateFingerprint(base)).not.toBe(
      computeSeatmateFingerprint({ ...base, dateKey: '2027-01-03' }),
    );
    expect(computeSeatmateFingerprint(base)).not.toBe(
      computeSeatmateFingerprint({ ...base, sessionsCompletedToday: 2 }),
    );
  });

  it('deduplicates and caps coaching memory notes at 6 items', () => {
    let notes = compactSeatmateMemory([], 'Prefers 25-min OS blocks.', 6, 100);
    notes = compactSeatmateMemory(notes, 'prefers 25-min OS blocks', 6, 200);
    expect(notes).toHaveLength(1);
    expect(notes[0].createdAt).toBe(200);

    for (let i = 1; i <= 8; i++) {
      notes = compactSeatmateMemory(notes, `Coaching takeaway number ${i}`, 6, 200 + i);
    }
    expect(notes).toHaveLength(6);
    expect(notes[0].text).toBe('Coaching takeaway number 8');
  });
});

describe('Deterministic bilingual local coach fallback', () => {
  it.each(['en', 'fil'] as const)('produces schema-valid cards across all 4 tones in %s', (locale) => {
    for (const tone of TONES) {
      const fresh = buildLocalSeatmateCard({
        kind: 'checkin',
        tone,
        locale,
        snapshot: emptySnapshot,
      });
      expect(SeatmateCardSchema.safeParse(fresh).success).toBe(true);
      expect(fresh.message).toContain('0');

      const mid = buildLocalSeatmateCard({
        kind: 'checkin',
        tone,
        locale,
        nickname: 'Gia',
        studyGoal: 'Finish OS lab',
        snapshot: baseSnapshot,
      });
      expect(SeatmateCardSchema.safeParse(mid).success).toBe(true);
      expect(mid.message).toContain('25');

      const hit = buildLocalSeatmateCard({
        kind: 'checkin',
        tone,
        locale,
        snapshot: { ...baseSnapshot, focusMinutesToday: 65 },
      });
      expect(SeatmateCardSchema.safeParse(hit).success).toBe(true);
      expect(hit.message).toContain('65');

      const sessionCard = buildLocalSeatmateCard({
        kind: 'session_reaction',
        tone,
        locale,
        snapshot: baseSnapshot,
        sessionEvent: {
          id: 'run-1',
          title: 'OS Scheduling',
          minutes: 25,
          completed: true,
        },
      });
      expect(SeatmateCardSchema.safeParse(sessionCard).success).toBe(true);
      expect(sessionCard.message).toContain('25');
      expect(sessionCard.message).toContain('OS Scheduling');

      const quizCard = buildLocalSeatmateCard({
        kind: 'quiz_reaction',
        tone,
        locale,
        snapshot: baseSnapshot,
        quizEvent: {
          id: 'quiz-1',
          label: 'COSC 75 · Deadlocks',
          right: 4,
          total: 6,
          accuracyPct: 67,
          missedTopics: ['Banker Algorithm'],
          strengths: ['Mutex Basics'],
        },
      });
      expect(SeatmateCardSchema.safeParse(quizCard).success).toBe(true);
      expect(quizCard.message).toContain('4');
      expect(quizCard.message).toContain('Banker Algorithm');
    }
  });

  it('returns grounded conversational fallback replies for chat prompts in EN and FIL', () => {
    for (const locale of ['en', 'fil'] as const) {
      for (const prompt of ['Check my progress', 'Plan my next session', 'I feel tired', 'Focus tips']) {
        const res = buildLocalSeatmateReply({
          tone: 'friendly',
          locale,
          nickname: 'Gia',
          snapshot: baseSnapshot,
          userMessage: prompt,
        });
        expect(res.reply.length).toBeGreaterThan(20);
      }
    }
  });

  it('keeps EN and FIL seatmate translation keys in 1:1 parity', () => {
    const enKeys = Object.keys(TRANSLATIONS.en).filter((k) => k.startsWith('seatmate.'));
    const filKeys = Object.keys(TRANSLATIONS.fil).filter((k) => k.startsWith('seatmate.'));
    expect(enKeys.length).toBeGreaterThan(40);
    expect(filKeys.sort()).toEqual(enKeys.sort());
  });
});
