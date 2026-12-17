import { useEffect } from 'react';

export function LaunchIntro({ ready }: { ready: boolean }) {
  useEffect(() => {
    if (!__DEV__ && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
    const launch = document.getElementById('launch');
    if (!ready || !launch) return;
    // Let the logo finish once. Cached and slow launches share the same timeline.
    const animations = launch.getAnimations?.({ subtree: true }) ?? [];
    let disposed = false;
    const remove = () => launch.remove();
    const reveal = () => {
      if (disposed || launch.classList.contains('ready')) return;
      launch.classList.add('ready');
      launch.addEventListener('animationend', remove, { once: true });
      // A browser or accessibility extension may disable CSS animations entirely.
      if (!launch.getAnimations?.().length) remove();
    };
    const fallback = window.setTimeout(reveal, 740);
    void Promise.allSettled(animations.map((animation) => animation.finished)).then(reveal);
    return () => {
      disposed = true;
      clearTimeout(fallback);
      launch.removeEventListener('animationend', remove);
    };
  }, [ready]);
  return null;
}
