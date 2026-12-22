import { useEffect, useState } from 'react';
import { Easing, useReducedMotion } from 'react-native-reanimated';
import {
  MOTION_DURATION,
  MOTION_SPRING,
  nextOverlayPhase,
  resolveDuration,
  type OverlayPhase,
  type OverlayTransition,
} from './motionTokens';

export {
  MOTION_DURATION,
  MOTION_SPRING,
  nextOverlayPhase,
  resolveDuration,
  type OverlayPhase,
  type OverlayTransition,
};

// Crisp, tactile deceleration curves matching --ease-out in public/index.html.
export const MOTION_EASING = {
  out: Easing.bezier(0.22, 1, 0.36, 1),
  inOut: Easing.bezier(0.4, 0, 0.2, 1),
} as const;

export function useMotionDuration(ms: number): number {
  const reduced = Boolean(useReducedMotion());
  return resolveDuration(ms, reduced);
}

/**
 * Keeps overlays completely unmounted while idle (`open === false`), mounts
 * immediately when `open` turns `true`, and holds the `'closing'` phase for
 * `exitMs` (`0ms` under reduced motion) so exit transitions can complete
 * before unmounting. Re-opening mid-exit cancels the pending unmount.
 */
export function useDelayedUnmount(
  open: boolean,
  exitMs: number,
): { mounted: boolean; phase: OverlayPhase } {
  const reduced = Boolean(useReducedMotion());
  const [phase, setPhase] = useState<OverlayPhase>(() => (open ? 'open' : 'closed'));
  const transition = nextOverlayPhase(open, phase, exitMs, reduced);

  if (transition.phase !== phase) {
    setPhase(transition.phase);
  }

  useEffect(() => {
    if (transition.phase !== 'closing' || transition.unmountDelayMs === null) {
      return;
    }
    const timer = setTimeout(() => {
      setPhase('closed');
    }, transition.unmountDelayMs);
    return () => {
      clearTimeout(timer);
    };
  }, [transition.phase, transition.unmountDelayMs]);

  return {
    mounted: transition.phase !== 'closed',
    phase: transition.phase,
  };
}
