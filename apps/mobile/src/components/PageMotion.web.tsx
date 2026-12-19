import React, { useLayoutEffect, useRef } from 'react';
import { useIsFocused } from 'expo-router';

type Screen = { route: { name: string }; children: React.ReactNode };

// The web stack switches display instantly. Animate the incoming scene only,
// preserving the original scroll position, input focus and any nested history.
function PageMotion({ children, route }: Screen) {
  const focused = useIsFocused();
  const surface = useRef<HTMLDivElement>(null);
  const visited = useRef(false);
  useLayoutEffect(() => {
    const node = surface.current;
    if (!node || !focused) return;
    // Keep the first header stationary while the launch logo moves into it.
    if (document.getElementById('launch')) {
      visited.current = true;
      return;
    }
    node.dataset.pageMotion = route.name.startsWith('alerts/')
      ? 'alert'
      : visited.current
        ? 'back'
        : 'forward';
    visited.current = true;
    return () => {
      delete node.dataset.pageMotion;
    };
  }, [focused, route.name]);

  return (
    <div ref={surface} className="page-motion">
      {children}
    </div>
  );
}

export function screenLayout({ route, children }: Screen) {
  // Nested navigators handle their own scenes, and index is a redirect.
  if (route.name === 'index' || route.name.startsWith('(')) return children;
  return <PageMotion route={route}>{children}</PageMotion>;
}

export function useStackAnimation() {
  return 'none' as const;
}
