import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { Filter } from '../hooks/useUiState';

export interface FilterOption {
  id: Filter;
  label: string;
}

interface Changes {
  filter?: Filter;
  hideDone?: boolean;
  showSpoilers?: boolean;
}

interface Props {
  open: boolean;
  onClose: () => void;
  /** null hides the "Show" group (screens without item types). */
  options: FilterOption[] | null;
  filter: Filter;
  hideDone: boolean;
  /** null hides the spoilers switch (only the story screen has spoilers). */
  showSpoilers: boolean | null;
  onChange: (changes: Changes) => void;
}

const CLOSE_MS = 260;
const DISMISS_PX = 90;
const isDesktop = () => window.matchMedia('(min-width: 720px)').matches;

/** Bottom sheet on phones (drag the handle down to dismiss), centered dialog on larger screens. */
export const FilterSheet = ({ open, onClose, options, filter, hideDone, showSpoilers, onChange }: Props) => {
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ startY: number; dy: number; id: number } | null>(null);

  // Keep mounted through the exit transition.
  useEffect(() => {
    if (open) {
      setMounted(true);
      let inner = 0;
      const outer = requestAnimationFrame(() => {
        inner = requestAnimationFrame(() => setShown(true));
      });
      return () => {
        cancelAnimationFrame(outer);
        cancelAnimationFrame(inner);
      };
    }
    setShown(false);
    const t = setTimeout(() => setMounted(false), CLOSE_MS);
    return () => clearTimeout(t);
  }, [open]);

  // Focus, Escape, and background scroll lock while open.
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.({ preventScroll: true });
    };
  }, [open, onClose]);

  const onDragStart = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    if (isDesktop() || (e.target as HTMLElement).closest('button')) return;
    dragRef.current = { startY: e.clientY, dy: 0, id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
    panelRef.current?.classList.add('is-dragging');
  }, []);

  const onDragMove = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId || !panelRef.current) return;
    drag.dy = Math.max(0, e.clientY - drag.startY);
    panelRef.current.style.transform = `translate3d(0, ${drag.dy}px, 0)`;
  }, []);

  const onDragEnd = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      const panel = panelRef.current;
      if (!drag || drag.id !== e.pointerId || !panel) return;
      dragRef.current = null;
      panel.classList.remove('is-dragging');
      if (drag.dy > DISMISS_PX) {
        panel.style.transform = 'translate3d(0, 100%, 0)';
        onClose();
      } else {
        panel.style.transform = '';
      }
    },
    [onClose],
  );

  if (!mounted) return null;

  const dirty = filter !== 'all' || hideDone || Boolean(showSpoilers);
  const reset = () => onChange({ filter: 'all', hideDone: false, ...(showSpoilers === null ? {} : { showSpoilers: false }) });

  return (
    <div className={`sheet-root${shown ? ' is-open' : ''}`}>
      <div className="sheet-scrim" onClick={onClose} />
      <div ref={panelRef} className="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" tabIndex={-1}>
        <div className="sheet-grab" onPointerDown={onDragStart} onPointerMove={onDragMove} onPointerUp={onDragEnd} onPointerCancel={onDragEnd}>
          <span className="sheet-handle" aria-hidden="true" />
          <div className="sheet-head">
            <h2 id="sheet-title">Filter</h2>
            <button type="button" className="sheet-reset" onClick={reset} disabled={!dirty}>
              Reset
            </button>
          </div>
        </div>

        <div className="sheet-body">
          {options && (
            <div role="radiogroup" aria-label="Show" className="sheet-group">
              <p className="sheet-label">Show</p>
              {options.map((o) => (
                <button key={o.id} type="button" role="radio" aria-checked={filter === o.id} className="sheet-opt" onClick={() => onChange({ filter: o.id })}>
                  <span>{o.label}</span>
                  <i aria-hidden="true" />
                </button>
              ))}
            </div>
          )}

          <div className="sheet-group">
            <p className="sheet-label">Options</p>
            <button type="button" role="switch" aria-checked={hideDone} className="sheet-opt" onClick={() => onChange({ hideDone: !hideDone })}>
              <span>Hide completed</span>
              <i aria-hidden="true" className="switch" />
            </button>
            {showSpoilers !== null && (
              <button type="button" role="switch" aria-checked={showSpoilers} className="sheet-opt" onClick={() => onChange({ showSpoilers: !showSpoilers })}>
                <span>Show spoilers</span>
                <i aria-hidden="true" className="switch" />
              </button>
            )}
          </div>
        </div>

        <button type="button" className="sheet-done" onClick={onClose}>
          Done
        </button>
      </div>
    </div>
  );
};
