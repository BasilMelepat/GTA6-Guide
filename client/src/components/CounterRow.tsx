import { memo, useEffect, useState, type FormEvent } from 'react';
import type { CountItem } from '../types';
import { fmtInt, fmtMoney } from '../lib/format';
import { ProgressBar } from './ProgressBar';

interface Props {
  item: CountItem;
  value: number;
  max: number;
  onChange: (item: CountItem, value: number) => void;
}

export const CounterRow = memo(({ item, value, max, onChange }: Props) => {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);

  const fmt = item.money ? fmtMoney : fmtInt;
  const step = item.money ? 1000 : 1;
  const done = value >= item.target;
  const readOnly = Boolean(item.derivedFrom);

  const commitDraft = () => {
    const n = Number(draft.replace(/[^0-9]/g, ''));
    if (draft.trim() === '' || !Number.isFinite(n)) setDraft(String(value));
    else if (n !== value) onChange(item, n);
    else setDraft(String(value));
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    commitDraft();
  };

  return (
    <li className={`row counter${done ? ' is-done' : ''}`}>
      <div className="row-body">
        <div className="row-head">
          <span className="row-name">{item.name}</span>
          {item.weight !== undefined && <span className="tag tag-weight">{item.weight}%</span>}
          {readOnly && <span className="tag">Auto</span>}
        </div>
        {item.note && <p className="note">{item.note}</p>}
        <div className="counter-meter">
          <ProgressBar pct={item.target ? (value / item.target) * 100 : 0} size="sm" label={item.name} />
          <span className="counter-read">
            {fmt(value)} / {fmt(item.target)}
            {item.total !== undefined && item.total !== item.target && <em> of {fmt(item.total)}</em>}
          </span>
        </div>
      </div>

      {!readOnly && (
        <form className="stepper" onSubmit={onSubmit}>
          <button type="button" aria-label={`Decrease ${item.name}`} disabled={value <= 0} onClick={() => onChange(item, value - step)}>
            −
          </button>
          <input
            inputMode="numeric"
            aria-label={item.name}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitDraft}
            onFocus={(e) => e.target.select()}
          />
          <button type="button" aria-label={`Increase ${item.name}`} disabled={value >= max} onClick={() => onChange(item, value + step)}>
            +
          </button>
          {!done && (
            <button type="button" className="max" onClick={() => onChange(item, item.target)}>
              Max
            </button>
          )}
        </form>
      )}
    </li>
  );
});
CounterRow.displayName = 'CounterRow';
