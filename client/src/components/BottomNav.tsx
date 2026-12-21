import { useLayoutEffect, useRef, useState } from 'react';
import type { Screen } from '../hooks/useUiState';

const ICONS: Record<Screen, string> = {
  story: 'M4 5h16M4 12h16M4 19h10',
  side: 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z',
  collect: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  complete: 'M12 3a9 9 0 1 0 9 9M12 7v5l3 2',
  save: 'M12 3v12m0 0l-4-4m4 4l4-4M5 19h14',
};

const ITEMS: { id: Screen; label: string; mobileOnly?: boolean }[] = [
  { id: 'story', label: 'Story' },
  { id: 'side', label: 'Side' },
  { id: 'collect', label: 'Progress' },
  { id: 'complete', label: '100%' },
  { id: 'save', label: 'Save', mobileOnly: true },
];

export const BottomNav = ({ screen, onSelect }: { screen: Screen; onSelect: (s: Screen) => void }) => {
  const navRef = useRef<HTMLElement>(null);
  const [bar, setBar] = useState<{ x: number; w: number } | null>(null);

  // Measure the active button so the indicator glides between tabs (also re-measures on resize / breakpoint change).
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const measure = () => {
      const active = nav.querySelector<HTMLElement>('button.is-active');
      if (!active || active.offsetParent === null) return setBar(null);
      const w = Math.min(32, active.offsetWidth);
      setBar({ x: active.offsetLeft + (active.offsetWidth - w) / 2, w });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [screen]);

  return (
    <nav ref={navRef} className="bottom-nav" aria-label="Sections">
      {bar && <span className="nav-indicator" aria-hidden="true" style={{ width: bar.w, transform: `translateX(${bar.x}px)` }} />}
      {ITEMS.map((it) => (
        <button
          key={it.id}
          type="button"
          className={`${screen === it.id ? 'is-active' : ''}${it.mobileOnly ? ' mobile-only' : ''}`}
          aria-current={screen === it.id ? 'page' : undefined}
          onClick={() => onSelect(it.id)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={ICONS[it.id]} />
          </svg>
          <span>{it.label}</span>
        </button>
      ))}
    </nav>
  );
};
