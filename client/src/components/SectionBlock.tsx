import type { Item, ProgressState, Section } from '../types';
import type { ProgressApi } from '../hooks/useProgress';
import { countValue, isDone, isMainBlocked, maxFor, tally } from '../lib/selectors';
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
  /** Rows only, without the header card. */
  bare?: boolean;
  /** Hides every check box (chapters opened early). */
  readOnly?: boolean;
  /** Main missions are all done, so unticked optional missions show as missed. */
  missedPhase?: boolean;
  onToggleCollapsed: () => void;
  /** Group headers become fold buttons when this is set (list tabs with no category picked). */
  onToggleGroup?: (group: string) => void;
  isGroupCollapsed?: (group: string) => boolean;
  state: ProgressState;
  showSpoilers: boolean;
  actions: Pick<ProgressApi, 'toggleCheck' | 'setChecks' | 'setCount' | 'setChoice'>;
}

export const SectionBlock = ({ section, visible, heading, collapsed: collapsedProp, collapsible = true, bare = false, readOnly = false, missedPhase = false, onToggleCollapsed, onToggleGroup, isGroupCollapsed, state, showSpoilers, actions }: Props) => {
  const t = tally(section.items, state);
  const collapsed = collapsible && collapsedProp;
  const bodyId = `sec-${section.id}`;

  const headContent = (
    <>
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
    </>
  );

  return (
    <section className={`section${collapsed ? ' is-collapsed' : ''}${bare ? ' is-bare' : ''}`}>
      {bare ? null : collapsible ? (
        <button type="button" className="section-head" aria-expanded={!collapsed} aria-controls={bodyId} onClick={onToggleCollapsed}>
          {headContent}
        </button>
      ) : (
        <div className="section-head is-static">{headContent}</div>
      )}

      {!collapsed && (
        <div id={bodyId} className="section-body">
          {section.blurb && !heading && <p className="blurb">{section.blurb}</p>}
          {visible.length === 0 ? (
            <p className="empty">Nothing matches the current filter.</p>
          ) : (
            <ul className="rows">
              {visible.map((item, index) => {
                const group = item.kind === 'check' ? item.group : undefined;
                const first = group && group !== (visible[index - 1] as { group?: string } | undefined)?.group;
                const folded = Boolean(group && onToggleGroup && isGroupCollapsed?.(group));
                let label = null;
                if (first && group) {
                  if (onToggleGroup) {
                    const members = visible.filter((v) => v.kind === 'check' && v.group === group);
                    const done = members.filter((m) => isDone(m, state)).length;
                    label = (
                      <li className="group-label" key={`g-${group}`}>
                        <div className="group-row">
                          {!readOnly && (
                          <button
                            type="button"
                            className={`gcheck${done === members.length ? ' is-all' : done > 0 ? ' is-some' : ''}`}
                            aria-label={done === members.length ? `Uncheck all ${group}` : `Check all ${group}`}
                            aria-pressed={done === members.length}
                            onClick={() =>
                              actions.setChecks(
                                members.filter((m) => m.kind === 'check' && !m.autoFrom).map((m) => m.id),
                                done !== members.length,
                              )
                            }
                          >
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                              <path d={done === members.length ? 'M6 12.5l4 4 8-9' : 'M7 12h10'} />
                            </svg>
                          </button>
                          )}
                          <button type="button" className="gfold" aria-expanded={!folded} onClick={() => onToggleGroup(group)}>
                            <span>{group}</span>
                            <span className="gcount">
                              {done}/{members.length}
                            </span>
                            <svg className="chev" viewBox="0 0 24 24" aria-hidden="true">
                              <path d="M6 9l6 6 6-6" />
                            </svg>
                          </button>
                        </div>
                      </li>
                    );
                  } else {
                    const members = visible.filter((v) => v.kind === 'check' && v.group === group);
                    const done = members.filter((m) => isDone(m, state)).length;
                    label = (
                      <li className="group-label is-plain" key={`g-${group}`}>
                        <span>{group}</span>
                        <span className="gcount">
                          {done}/{members.length}
                        </span>
                      </li>
                    );
                  }
                }
                if (folded) return [label];
                return [
                  label,
                  item.kind === 'check' ? (
                    <ItemRow
                      key={item.id}
                      item={item}
                      done={isDone(item, state)}
                      choice={state.choices[item.id]}
                      showSpoilers={showSpoilers}
                      hideCheck={readOnly || isMainBlocked(item, state)}
                      missed={missedPhase && item.type === 'optional' && !isDone(item, state)}
                      onToggle={actions.toggleCheck}
                      onChoice={actions.setChoice}
                    />
                  ) : (
                    <CounterRow key={item.id} item={item} value={countValue(item, state)} max={maxFor(item)} onChange={actions.setCount} />
                  ),
                ];
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
};
