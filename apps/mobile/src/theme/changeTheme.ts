// Use one snapshot for the whole web app so text, glass and cards fade together.
let active: ViewTransition | undefined;
let fallback: Animation | undefined;

// Chrome's status bar sits outside the view transition. Match the actual
// opacity of the outgoing page, including any delay while Chrome captures it.
export function syncBrowserThemeColor(target: string) {
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.appendChild(meta);
  }
  const bar = meta;
  const transition = active;
  const from = bar.content;
  const hex = /^#[\da-f]{6}$/i;
  if (!transition || from === target || !hex.test(from) || !hex.test(target)) {
    bar.content = target;
    return;
  }

  const channels = [1, 3, 5].map((i) => ({
    start: parseInt(from.slice(i, i + 2), 16),
    end: parseInt(target.slice(i, i + 2), 16),
  }));
  let frame = 0;
  let stopped = false;
  const update = () => {
    if (stopped || active !== transition) return;
    const snapshot = getComputedStyle(document.documentElement, '::view-transition-old(root)');
    if (snapshot.animationName === 'none') return;
    const opacity = Number(snapshot.opacity);
    const color = '#' + channels.map(({ start, end }) =>
      Math.round(end + (start - end) * opacity).toString(16).padStart(2, '0'),
    ).join('');
    if (bar.content !== color) bar.content = color;
    frame = requestAnimationFrame(update);
  };
  const stop = () => {
    stopped = true;
    cancelAnimationFrame(frame);
  };
  const finish = () => {
    if (!stopped && (!active || active === transition)) bar.content = target;
    stop();
  };
  void transition.ready.then(update, finish);
  void transition.finished.then(finish, finish);
  return stop;
}

export function changeTheme(apply: () => void) {
  active?.skipTransition();
  fallback?.cancel();
  if (
    typeof document === 'undefined' ||
    document.hidden ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    apply();
    return;
  }

  if (!document.startViewTransition) {
    apply();
    fallback = document.body.animate?.([{ opacity: 0.74 }, { opacity: 1 }], {
      duration: 260,
      easing: 'ease-out',
    });
    return;
  }

  const root = document.documentElement;
  root.dataset.themeFade = 'capture';
  const transition = document.startViewTransition(() => {
    apply();
    // Fade the old snapshot over the live app so controls remain hit-testable.
    if (active === transition) root.dataset.themeFade = 'live';
  });
  active = transition;
  void transition.finished.finally(() => {
    if (active !== transition) return;
    active = undefined;
    delete root.dataset.themeFade;
  });
}
