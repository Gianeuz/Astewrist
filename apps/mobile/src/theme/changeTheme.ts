import { MOTION_DURATION } from './motionTokens';

// Use one snapshot for the whole web app so text, glass and cards fade together.
let active: ViewTransition | undefined;
let fallback: Animation | undefined;

// Analytical evaluation of CSS `cubic-bezier(0.4, 0, 0.2, 1)` used by the
// 320ms ViewTransition crossfade in `controls.css`. Avoids per-frame
// `getComputedStyle` forced style flushes (~38 reads at 120Hz).
function easeStandard(progress: number): number {
  if (progress <= 0) return 0;
  if (progress >= 1) return 1;
  // x(u) = 1.6u^3 - 1.8u^2 + 1.2u, strictly monotonic on [0, 1] with x'(u) >= 0.525
  let u = progress;
  for (let i = 0; i < 6; i++) {
    const x = ((1.6 * u - 1.8) * u + 1.2) * u - progress;
    if (Math.abs(x) < 1e-6) break;
    const dx = (4.8 * u - 3.6) * u + 1.2;
    u = Math.max(0, Math.min(1, u - x / dx));
  }
  // y(u) = -2u^3 + 3u^2 for control points (0.4, 0, 0.2, 1)
  return (-2 * u + 3) * u * u;
}

function parseCssDurationMs(raw?: string): number {
  if (!raw) return 0;
  const first = raw.split(',')[0]?.trim() ?? '';
  if (first.endsWith('ms')) {
    const value = Number.parseFloat(first);
    return Number.isFinite(value) && value > 0 ? value : 0;
  }
  if (first.endsWith('s')) {
    const value = Number.parseFloat(first);
    return Number.isFinite(value) && value > 0 ? value * 1000 : 0;
  }
  return 0;
}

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
  let readyAt: number | null = null;
  let startTime: number | null = null;
  let durationMs: number = MOTION_DURATION.theme;

  const applyOpacity = (opacity: number) => {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(opacity) ? opacity : 0));
    const color =
      '#' +
      channels
        .map(({ start, end }) =>
          Math.round(end + (start - end) * clamped)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('');
    if (bar.content !== color) bar.content = color;
  };

  const step = (now?: number) => {
    if (stopped || active !== transition) return;
    if (typeof now === 'number' && Number.isFinite(now)) {
      if (startTime === null) {
        startTime = readyAt !== null && Math.abs(now - readyAt) < 1000 ? readyAt : now;
      }
      const elapsed = Math.max(0, now - startTime);
      const progress = Math.min(1, elapsed / durationMs);
      applyOpacity(1 - easeStandard(progress));
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      }
      return;
    }
    // Compatibility path when tests invoke the queued rAF callback directly without a timestamp.
    const snapshot =
      typeof getComputedStyle === 'function'
        ? getComputedStyle(document.documentElement, '::view-transition-old(root)')
        : null;
    if (!snapshot || snapshot.animationName === 'none') return;
    applyOpacity(Number(snapshot.opacity));
    frame = requestAnimationFrame(step);
  };

  const start = () => {
    if (stopped || active !== transition) return;
    // Read once on transition start to respect `animation-name: none` and CSS duration.
    const snapshot =
      typeof getComputedStyle === 'function'
        ? getComputedStyle(document.documentElement, '::view-transition-old(root)')
        : null;
    if (snapshot?.animationName === 'none') return;
    durationMs = parseCssDurationMs(snapshot?.animationDuration) || MOTION_DURATION.theme;
    readyAt =
      typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : null;
    applyOpacity(1);
    frame = requestAnimationFrame(step);
  };

  const stop = () => {
    stopped = true;
    cancelAnimationFrame(frame);
  };
  const finish = () => {
    if (!stopped && (!active || active === transition)) bar.content = target;
    stop();
  };
  void transition.ready.then(start, finish);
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
