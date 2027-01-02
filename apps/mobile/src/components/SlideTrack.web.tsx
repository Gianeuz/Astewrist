import { useEffect, useLayoutEffect, useRef, type PointerEvent } from 'react';
import type { SlideTrackProps } from './SlideTrack';

type Drag = {
  id: number;
  bar: HTMLElement;
  startX: number;
  startY: number;
  left: number;
  top: number;
  bottom: number;
  width: number;
  dragging: boolean;
  reduced: boolean;
};

// Leave taps and keyboard activation to the existing controls.
export function SlideTrack({ children, selected, count, onSelect, tabs = false }: SlideTrackProps) {
  const drag = useRef<Drag | null>(null);
  const settling = useRef<HTMLElement | null>(null);
  const rafId = useRef<number | null>(null);
  const pendingDragX = useRef<string | null>(null);
  const lastWrittenDragX = useRef<string | null>(null);

  // Don't animate back toward the old selection while the router commits.
  useLayoutEffect(() => {
    settling.current?.style.removeProperty('--settle-x');
    settling.current = null;
  }, [selected]);

  function cancelPendingFrame() {
    if (rafId.current !== null) {
      cancelAnimationFrame(rafId.current);
      rafId.current = null;
    }
    pendingDragX.current = null;
  }

  function flushDrag() {
    rafId.current = null;
    const track = drag.current;
    const next = pendingDragX.current;
    pendingDragX.current = null;
    if (!track || !track.dragging || next === null) return;
    if (track.bar.dataset.sliding !== 'true') {
      track.bar.dataset.sliding = 'true';
    }
    if (lastWrittenDragX.current !== next) {
      lastWrittenDragX.current = next;
      track.bar.style.setProperty('--drag-x', next);
    }
  }

  function clear() {
    cancelPendingFrame();
    lastWrittenDragX.current = null;
    const track = drag.current;
    if (!track) return;
    drag.current = null;
    track.bar.style.removeProperty('--drag-x');
    delete track.bar.dataset.sliding;
    if (track.bar.hasPointerCapture(track.id)) track.bar.releasePointerCapture(track.id);
  }

  useEffect(() => {
    window.addEventListener('blur', clear);
    window.addEventListener('resize', clear);
    return () => {
      window.removeEventListener('blur', clear);
      window.removeEventListener('resize', clear);
      clear();
    };
  }, []);

  function start(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary) return clear();
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    cancelPendingFrame();
    const bar = (e.target as Element).closest<HTMLElement>(
      tabs ? '[role="tablist"]' : '[data-segments]',
    );
    // Measure the unscaled slot, since buttons themselves scale on press.
    const slot = tabs
      ? bar?.querySelector('[role="tab"]')?.parentElement
      : bar?.querySelector('[data-segment-indicator]')?.parentElement;
    if (!bar || !slot || !count) return;
    const rect = slot.getBoundingClientRect();
    const { left, top, bottom } = rect;
    const width = tabs ? rect.width : rect.width / count;
    if (!width) return;
    drag.current = {
      id: e.pointerId,
      bar,
      left,
      width,
      top,
      bottom,
      startX: e.clientX,
      startY: e.clientY,
      dragging: false,
      reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    };
  }

  function position(e: PointerEvent<HTMLDivElement>, track: Drag) {
    const last = count - 1;
    const slot = (e.clientX - track.left) / track.width - 0.5;
    const x = Math.max(0, Math.min(last, slot));
    const outside = e.clientY < track.top - 32 || e.clientY > track.bottom + 32;
    return outside ? selected : x;
  }

  function move(e: PointerEvent<HTMLDivElement>) {
    const track = drag.current;
    if (!track || e.pointerId !== track.id) return;
    if (!track.dragging) {
      const dx = Math.abs(e.clientX - track.startX);
      const dy = Math.abs(e.clientY - track.startY);
      if (Math.max(dx, dy) < 8) return;
      if (dy > dx) return clear();
      track.dragging = true;
      track.bar.setPointerCapture(e.pointerId);
    }
    const x = position(e, track);
    pendingDragX.current = (track.reduced ? Math.round(x) : x) * 100 + '%';
    if (rafId.current === null) {
      rafId.current = requestAnimationFrame(flushDrag);
    }
  }

  function finish(e: PointerEvent<HTMLDivElement>) {
    const track = drag.current;
    if (!track || e.pointerId !== track.id) return;
    const index = Math.round(position(e, track));
    clear();
    if (!track.dragging || index === selected) return;
    if (tabs) {
      settling.current = track.bar;
      track.bar.style.setProperty('--settle-x', index * 100 + '%');
    }
    if (onSelect(index) === false) {
      track.bar.style.removeProperty('--settle-x');
      settling.current = null;
    }
  }

  return (
    <div
      style={{ display: 'contents' }}
      onPointerDownCapture={start}
      onPointerMoveCapture={move}
      onPointerUpCapture={finish}
      onPointerCancelCapture={clear}
      onLostPointerCapture={(e) => {
        // Touch transfers implicit capture from the link to the whole bar.
        if (e.target === drag.current?.bar) clear();
      }}
      onDragStart={(e) => e.preventDefault()}
    >
      {children}
    </div>
  );
}
