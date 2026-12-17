import type { ReactElement } from 'react';

export type SlideTrackProps = {
  children: ReactElement;
  selected: number;
  count: number;
  tabs?: boolean;
  onSelect: (index: number) => void | boolean;
};

// Native controls handle their own presses.
export function SlideTrack({ children }: SlideTrackProps) {
  return children;
}
