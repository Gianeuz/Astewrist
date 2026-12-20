import { createContext, type ComponentRef, type RefObject } from 'react';
import type { View } from 'react-native';

export type LogoView = ComponentRef<typeof View>;
export const LaunchTarget = createContext<RefObject<LogoView | null> | null>(null);
export type LaunchProps = {
  ready: boolean;
  target: RefObject<LogoView | null> | null;
  onFinish: () => void;
};

// Match the end of the asterisk animation in public/index.html.
export const SLIDE_MS = 500;
export const INTRO_MS = 2000 - SLIDE_MS;
export const REVEAL_MS = 250;
export const HEADER_TIMEOUT_MS = 1500;

// Both rectangles are in window coordinates. Scale around the logo's center.
type Box = { x: number; y: number; width: number; height: number };
export function logoTransform(from: Box, to: Box) {
  return {
    x: to.x - from.x + (to.width - from.width) / 2,
    y: to.y - from.y + (to.height - from.height) / 2,
    scale: to.width / from.width,
  };
}

// The index redirect and lazy tab bundle can finish after auth and fonts.
// Keep waiting bounded for deep links that have no header.
export function waitForHeader(target: LaunchProps['target'], done: (node: LogoView | null) => void) {
  const start = Date.now();
  let frame: number;
  const check = () => {
    if (!target || target.current || Date.now() - start >= HEADER_TIMEOUT_MS) {
      done(target?.current ?? null);
    } else {
      frame = requestAnimationFrame(check);
    }
  };
  frame = requestAnimationFrame(check);
  return () => cancelAnimationFrame(frame);
}
