import { memo, useState } from 'react';
import type { CheckItem, Flag, MissionType, Who } from '../types';

const WHO_LABEL: Record<Who, string> = { J: 'Jason', L: 'Lucia', JL: 'J + L' };
const TYPE_LABEL: Record<MissionType, string> = { main: 'Main', optional: 'Optional', task: 'Task', sf: 'S&F', side: 'Side' };
const FLAG_LABEL: Record<Flag, string> = { missable: 'Missable', choice: 'Choice', ponr: 'Point of no return', timed: 'Timed' };

interface Props {
  item: CheckItem;
  done: boolean;
  choice: number | undefined;
  showSpoilers: boolean;
  hideCheck?: boolean;
  /** Unticked optional mission after its chapter's main missions are done. */
  missed?: boolean;
  onToggle: (id: string) => void;
  onChoice: (id: string, index: number | null) => void;
}

export const ItemRow = memo(({ item, done, choice, showSpoilers, hideCheck = false, missed = false, onToggle, onChoice }: Props) => {
  const [revealed, setRevealed] = useState(false);
  const hidden = Boolean(item.spoiler) && !showSpoilers && !revealed;

  return (
    <li className={`row${done ? ' is-done' : ''}${missed ? ' is-missed' : ''}`}>
      {!hideCheck && !item.autoFrom && (
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={hidden ? 'Spoiler mission' : missed ? `${item.name} (missed)` : item.name}
        className="check"
        onClick={() => onToggle(item.id)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={missed ? 'M7 7l10 10M17 7L7 17' : 'M6 12.5l4 4 8-9'} />
        </svg>
      </button>
      )}

      <div className={`row-body${hidden ? ' is-spoiler' : ''}`}>
        <div className="row-head">
          <span className="row-name">{item.name}</span>
          {item.who && <span className={`who who-${item.who}`}>{WHO_LABEL[item.who]}</span>}
          {item.type && item.type !== 'main' && <span className={`tag tag-${item.type}`}>{TYPE_LABEL[item.type]}</span>}
          {item.autoFrom && <span className="tag tag-auto">Auto</span>}
          {item.gamerscore !== undefined && <span className="tag tag-g">{item.gamerscore}G</span>}
          {item.flags?.map((f) => (
            <span key={f} className={`tag flag-${f}`}>
              {FLAG_LABEL[f]}
            </span>
          ))}
        </div>
        {item.note && <p className="note">{item.note}</p>}
        {item.choices && (
          <div className="seg" role="group" aria-label="Your choice">
            {item.choices.map((c, i) => (
              <button
                key={c}
                type="button"
                aria-pressed={choice === i}
                className={choice === i ? 'is-on' : ''}
                onClick={() => onChoice(item.id, choice === i ? null : i)}
                tabIndex={hidden ? -1 : 0}
              >
                {c}
              </button>
            ))}
          </div>
        )}
        {hidden && (
          <button type="button" className="reveal" onClick={() => setRevealed(true)}>
            Spoiler — tap to reveal
          </button>
        )}
      </div>
    </li>
  );
});
ItemRow.displayName = 'ItemRow';
