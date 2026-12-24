import { useEffect, useState } from 'react';

const SHOW_MS = 2600;
const FADE_MS = 600;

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
        <img src="/icons/icon-512.png" alt="" width="184" height="184" decoding="async" draggable={false} />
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
