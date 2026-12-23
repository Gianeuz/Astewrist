export const TOUR_STEPS = [
  { tab: 'session', label: 'tabs.sessionShort' },
  { tab: 'study', label: 'review.title' },
  { tab: 'log', label: 'tabs.logShort' },
  { tab: 'settings', label: 'tabs.settings' },
  { tab: 'home', label: 'tabs.home' },
] as const;

export type TourState = { index: number; waiting: boolean };
export const FIRST_STEP: TourState = { index: 0, waiting: false };

// Only a requested, focused screen may advance the tour. Index -1 is the trip
// back to Home from the Settings replay action.
export function arrive(state: TourState, tab: string): TourState | 'complete' {
  const expected = state.index === -1 ? 'home' : TOUR_STEPS[state.index].tab;
  if (!state.waiting || tab !== expected) return state;
  if (state.index === TOUR_STEPS.length - 1) return 'complete';
  return { index: state.index + 1, waiting: false };
}

export type Box = { x: number; y: number; width: number; height: number };

export function relativeTarget(frame: Box, button: Box): Box | null {
  const x = button.x - frame.x;
  const y = button.y - frame.y;
  const { width, height } = button;
  if (!(
    width > 0 &&
    height > 0 &&
    x >= -1 &&
    y >= 0 &&
    x + width <= frame.width + 1 &&
    y + height <= frame.height + 1
  ))
    return null;
  return { x, y, width, height };
}
