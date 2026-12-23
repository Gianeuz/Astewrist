import { it, expect, describe } from 'vitest';
import { SessionConfigSchema } from '../schemas/domain';
import {
  alertEngineReducer,
  createInitialAlertEngineState,
  getTopActiveAlert,
} from './escalation-engine';
import {
  createInitialSessionState,
  getNextScheduledAlert,
  sessionReducer,
} from './session-machine';
function start(mode = 'deep_work') {
  const config = SessionConfigSchema.parse({
    mode,
    title: 'Test',
    durationMinutes: 50,
    ...(mode === 'deep_work' ? { focusBlockMin: 25, breakMin: 5 } : { checkInMin: 10 }),
  });
  return sessionReducer(
    createInitialSessionState(),
    { type: 'START_SESSION', id: 'abc', config },
    0,
  ).state;
}
it('excludes rest and pause time from focus minutes and fires one completion', () => {
  const initial = start();
  const rest = sessionReducer(initial, { type: 'TICK' }, 25 * 60000);
  expect(rest.state.breakSec).toBe(300);
  expect(rest.effects[0]).toMatchObject({ title: 'Pomodoro break' });
  const active = sessionReducer(
    rest.state,
    { type: 'CONFIRM_SESSION_ALERT', via: 'phone_ui', confirmationLabel: 'OK' },
    25 * 60000,
  ).state;
  const pause = sessionReducer(active, { type: 'PAUSE_SESSION' }, 26 * 60000).state;
  const resume = sessionReducer(pause, { type: 'RESUME_SESSION' }, 28 * 60000).state;
  const last = sessionReducer(resume, { type: 'TICK' }, 32 * 60000);
  expect(last.state).toMatchObject({ elapsedSec: 1500, remainingSec: 1500, breakSec: 0 });
  const finish = sessionReducer(last.state, { type: 'TICK' }, 57 * 60000);
  expect(finish.state).toMatchObject({ elapsedSec: 3000, status: 'completed' });
  expect(sessionReducer(finish.state, { type: 'END_SESSION' }, 58 * 60000)).toEqual({
    state: finish.state,
    effects: [],
  });
  expect(finish.effects.some((e) => e.type === 'TRIGGER_ALERT')).toBe(true);
  expect(sessionReducer(finish.state, { type: 'TICK' }, 58 * 60000).effects).toHaveLength(0);
});
it('schedules periodic overnight checks without firing on each tick', () => {
  const first = sessionReducer(start('hackathon_overnight'), { type: 'TICK' }, 600000);
  expect(first.effects[0]).toMatchObject({ title: 'Overnight check-in' });
  expect(sessionReducer(first.state, { type: 'TICK' }, 601000).effects).toHaveLength(0);
});

it.each(['Ocean', 'Forest', 'Stream', 'Campfire'])('supports %s during a 90-minute block', (sound) => {
  const config = SessionConfigSchema.parse({
    mode: 'deep_work', title: 'Study', durationMinutes: 120, focusBlockMin: 90, breakMin: 5, sound,
  });
  const active = sessionReducer(createInitialSessionState(), {
    type: 'START_SESSION', id: 'long', config,
  }, 0).state;
  expect(active.config?.sound).toBe(sound);
  const rest = sessionReducer(active, { type: 'TICK' }, 90 * 60000);
  expect(rest.state).toMatchObject({ breakSec: 300, remainingSec: 1800 });
  expect(rest.effects[0]).toMatchObject({ title: 'Pomodoro break' });
});

describe('Overnight Power nap vs Stay awake & next scheduled alert', () => {
  it('schedules zero check-ins or countdown warnings before minute 25 in Power nap and escalates after wake until confirmed', () => {
    const config = SessionConfigSchema.parse({
      mode: 'hackathon_overnight',
      title: 'Power nap',
      durationMinutes: 25,
      overnightPreset: 'power_nap',
      checkInMin: 10,
      leadStage1Min: 10,
      leadStage2Min: 5,
      leadStage3Min: 1,
    });

    let session = sessionReducer(
      createInitialSessionState(),
      { type: 'START_SESSION', id: 'nap-1', config },
      0,
    ).state;

    // 10m, 20m, 23m, 24m must emit zero alerts
    for (const min of [10, 20, 23, 24]) {
      const tick = sessionReducer(session, { type: 'TICK' }, min * 60_000);
      session = tick.state;
      expect(tick.effects).toEqual([]);
      expect(session.status).toBe('active');
      expect(session.triggeredStage1).toBe(false);
      expect(session.triggeredStage2).toBe(false);
      expect(session.triggeredStage3).toBe(false);
    }

    // At 25:00 -> emits Stage 1 TIMER_JOB_WAKEUP and keeps status alerting until confirmed
    const wakeAtMs = 25 * 60_000;
    const wakeTick = sessionReducer(session, { type: 'TICK' }, wakeAtMs);
    session = wakeTick.state;
    expect(session.status).toBe('alerting');
    expect(session.currentEscalationStage).toBe(1);
    expect(session.remainingSec).toBe(0);
    expect(wakeTick.effects).toHaveLength(1);
    const wakeEffect = wakeTick.effects[0]!;
    expect(wakeEffect).toMatchObject({
      type: 'TRIGGER_ALERT',
      patternId: 'TIMER_JOB_WAKEUP',
      initialStage: 1,
      title: 'Power nap · Wake up',
      subtitle: 'Power nap complete — escalating until confirmed.',
      confirmLabel: "I'm awake",
      sourceType: 'session',
      sourceId: 'nap-1-end',
    });

    // Subsequent ticks while alerting do not emit duplicate alerts or auto-complete
    const afterWakeTick = sessionReducer(session, { type: 'TICK' }, wakeAtMs + 10_000);
    expect(afterWakeTick.effects).toEqual([]);
    expect(afterWakeTick.state.status).toBe('alerting');

    // Feed into alertEngineReducer: escalates Stage 1 -> 2 -> 3 -> phone fallback until acknowledged
    let alertState = createInitialAlertEngineState();
    if (wakeEffect.type === 'TRIGGER_ALERT') {
      alertState = alertEngineReducer(
        alertState,
        {
          type: 'TRIGGER_ALERT',
          id: 'alert-nap-1',
          patternId: wakeEffect.patternId,
          title: wakeEffect.title,
          subtitle: wakeEffect.subtitle,
          confirmLabel: wakeEffect.confirmLabel,
          initialStage: wakeEffect.initialStage,
          sourceType: wakeEffect.sourceType,
          sourceId: wakeEffect.sourceId,
        },
        wakeAtMs,
      ).state;
    }
    expect(getTopActiveAlert(alertState)?.stage).toBe(1);

    alertState = alertEngineReducer(alertState, { type: 'TICK' }, wakeAtMs + 30_000).state;
    expect(getTopActiveAlert(alertState)?.stage).toBe(2);

    alertState = alertEngineReducer(alertState, { type: 'TICK' }, wakeAtMs + 60_000).state;
    expect(getTopActiveAlert(alertState)?.stage).toBe(3);

    const fallback = alertEngineReducer(alertState, { type: 'TICK' }, wakeAtMs + 105_000);
    expect(getTopActiveAlert(fallback.state)?.status).toBe('escalated_phone');

    // Confirming acknowledges the alert and completes the Power nap session
    alertState = alertEngineReducer(
      fallback.state,
      { type: 'ACKNOWLEDGE_TOP', ackSource: 'phone_ui' },
      wakeAtMs + 110_000,
    ).state;
    expect(getTopActiveAlert(alertState)).toBeNull();

    session = sessionReducer(
      session,
      { type: 'CONFIRM_SESSION_ALERT', confirmationLabel: "I'm awake", via: 'phone_ui' },
      wakeAtMs + 110_000,
    ).state;
    expect(session.status).toBe('completed');
  });

  it('preserves configurable check-ins and lead warnings in Stay awake preset', () => {
    const config = SessionConfigSchema.parse({
      mode: 'hackathon_overnight',
      title: 'Overnight build',
      durationMinutes: 40,
      overnightPreset: 'stay_awake',
      checkInMin: 10,
      leadStage1Min: 10,
      leadStage2Min: 5,
      leadStage3Min: 1,
    });
    let session = sessionReducer(
      createInitialSessionState(),
      { type: 'START_SESSION', id: 'stay-1', config },
      0,
    ).state;

    const check10 = sessionReducer(session, { type: 'TICK' }, 10 * 60_000);
    expect(check10.effects[0]).toMatchObject({ title: 'Overnight check-in' });
    session = sessionReducer(
      check10.state,
      { type: 'CONFIRM_SESSION_ALERT', confirmationLabel: "I'm awake", via: 'phone_ui' },
      10 * 60_000 + 1_000,
    ).state;

    const lead1 = sessionReducer(session, { type: 'TICK' }, 30 * 60_000);
    expect(lead1.state.currentEscalationStage).toBe(1);
    expect(lead1.effects.some((e) => e.type === 'TRIGGER_ALERT' && e.patternId === 'TIMER_JOB_WAKEUP')).toBe(true);
  });

  it('computes accurate next scheduled alerts across pause, resume, and crossing midnight', () => {
    // 23:45 local time + 25 min power nap -> 00:10 next day (crossesMidnight: true)
    const startAt = new Date(2026, 11, 22, 23, 45, 0, 0).getTime();
    const napConfig = SessionConfigSchema.parse({
      mode: 'hackathon_overnight',
      title: 'Late nap',
      durationMinutes: 25,
      overnightPreset: 'power_nap',
    });

    let nap = sessionReducer(
      createInitialSessionState(),
      { type: 'START_SESSION', id: 'nap-mid', config: napConfig },
      startAt,
    ).state;

    const initialNext = getNextScheduledAlert(nap, startAt);
    expect(initialNext).toEqual({
      kind: 'wake',
      atMs: new Date(2026, 11, 23, 0, 10, 0, 0).getTime(),
      remainingSec: 1500,
      stage: 1,
      crossesMidnight: true,
    });

    // Pause at 23:55 (10 min elapsed, 15 min remaining)
    const pauseAt = startAt + 10 * 60_000;
    nap = sessionReducer(nap, { type: 'TICK' }, pauseAt).state;
    nap = sessionReducer(nap, { type: 'PAUSE_SESSION' }, pauseAt).state;

    // While paused at 23:57 (+2m pause): wake shifts to 00:12, still crosses midnight
    const pausedBeforeMidnight = getNextScheduledAlert(nap, pauseAt + 2 * 60_000);
    expect(pausedBeforeMidnight).toEqual({
      kind: 'wake',
      atMs: new Date(2026, 11, 23, 0, 12, 0, 0).getTime(),
      remainingSec: 900,
      stage: 1,
      crossesMidnight: true,
    });

    // While paused at 00:00 (+5m pause): wake shifts to 00:15, now same calendar day!
    const resumeAt = new Date(2026, 11, 23, 0, 0, 0, 0).getTime();
    const pausedAfterMidnight = getNextScheduledAlert(nap, resumeAt);
    expect(pausedAfterMidnight).toEqual({
      kind: 'wake',
      atMs: new Date(2026, 11, 23, 0, 15, 0, 0).getTime(),
      remainingSec: 900,
      stage: 1,
      crossesMidnight: false,
    });

    // Resume at 00:00 -> matches paused projection seamlessly
    nap = sessionReducer(nap, { type: 'RESUME_SESSION' }, resumeAt).state;
    expect(getNextScheduledAlert(nap, resumeAt)).toEqual({
      kind: 'wake',
      atMs: new Date(2026, 11, 23, 0, 15, 0, 0).getTime(),
      remainingSec: 900,
      stage: 1,
      crossesMidnight: false,
    });

    // Stay awake check-ins -> lead -> complete across midnight
    const stayConfig = SessionConfigSchema.parse({
      mode: 'hackathon_overnight',
      title: 'Sprint',
      durationMinutes: 30,
      overnightPreset: 'stay_awake',
      checkInMin: 10,
      leadStage1Min: 10,
      leadStage2Min: 5,
      leadStage3Min: 1,
    });
    let stay = sessionReducer(
      createInitialSessionState(),
      { type: 'START_SESSION', id: 'stay-mid', config: stayConfig },
      startAt,
    ).state;

    // At 23:45 -> check-in at 23:55 (same day)
    expect(getNextScheduledAlert(stay, startAt)).toMatchObject({
      kind: 'checkin',
      atMs: startAt + 10 * 60_000,
      crossesMidnight: false,
    });
    // At 23:55 (after check-in) -> next is Stage 1 lead at 00:05 (crosses midnight, because check-in at 20m == stage 1 boundary)
    stay = sessionReducer(stay, { type: 'TICK' }, startAt + 10 * 60_000).state;
    expect(getNextScheduledAlert(stay, startAt + 10 * 60_000)).toMatchObject({
      kind: 'lead',
      stage: 1,
      atMs: startAt + 20 * 60_000,
      crossesMidnight: true,
    });

    // Pomodoro break -> focus -> lead -> complete
    let pom = start('deep_work');
    expect(getNextScheduledAlert(pom, 0)).toMatchObject({
      kind: 'break',
      atMs: 25 * 60_000,
      remainingSec: 1500,
    });
    pom = sessionReducer(pom, { type: 'TICK' }, 25 * 60_000).state;
    expect(getNextScheduledAlert(pom, 25 * 60_000)).toMatchObject({
      kind: 'focus',
      atMs: 30 * 60_000,
      remainingSec: 300,
    });
    pom = sessionReducer(pom, { type: 'TICK' }, 30 * 60_000).state;
    expect(getNextScheduledAlert(pom, 30 * 60_000)).toMatchObject({
      kind: 'lead',
      stage: 1,
      atMs: 45 * 60_000,
      remainingSec: 900,
    });

    // Exam mode lead 1 -> 2 -> 3 -> complete -> none
    const examConfig = SessionConfigSchema.parse({
      mode: 'lab_exam',
      title: 'Quiz',
      durationMinutes: 20,
      leadStage1Min: 10,
      leadStage2Min: 5,
      leadStage3Min: 1,
    });
    let exam = sessionReducer(
      createInitialSessionState(),
      { type: 'START_SESSION', id: 'exam-1', config: examConfig },
      0,
    ).state;
    expect(getNextScheduledAlert(exam, 0)).toMatchObject({ kind: 'lead', stage: 1, atMs: 10 * 60_000 });
    exam = sessionReducer(exam, { type: 'TICK' }, 10 * 60_000).state;
    expect(getNextScheduledAlert(exam, 10 * 60_000)).toMatchObject({ kind: 'lead', stage: 2, atMs: 15 * 60_000 });
    exam = sessionReducer(exam, { type: 'TICK' }, 15 * 60_000).state;
    expect(getNextScheduledAlert(exam, 15 * 60_000)).toMatchObject({ kind: 'lead', stage: 3, atMs: 19 * 60_000 });
    exam = sessionReducer(exam, { type: 'TICK' }, 19 * 60_000).state;
    expect(getNextScheduledAlert(exam, 19 * 60_000)).toMatchObject({ kind: 'complete', atMs: 20 * 60_000 });
    exam = sessionReducer(exam, { type: 'TICK' }, 20 * 60_000).state;
    expect(getNextScheduledAlert(exam, 20 * 60_000)).toMatchObject({ kind: 'none', atMs: null, remainingSec: null });
  });
});
