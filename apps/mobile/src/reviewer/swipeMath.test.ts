import { describe, expect, it } from 'vitest';
import {
  SWIPE_EXIT_DISTANCE,
  SWIPE_THRESHOLD,
  applySwipeResistance,
  canCommitSwipe,
  swipeCueProgress,
  swipeTiltDeg,
} from './swipeMath';

describe('swipeMath', () => {
  it('exports the expected threshold and exit distance constants', () => {
    expect(SWIPE_THRESHOLD).toBe(64);
    expect(SWIPE_EXIT_DISTANCE).toBe(260);
  });

  describe('applySwipeResistance', () => {
    it('tracks 1:1 up to the threshold in both directions', () => {
      expect(applySwipeResistance(0)).toBe(0);
      expect(Object.is(applySwipeResistance(-0), 0)).toBe(true);
      expect(applySwipeResistance(24)).toBe(24);
      expect(applySwipeResistance(-24)).toBe(-24);
      expect(applySwipeResistance(SWIPE_THRESHOLD)).toBe(SWIPE_THRESHOLD);
      expect(applySwipeResistance(-SWIPE_THRESHOLD)).toBe(-SWIPE_THRESHOLD);
    });

    it('applies smooth bounded resistance past the threshold symmetrically', () => {
      const rightNear = applySwipeResistance(SWIPE_THRESHOLD + 16);
      const rightFar = applySwipeResistance(SWIPE_THRESHOLD + 100);
      expect(applySwipeResistance(SWIPE_THRESHOLD + 0.01)).toBeCloseTo(SWIPE_THRESHOLD + 0.01, 4);
      expect(applySwipeResistance(10_000)).toBeLessThan(SWIPE_THRESHOLD * 2);
      expect(rightNear).toBeGreaterThan(SWIPE_THRESHOLD);
      expect(rightFar).toBeGreaterThan(rightNear);
      expect(rightFar).toBeLessThan(SWIPE_THRESHOLD + 100);

      expect(applySwipeResistance(-(SWIPE_THRESHOLD + 16))).toBeCloseTo(-rightNear, 6);
      expect(applySwipeResistance(-(SWIPE_THRESHOLD + 100))).toBeCloseTo(-rightFar, 6);
    });

    it('supports custom thresholds and ignores non-finite inputs', () => {
      expect(applySwipeResistance(30, 40)).toBe(30);
      expect(applySwipeResistance(49, 40)).toBeGreaterThan(40);
      expect(applySwipeResistance(49, 40)).toBeLessThan(49);
      expect(applySwipeResistance(Number.NaN)).toBe(0);
      expect(applySwipeResistance(Number.POSITIVE_INFINITY)).toBe(0);
    });
  });

  describe('canCommitSwipe', () => {
    it('commits horizontal swipes exceeding threshold in left and right directions', () => {
      expect(canCommitSwipe(65, 0)).toBe(true);
      expect(canCommitSwipe(-65, 0)).toBe(true);
      expect(canCommitSwipe(90, 40)).toBe(true);
      expect(canCommitSwipe(-90, -40)).toBe(true);
    });

    it('accepts intentional short flicks while ignoring jitter, scrolling and reversals', () => {
      expect(canCommitSwipe(30, 8, 64, 820)).toBe(true);
      expect(canCommitSwipe(-30, 8, 64, -820)).toBe(true);
      expect(canCommitSwipe(30, 8, 64, 220)).toBe(false);
      expect(canCommitSwipe(12, 2, 64, 1100)).toBe(false);
      expect(canCommitSwipe(30, 40, 64, 920)).toBe(false);
      expect(canCommitSwipe(-80, 5, 64, 920)).toBe(false);
    });

    it('rejects swipes at or below the threshold', () => {
      expect(canCommitSwipe(0, 0)).toBe(false);
      expect(canCommitSwipe(32, 0)).toBe(false);
      expect(canCommitSwipe(SWIPE_THRESHOLD, 0)).toBe(false);
      expect(canCommitSwipe(-SWIPE_THRESHOLD, 0)).toBe(false);
    });

    it('lets vertical scroll win when vertical travel meets or exceeds horizontal travel', () => {
      expect(canCommitSwipe(80, 80)).toBe(false);
      expect(canCommitSwipe(-80, -80)).toBe(false);
      expect(canCommitSwipe(80, 120)).toBe(false);
      expect(canCommitSwipe(-70, 95)).toBe(false);
    });

    it('supports custom thresholds and guards non-finite values', () => {
      expect(canCommitSwipe(45, 10, 40)).toBe(true);
      expect(canCommitSwipe(40, 10, 40)).toBe(false);
      expect(canCommitSwipe(Number.NaN, 0)).toBe(false);
      expect(canCommitSwipe(100, Number.NaN)).toBe(false);
    });
  });

  describe('swipeTiltDeg', () => {
    it('returns 0 at rest and interpolates smoothly up to ±4.5deg', () => {
      expect(swipeTiltDeg(0)).toBe(0);
      expect(swipeTiltDeg(60)).toBeCloseTo(2.25, 6);
      expect(swipeTiltDeg(-60)).toBeCloseTo(-2.25, 6);
      expect(swipeTiltDeg(120)).toBeCloseTo(4.5, 6);
      expect(swipeTiltDeg(-120)).toBeCloseTo(-4.5, 6);
    });

    it('clamps tilt beyond the full tilt distance including exit travel', () => {
      expect(swipeTiltDeg(SWIPE_EXIT_DISTANCE)).toBe(4.5);
      expect(swipeTiltDeg(-SWIPE_EXIT_DISTANCE)).toBe(-4.5);
      expect(swipeTiltDeg(500, 3)).toBe(3);
      expect(swipeTiltDeg(-500, 3)).toBe(-3);
      expect(swipeTiltDeg(Number.NaN)).toBe(0);
    });
  });

  describe('swipeCueProgress', () => {
    it('stays hidden at rest with baseline scale 0.7', () => {
      expect(swipeCueProgress(0)).toEqual({
        leftOpacity: 0,
        rightOpacity: 0,
        leftScale: 0.7,
        rightScale: 0.7,
      });
    });

    it('ramps left cue opacity (0..1) and scale (0.7..1) continuously on left drag', () => {
      const quarter = swipeCueProgress(-16);
      const half = swipeCueProgress(-32);
      const full = swipeCueProgress(-64);
      const past = swipeCueProgress(-110);

      expect(quarter.leftOpacity).toBeCloseTo(0.25, 6);
      expect(quarter.leftScale).toBeCloseTo(0.775, 6);
      expect(half.leftOpacity).toBeCloseTo(0.5, 6);
      expect(half.leftScale).toBeCloseTo(0.85, 6);
      expect(full.leftOpacity).toBe(1);
      expect(full.leftScale).toBe(1);
      expect(past.leftOpacity).toBe(1);
      expect(past.leftScale).toBe(1);

      expect(quarter.leftOpacity).toBeLessThan(half.leftOpacity);
      expect(half.leftOpacity).toBeLessThan(full.leftOpacity);
      expect(half.rightOpacity).toBe(0);
      expect(half.rightScale).toBe(0.7);
    });

    it('ramps right cue opacity (0..1) and scale (0.7..1) continuously on right drag', () => {
      const half = swipeCueProgress(32);
      const full = swipeCueProgress(64);
      const past = swipeCueProgress(150);

      expect(half.rightOpacity).toBeCloseTo(0.5, 6);
      expect(half.rightScale).toBeCloseTo(0.85, 6);
      expect(full.rightOpacity).toBe(1);
      expect(full.rightScale).toBe(1);
      expect(past.rightOpacity).toBe(1);
      expect(past.rightScale).toBe(1);

      expect(half.leftOpacity).toBe(0);
      expect(half.leftScale).toBe(0.7);
    });

    it('supports custom thresholds and guards non-finite offsets', () => {
      const custom = swipeCueProgress(25, 50);
      expect(custom.rightOpacity).toBeCloseTo(0.5, 6);
      expect(custom.rightScale).toBeCloseTo(0.85, 6);
      expect(swipeCueProgress(Number.NaN)).toEqual({
        leftOpacity: 0,
        rightOpacity: 0,
        leftScale: 0.7,
        rightScale: 0.7,
      });
    });
  });
});
