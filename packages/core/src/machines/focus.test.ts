import { it, expect } from 'vitest';
import { SessionConfigSchema } from '../schemas/domain';
import { createInitialSessionState, sessionReducer } from './session-machine';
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
