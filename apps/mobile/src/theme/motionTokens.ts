export const MOTION_DURATION = {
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
} as const;

export const MOTION_SPRING = {
  swipe: { duration: 400, dampingRatio: 0.8 },
  tactile: { stiffness: 420, damping: 34, mass: 0.9 },
  segment: { stiffness: 460, damping: 38, mass: 0.85 },
} as const;

export type OverlayPhase = 'closed' | 'open' | 'closing';

export interface OverlayTransition {
  phase: OverlayPhase;
  unmountDelayMs: number | null;
}

export function resolveDuration(ms: number, reduced: boolean): number {
  return reduced ? 0 : Math.max(0, ms);
}

/**
 * Pure state-machine transition powering `useDelayedUnmount`.
 * Guarantees overlays stay unmounted with zero timers while idle (`closed`),
 * mount immediately when opened, play exit animations for `exitMs` on close
 * (skipping straight to `closed` when reduced motion is enabled or `exitMs <= 0`),
 * and cancel any pending unmount if re-opened mid-exit.
 */
export function nextOverlayPhase(
  open: boolean,
  current: OverlayPhase,
  exitMs: number,
  reduced: boolean,
): OverlayTransition {
  if (open) {
    return { phase: 'open', unmountDelayMs: null };
  }

  if (current === 'closed') {
    return { phase: 'closed', unmountDelayMs: null };
  }

  const delay = resolveDuration(exitMs, reduced);
  if (delay <= 0) {
    return { phase: 'closed', unmountDelayMs: null };
  }

  return { phase: 'closing', unmountDelayMs: delay };
}
