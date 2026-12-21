import type { Item, ProgressState, Section } from '../types';
import type { ProgressApi } from '../hooks/useProgress';
import { countValue, isDone, maxFor, tally } from '../lib/selectors';
import { ProgressBar } from './ProgressBar';
import { ItemRow } from './ItemRow';
import { CounterRow } from './CounterRow';

interface Props {
  section: Section;
  /** Items after filters; the tally always uses the full section. */
  visible: Item[];
  heading?: string;
  collapsed: boolean;
  /** False when the section is the only one in view, so there is nothing to fold away. */
  collapsible?: boolean;
  onToggleCollapsed: () => void;
  state: ProgressState;
  showSpoilers: boolean;
  actions: Pick<ProgressApi, 'toggleCheck' | 'setCount' | 'setChoice'>;
}

export const SectionBlock = ({ section, visible, heading, collapsed: collapsedProp, collapsible = true, onToggleCollapsed, state, showSpoilers, actions }: Props) => {
  const t = tally(section.items, state);
  const collapsed = collapsible && collapsedProp;
  const bodyId = `sec-${section.id}`;

  return (
    <section className={`section${collapsed ? ' is-collapsed' : ''}`}>
      {collapsible ? (
        <button type="button" className="section-head" aria-expanded={!collapsed} aria-controls={bodyId} onClick={onToggleCollapsed}>
        <span className="section-title">
          {heading && <small>{heading}</small>}
          {section.title}
        </span>
        <span className="section-count">
          {t.done}/{t.total}
        </span>
        {collapsible && (
          <svg className="chev" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        )}
        <ProgressBar pct={t.pct} size="sm" label={`${section.title} progress`} />
        </button>
      ) : (
        <div className="section-head is-static">
        <span className="section-title">
          {heading && <small>{heading}</small>}
          {section.title}
        </span>
        <span className="section-count">
          {t.done}/{t.total}
        </span>
        {collapsible && (
          <svg className="chev" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        )}
        <ProgressBar pct={t.pct} size="sm" label={`${section.title} progress`} />
        </div>
      )}

      {!collapsed && (
        <div id={bodyId} className="section-body">
          {section.blurb && !heading && <p className="blurb">{section.blurb}</p>}
          {visible.length === 0 ? (
            <p className="empty">Nothing matches the current filter.</p>
          ) : (
            <ul className="rows">
              {visible.map((item) =>
                item.kind === 'check' ? (
                  <ItemRow
                    key={item.id}
                    item={item}
                    done={isDone(item, state)}
                    choice={state.choices[item.id]}
                    showSpoilers={showSpoilers}
                    onToggle={actions.toggleCheck}
                    onChoice={actions.setChoice}
                  />
                ) : (
                  <CounterRow key={item.id} item={item} value={countValue(item, state)} max={maxFor(item)} onChange={actions.setCount} />
                ),
              )}
            </ul>
          )}
        </div>
      )}
    </section>
  );
};
