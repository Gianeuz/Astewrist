export const SWIPE_THRESHOLD = 64;
export const SWIPE_EXIT_DISTANCE = 260;

const DEFAULT_MAX_TILT_DEG = 4.5;
const TILT_FULL_DISTANCE = 120;
const CUE_MIN_SCALE = 0.7;
const CUE_SCALE_RANGE = 1 - CUE_MIN_SCALE;

export interface SwipeCueProgress {
  leftOpacity: number;
  rightOpacity: number;
  leftScale: number;
  rightScale: number;
}

/**
 * 1:1 horizontal tracking up to `threshold`, then smooth resistance
 * beyond `threshold` so over-dragging feels tactile and bounded.
 */
export function applySwipeResistance(
  dx: number,
  threshold: number = SWIPE_THRESHOLD,
): number {
  'worklet';
  if (!Number.isFinite(dx) || dx === 0) return 0;
  const limit = threshold > 0 ? threshold : 0;
  const distance = Math.abs(dx);
  if (distance <= limit) return dx;
  const excess = distance - limit;
  // Match the slope on both sides of the threshold and approach a finite bound.
  return Math.sign(dx) * (limit + excess / (1 + excess / SWIPE_THRESHOLD));
}

/**
 * Accept a short deliberate flick in the direction of travel. Ignore tiny
 * movements, reversals and diagonal releases dominated by scrolling.
 */
export function canCommitSwipe(
  dx: number,
  dy: number,
  threshold: number = SWIPE_THRESHOLD,
  velocityX = 0,
): boolean {
  'worklet';
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return false;
  const limit = threshold > 0 ? threshold : 0;
  const absX = Math.abs(dx);
  if (absX <= Math.abs(dy)) return false;
  const speed = Number.isFinite(velocityX) ? Math.sign(dx) * velocityX : 0;
  return speed > -650 && (absX > limit || (absX >= 20 && speed >= 650));
}

/**
 * Subtle clamped card rotation proportional to horizontal offset (`±maxDeg`).
 */
export function swipeTiltDeg(
  offsetX: number,
  maxDeg: number = DEFAULT_MAX_TILT_DEG,
): number {
  'worklet';
  if (!Number.isFinite(offsetX) || offsetX === 0 || maxDeg <= 0) return 0;
  const ratio = Math.max(-1, Math.min(1, offsetX / TILT_FULL_DISTANCE));
  return ratio * maxDeg;
}

/**
 * Continuous cue opacity (`0..1`) and scale (`0.7..1`) ramp as horizontal drag
 * approaches `threshold`, eliminating binary pop-in.
 */
export function swipeCueProgress(
  offsetX: number,
  threshold: number = SWIPE_THRESHOLD,
): SwipeCueProgress {
  'worklet';
  const limit = threshold > 0 ? threshold : SWIPE_THRESHOLD;
  const normalized = Number.isFinite(offsetX) ? offsetX / limit : 0;
  const leftT = Math.min(1, Math.max(0, -normalized));
  const rightT = Math.min(1, Math.max(0, normalized));
  return {
    leftOpacity: leftT,
    rightOpacity: rightT,
    leftScale: CUE_MIN_SCALE + leftT * CUE_SCALE_RANGE,
    rightScale: CUE_MIN_SCALE + rightT * CUE_SCALE_RANGE,
  };
}
