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
 * 1:1 horizontal tracking up to `threshold`, then smooth square-root damping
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
  return Math.sign(dx) * (limit + Math.sqrt(distance - limit) * 2);
}

/**
 * Commits a swipe only when horizontal travel exceeds `threshold` and dominates
 * vertical travel so vertical scroll gestures always win.
 */
export function canCommitSwipe(
  dx: number,
  dy: number,
  threshold: number = SWIPE_THRESHOLD,
): boolean {
  'worklet';
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return false;
  const limit = threshold > 0 ? threshold : 0;
  const absX = Math.abs(dx);
  return absX > limit && absX > Math.abs(dy);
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
