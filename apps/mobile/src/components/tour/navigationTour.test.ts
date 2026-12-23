import { describe, expect, it } from 'vitest';
import { arrive, FIRST_STEP, relativeTarget, TOUR_STEPS, type TourState } from './navigationTour';

describe('navigation tutorial', () => {
  it('requires one requested, focused destination per step and finishes on Home', () => {
    const tabs = ['session', 'study', 'log', 'settings', 'home'];
    expect(TOUR_STEPS.map((step) => step.tab)).toEqual(tabs);
    for (const [index, tab] of tabs.entries()) {
      const idle = { index, waiting: false };
      expect(arrive(idle, tab)).toBe(idle);
      const waiting = { index, waiting: true };
      expect(arrive(waiting, tabs[(index + 1) % tabs.length])).toBe(waiting);
      expect(arrive(waiting, tab)).toEqual(
        index === 4 ? 'complete' : { index: index + 1, waiting: false },
      );
    }
  });

  it('waits for Home before replaying step one from Settings', () => {
    const replay: TourState = { index: -1, waiting: true };
    expect(arrive(replay, 'settings')).toBe(replay);
    expect(arrive(replay, 'home')).toEqual(FIRST_STEP);
  });

  it('uses the local frame origin and ignores missing or off-screen buttons', () => {
    const frame = { x: 450, y: 40, width: 404, height: 860 };
    const button = { x: 484, y: 820, width: 68, height: 52 };
    expect(relativeTarget(frame, button)).toEqual({ x: 34, y: 780, width: 68, height: 52 });
    expect(relativeTarget(frame, { ...button, width: 0 })).toBeNull();
    expect(relativeTarget(frame, { ...button, y: 880 })).toBeNull();
    expect(relativeTarget(frame, { ...button, x: 10 })).toBeNull();
  });
});
