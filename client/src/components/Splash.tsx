import { useEffect, useState } from 'react';

const SHOW_MS = 2600;
const FADE_MS = 600;

const Palm = ({ x, flip = false, className }: { x: number; flip?: boolean; className: string }) => (
  <g transform={`translate(${x} 400) scale(${flip ? -1 : 1} 1)`}>
    <g className={className}>
    <path d="M0 0C6-50 2-100 14-150" stroke="#0a0418" strokeWidth="9" fill="none" strokeLinecap="round" />
    <g fill="#0a0418">
      <path d="M14-150C-10-176-44-170-70-148C-40-156-18-156 14-150z" />
      <path d="M14-150C20-186 50-198 82-190C58-182 40-170 14-150z" />
      <path d="M14-150C46-168 84-160 104-134C76-146 44-146 14-150z" />
      <path d="M14-150C-6-166-30-196-62-198C-42-184-26-168 14-150z" />
    </g>
    </g>
  </g>
);

/** Branded launch animation. Calls `onDone` once it has faded out. */
export const Splash = ({ onDone }: { onDone?: () => void }) => {
  const [out, setOut] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const hide = setTimeout(() => setOut(true), SHOW_MS);
    const remove = setTimeout(() => {
      setGone(true);
      onDone?.();
    }, SHOW_MS + FADE_MS);
    return () => {
      clearTimeout(hide);
      clearTimeout(remove);
    };
  }, [onDone]);

  if (gone) return null;

  return (
    <div className={`splash${out ? ' out' : ''}`} role="status" aria-label="Loading Leonida Ledger">
      <div className="sp-mark">
        <svg viewBox="0 0 512 512" aria-hidden="true">
          <defs>
            <linearGradient id="sp-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#140a2e" />
              <stop offset="0.55" stopColor="#6b1d6e" />
              <stop offset="1" stopColor="#ff6a6a" />
            </linearGradient>
            <linearGradient id="sp-sun" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffa63d" />
              <stop offset="1" stopColor="#ff4fa3" />
            </linearGradient>
            <mask id="sp-cut">
              <rect width="512" height="512" fill="#fff" />
              <rect y="270" width="512" height="8" fill="#000" />
              <rect y="305" width="512" height="12" fill="#000" />
              <rect y="342" width="512" height="16" fill="#000" />
            </mask>
          </defs>
          <rect width="512" height="512" fill="url(#sp-sky)" />
          <circle className="sp-ring" cx="256" cy="262" r="150" fill="none" stroke="#3ce2e8" strokeWidth="4" />
          <circle className="sp-sun" cx="256" cy="262" r="118" fill="url(#sp-sun)" mask="url(#sp-cut)" />
          <rect className="sp-ground" y="396" width="512" height="116" fill="#12082a" />
          <path className="sp-ground" d="M0 396h512" stroke="#3ce2e8" strokeWidth="5" />
          <Palm x={96} className="sp-palm sp-palm-a" />
          <Palm x={420} flip className="sp-palm sp-palm-b" />
        </svg>
      </div>
      <h1>Leonida Ledger</h1>
      <p>GTA VI Tracker</p>
      <div className="sp-bar">
        <i />
      </div>
      <small className="sp-version">v{__APP_VERSION__.replace('+', ' · build ')}</small>
    </div>
  );
};
