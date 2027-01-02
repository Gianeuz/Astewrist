import { useEffect, useLayoutEffect } from 'react';
import { useAppTheme } from '../ui/hooks';
import {
  INTRO_MS, REVEAL_MS, SLIDE_MS, logoTransform, waitForHeader, type LaunchProps, type LogoView,
} from './launchMotion';

export function LaunchIntro({ ready, target, onFinish }: LaunchProps) {
  const theme = useAppTheme();

  useEffect(() => {
    if (!__DEV__ && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
  }, []);

  // Keep the inline SVG launch mark and backdrop synced with the active theme
  // without raster asset swaps or flicker.
  useLayoutEffect(() => {
    const launch = document.getElementById('launch');
    if (!launch) return;
    const dark = theme.mode === 'dark';
    const tile = dark ? '#102653' : '#DFE8F7';
    const band = dark ? '#4195FF' : '#356DC2';
    launch.dataset.theme = theme.mode;
    launch.style.setProperty('--launch-tile', tile);
    launch.style.setProperty('--launch-band', band);
    launch.querySelector<SVGElement>('.watch-tile')?.setAttribute('fill', tile);
    launch.querySelector<SVGElement>('.watch-band')?.setAttribute('fill', band);
    launch.querySelector<SVGElement>('.watch-case')?.setAttribute('stroke', band);
  }, [theme.mode]);

  useLayoutEffect(() => {
    if (!ready) return;
    const launch = document.getElementById('launch');
    if (!launch) return onFinish();

    let disposed = false;
    let cancelWait: (() => void) | undefined;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let completed = false;
    const finish = () => {
      if (disposed) return;
      completed = true;
      onFinish();
    };
    const reveal = (node: LogoView | null) => {
      if (disposed) return;
      const mark = launch.querySelector<HTMLElement>('.mark');
      const title = launch.querySelector('span');
      const backdrop = launch.querySelector<HTMLElement>('.backdrop');
      const dest = node instanceof HTMLElement ? node.getBoundingClientRect() : null;
      const fade = [{ opacity: 1 }, { opacity: 0 }];
      if (!dest?.width || !mark || !title || !backdrop || reduced.matches) {
        void launch.animate(fade, { duration: reduced.matches ? 150 : SLIDE_MS, fill: 'forwards' }).finished.then(finish, finish);
        return;
      }

      const { x, y, scale } = logoTransform(mark.getBoundingClientRect(), dest);
      const easing = 'cubic-bezier(0.4, 0, 0.2, 1)';
      title.animate(fade, { duration: 150, fill: 'forwards' });
      backdrop.animate(fade, {
        delay: SLIDE_MS - REVEAL_MS, duration: REVEAL_MS, easing, fill: 'forwards',
      });
      const slide = mark.animate(
        [
          { transform: 'translate(0px, 0px) scale(1)' },
          { transform: `translate(${x}px, ${y}px) scale(${scale})` },
        ],
        { duration: SLIDE_MS, easing, fill: 'forwards' },
      );
      void slide.finished.then(finish, finish);
    };

    if (!launch.animate || document.hidden) {
      launch.remove();
      return onFinish();
    }
    const entrance = launch.getAnimations({ subtree: true });
    let started = false;
    const start = () => {
      if (disposed || started) return;
      started = true;
      if (reduced.matches) reveal(null);
      else cancelWait = waitForHeader(target, reveal);
    };
    const timeout = window.setTimeout(start, INTRO_MS);
    void Promise.allSettled(entrance.map((a) => a.finished)).then(start);
    window.addEventListener('resize', finish);
    reduced.addEventListener('change', finish);
    return () => {
      // Swap the overlay for the real header in the same React commit.
      if (completed) launch.remove();
      disposed = true;
      clearTimeout(timeout);
      cancelWait?.();
      window.removeEventListener('resize', finish);
      reduced.removeEventListener('change', finish);
    };
  }, [ready, target, onFinish]);
  return null;
}
