import { describe, expect, it } from 'vitest';
import {
  MOTION_DURATION,
  MOTION_SPRING,
  nextOverlayPhase,
  resolveDuration,
  type OverlayPhase,
} from './motionTokens';

describe('motionTokens', () => {
  it('exposes the unified motion durations and spring presets', () => {
    expect(MOTION_DURATION).toEqual({
      pressIn: 75,
      pressOut: 150,
      fast: 150,
      normal: 220,
      panelOpen: 230,
      panelClose: 180,
      sheetOpen: 240,
      sheetClose: 180,
      drawerOpen: 220,
      drawerClose: 170,
      theme: 320,
    });
    expect(MOTION_SPRING).toEqual({
      swipe: { duration: 400, dampingRatio: 0.8 },
      tactile: { stiffness: 420, damping: 34, mass: 0.9 },
      segment: { stiffness: 460, damping: 38, mass: 0.85 },
    });
  });

  describe('resolveDuration', () => {
    it('returns the exact duration when reduced motion is disabled', () => {
      expect(resolveDuration(MOTION_DURATION.panelOpen, false)).toBe(230);
      expect(resolveDuration(MOTION_DURATION.fast, false)).toBe(150);
      expect(resolveDuration(0, false)).toBe(0);
    });

    it('returns 0 when reduced motion is enabled', () => {
      expect(resolveDuration(MOTION_DURATION.panelOpen, true)).toBe(0);
      expect(resolveDuration(MOTION_DURATION.sheetClose, true)).toBe(0);
      expect(resolveDuration(MOTION_DURATION.theme, true)).toBe(0);
    });

    it('clamps negative durations to 0', () => {
      expect(resolveDuration(-50, false)).toBe(0);
      expect(resolveDuration(-50, true)).toBe(0);
    });
  });

  describe('nextOverlayPhase', () => {
    it('stays closed with no unmount timer when idle', () => {
      expect(nextOverlayPhase(false, 'closed', MOTION_DURATION.sheetClose, false)).toEqual({
        phase: 'closed',
        unmountDelayMs: null,
      });
      expect(nextOverlayPhase(false, 'closed', MOTION_DURATION.sheetClose, true)).toEqual({
        phase: 'closed',
        unmountDelayMs: null,
      });
    });

    it('opens immediately from closed or open with no unmount timer', () => {
      expect(nextOverlayPhase(true, 'closed', MOTION_DURATION.sheetClose, false)).toEqual({
        phase: 'open',
        unmountDelayMs: null,
      });
      expect(nextOverlayPhase(true, 'open', MOTION_DURATION.sheetClose, false)).toEqual({
        phase: 'open',
        unmountDelayMs: null,
      });
      expect(nextOverlayPhase(true, 'closed', MOTION_DURATION.sheetClose, true)).toEqual({
        phase: 'open',
        unmountDelayMs: null,
      });
    });

    it('enters closing phase with exitMs delay when closing under normal motion', () => {
      expect(nextOverlayPhase(false, 'open', MOTION_DURATION.sheetClose, false)).toEqual({
        phase: 'closing',
        unmountDelayMs: 180,
      });
      expect(nextOverlayPhase(false, 'closing', MOTION_DURATION.drawerClose, false)).toEqual({
        phase: 'closing',
        unmountDelayMs: 170,
      });
    });

    it('cancels pending unmount when re-opened mid-exit', () => {
      expect(nextOverlayPhase(true, 'closing', MOTION_DURATION.sheetClose, false)).toEqual({
        phase: 'open',
        unmountDelayMs: null,
      });
    });

    it('skips closing phase and closes immediately under reduced motion or zero exit duration', () => {
      expect(nextOverlayPhase(false, 'open', MOTION_DURATION.sheetClose, true)).toEqual({
        phase: 'closed',
        unmountDelayMs: null,
      });
      expect(nextOverlayPhase(false, 'closing', MOTION_DURATION.sheetClose, true)).toEqual({
        phase: 'closed',
        unmountDelayMs: null,
      });
      expect(nextOverlayPhase(false, 'open', 0, false)).toEqual({
        phase: 'closed',
        unmountDelayMs: null,
      });
      expect(nextOverlayPhase(false, 'open', -10, false)).toEqual({
        phase: 'closed',
        unmountDelayMs: null,
      });
    });

    it('is idempotent for every state and option combination', () => {
      const phases: OverlayPhase[] = ['closed', 'open', 'closing'];
      const exits = [0, 150, 180];
      for (const open of [false, true]) {
        for (const current of phases) {
          for (const exitMs of exits) {
            for (const reduced of [false, true]) {
              const first = nextOverlayPhase(open, current, exitMs, reduced);
              const second = nextOverlayPhase(open, first.phase, exitMs, reduced);
              expect(second).toEqual(first);
            }
          }
        }
      }
    });
  });
});
