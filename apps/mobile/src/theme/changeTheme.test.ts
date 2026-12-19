import { afterEach, expect, it, vi } from 'vitest';
import { changeTheme, syncBrowserThemeColor } from './changeTheme';

afterEach(() => vi.unstubAllGlobals());

it.each([
  ['#0A1224', '#FFFFFF'],
  ['#FFFFFF', '#0A1224'],
])('tracks the visible page from %s to %s, including the capture delay', async (from, to) => {
  const bar = { content: from };
  const snapshot = { opacity: '1', animationName: 'fade-out' };
  const ready = Promise.withResolvers<void>();
  const finished = Promise.withResolvers<void>();
  const frame = vi.fn();
  vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) });
  vi.stubGlobal('document', {
    documentElement: { dataset: {} },
    querySelector: () => bar,
    startViewTransition: (apply: () => void) => {
      queueMicrotask(apply);
      return { ready: ready.promise, finished: finished.promise };
    },
  });
  vi.stubGlobal('getComputedStyle', () => snapshot);
  vi.stubGlobal('requestAnimationFrame', frame);
  vi.stubGlobal('cancelAnimationFrame', vi.fn());

  changeTheme(() => syncBrowserThemeColor(to));
  await Promise.resolve();
  expect(bar.content).toBe(from);
  expect(frame).not.toHaveBeenCalled();

  ready.resolve();
  await ready.promise;
  snapshot.opacity = '0.5';
  frame.mock.calls[0][0]();
  expect(bar.content.toUpperCase()).toBe('#858992');

  finished.resolve();
  await finished.promise;
  expect(bar.content).toBe(to);
});

it('updates the bar immediately when motion is reduced', () => {
  const bar = { content: '#FFFFFF' };
  vi.stubGlobal('document', { querySelector: () => bar });
  vi.stubGlobal('window', { matchMedia: () => ({ matches: true }) });
  changeTheme(() => syncBrowserThemeColor('#0A1224'));
  expect(bar.content).toBe('#0A1224');
});
