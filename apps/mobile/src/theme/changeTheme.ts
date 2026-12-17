// Use one snapshot for the whole web app so text, glass and cards fade together.
let active: ViewTransition | undefined;
let fallback: Animation | undefined;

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
