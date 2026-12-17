import { useEffect } from 'react';

export function LaunchIntro({ ready }: { ready: boolean }) {
  useEffect(() => {
    if (!__DEV__ && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
    const launch = document.getElementById('launch');
    if (!ready || !launch) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Count loading time toward the intro, including on cached launches.
    const start = launch.querySelector('.mark')?.getAnimations?.()[0]?.startTime;
    const elapsed = start == null ? 900 : performance.now() - Number(start);
    const delay = reduced ? 0 : Math.max(0, 900 - elapsed);
    const timer = window.setTimeout(() => launch.classList.add('ready'), delay);
    const cleanup = window.setTimeout(() => launch.remove(), delay + 250);
    return () => {
      clearTimeout(timer);
      clearTimeout(cleanup);
    };
  }, [ready]);
  return null;
}
