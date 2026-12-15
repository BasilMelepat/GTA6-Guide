import { useEffect, useRef, type RefObject } from 'react';

const MIN_DISTANCE = 64;
const MAX_DURATION_MS = 800;
const HORIZONTAL_RATIO = 1.6; // |dx| must beat |dy| by this factor, so vertical scrolling never triggers
const EDGE_PX = 24; // leave the OS back-gesture zone alone
const IGNORE = 'input, textarea, select, [role="slider"], .tabs, .seg, .sheet-root, [data-no-swipe]';

interface Options {
  enabled: boolean;
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
}

/** Horizontal touch swipe on `ref`. Starts inside horizontally scrollable or interactive areas are ignored. */
export const useSwipe = (ref: RefObject<HTMLElement | null>, { enabled, onSwipeLeft, onSwipeRight }: Options) => {
  const handlers = useRef({ onSwipeLeft, onSwipeRight });
  useEffect(() => {
    handlers.current = { onSwipeLeft, onSwipeRight };
  });

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    let start: { x: number; y: number; at: number } | null = null;

    const onStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      const blocked = e.touches.length !== 1 || !touch || (e.target as Element).closest(IGNORE) || touch.clientX < EDGE_PX || touch.clientX > window.innerWidth - EDGE_PX;
      start = blocked ? null : { x: touch.clientX, y: touch.clientY, at: Date.now() };
    };
    const onEnd = (e: TouchEvent) => {
      const touch = e.changedTouches[0];
      const from = start;
      start = null;
      if (!from || !touch) return;
      const dx = touch.clientX - from.x;
      const dy = touch.clientY - from.y;
      if (Math.abs(dx) < MIN_DISTANCE || Math.abs(dx) < Math.abs(dy) * HORIZONTAL_RATIO || Date.now() - from.at > MAX_DURATION_MS) return;
      (dx < 0 ? handlers.current.onSwipeLeft : handlers.current.onSwipeRight)();
    };
    const onCancel = () => {
      start = null;
    };

    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchend', onEnd, { passive: true });
    el.addEventListener('touchcancel', onCancel, { passive: true });
    return () => {
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchend', onEnd);
      el.removeEventListener('touchcancel', onCancel);
    };
  }, [ref, enabled]);
};
