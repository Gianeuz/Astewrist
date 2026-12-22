import { it, expect } from 'vitest';
import { sessionReducer, createInitialSessionState, type SessionConfig } from '@astewrist/core';
import { notificationPlan } from './notificationPlan';
const now = new Date(2026, 11, 22, 23, 50).getTime();
function start(mode: SessionConfig['mode']) {
  return sessionReducer(
    createInitialSessionState(),
    {
      type: 'START_SESSION',
      id: 'a',
      config: {
        mode,
        title: 'test',
        overnightPreset: 'power_nap',
        durationMinutes: 25,
        eyeBreakIntervalMin: 20,
        hydrationIntervalMin: 45,
        silentOnly: false,
        leadStage1Min: 10,
        leadStage2Min: 5,
        leadStage3Min: 1,
      },
    },
    now,
  ).state;
}
it('schedules one wake after midnight and moves it on resume', () => {
  const state = start('hackathon_overnight');
  expect(notificationPlan(state, now)).toEqual([
    { kind: 'wake', at: now + 1500000, willPlayAudio: false },
  ]);
  const paused = sessionReducer(state, { type: 'PAUSE_SESSION' }, now + 1000).state;
  expect(notificationPlan(paused, now + 1000)).toEqual([]);
  const resumed = sessionReducer(paused, { type: 'RESUME_SESSION' }, now + 6000).state;
  expect(notificationPlan(resumed, now + 6000)[0].at).toBe(now + 1505000);
  expect(
    notificationPlan(
      sessionReducer(resumed, { type: 'END_SESSION' }, now + 7000).state,
      now + 7000,
    ),
  ).toEqual([]);
});
it('forces silent exam checkpoints and keeps focus reminders', () => {
  const plan = notificationPlan(start('lab_exam'), now, true);
  expect(plan).toHaveLength(4);
  expect(plan.some((x) => x.willPlayAudio)).toBe(false);
  expect(notificationPlan(start('deep_work'), now).length).toBeGreaterThan(1);
});
