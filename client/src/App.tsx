import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { rollGreeting, type Greeting } from './data/greetings';
import type { Chapter, Item, ProgressState, Section, ViewId } from './types';
import { allChapters, chapterItems, storyChapters, tabFilters, trackedItems, views } from './data/gta6';
import { useProgress } from './hooks/useProgress';
import { useUiState, type Filter, type Screen } from './hooks/useUiState';
import { chapterLocks, isDone, tally, hasMissedPhase, isFrozen, longPressAction, relockKeysFor, unlockKeysFor, weightedPercent, type ChapterLock, type LongPressAction } from './lib/selectors';
import { fmtPct } from './lib/format';
import { ProgressBar } from './components/ProgressBar';
import { SectionBlock } from './components/SectionBlock';
import { SidePanel } from './components/SidePanel';
import { BottomNav } from './components/BottomNav';
import { Splash } from './components/Splash';
import { AuthGate } from './components/AuthGate';
import { useAuth } from './hooks/useAuth';
import { FilterSheet } from './components/FilterSheet';
import { authAvailable, hasSeenGate, markGateSeen } from './lib/auth';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'main', label: 'Main' },
  { id: 'optional', label: 'Optional & side' },
  { id: 'missable', label: 'Missables & choices' },
];

const matchesFilter = (item: Item, filter: Filter) => {
  if (filter === 'all') return true;
  if (item.kind !== 'check') return false;
  if (filter === 'main') return item.type === 'main';
  if (filter === 'optional') return item.type !== undefined && item.type !== 'main';
  return (item.flags?.length ?? 0) > 0;
};

const haystacks = new WeakMap<Item, string>();
/** Lower-cased searchable text, built once per item instead of on every keystroke. */
const haystack = (item: Item) => {
  let text = haystacks.get(item);
  if (text === undefined) {
    text = [item.name, item.note, ...(item.kind === 'check' ? (item.choices ?? []) : [])].filter(Boolean).join('\u0000').toLowerCase();
    haystacks.set(item, text);
  }
  return text;
};

const matchesQuery = (item: Item, q: string) => haystack(item).includes(q);

interface SearchGroup {
  key: string;
  chapter: Chapter;
  section: Section;
  items: Item[];
}

/** Global search over Story/Side/Progress; each item listed once at its first occurrence. */
const searchAll = (q: string, locks: Map<string, ChapterLock>): SearchGroup[] => {
  const hidden = new Set(storyChapters.filter((c) => locks.has(c.id)).flatMap((c) => chapterItems(c).map((i) => i.id)));
  const seen = new Set<string>(hidden);
  return allChapters
    .filter((c) => c.id !== 'complete')
    .flatMap((chapter) =>
      chapter.sections.map((section) => ({
        key: `${chapter.id}:${section.id}`,
        chapter,
        section,
        items: section.items.filter((i) => !seen.has(i.id) && matchesQuery(i, q) && seen.add(i.id)),
      })),
    )
    .filter((g) => g.items.length > 0);
};

/** 100% chapters report the weighted in-game estimate; others report item completion. */
/** True for list sections whose rows carry a group label. */
const hasGroups = (s: Section) => s.items.some((i) => i.kind === 'check' && Boolean(i.group));

const chapterPct = (c: Chapter, state: ProgressState) =>
  c.id === 'complete' ? weightedPercent(chapterItems(c), state) : tally(chapterItems(c), state).pct;

interface TabsProps {
  chapters: Chapter[];
  activeId: string;
  state: ProgressState;
  locks: Map<string, ChapterLock>;
  onSelect: (id: string) => void;
  onLongPress: (action: LongPressAction) => void;
}

const LONG_PRESS_MS = 550;

const LockIcon = () => (
  <svg className="lock" viewBox="0 0 24 24" aria-hidden="true">
    <rect x="5" y="11" width="14" height="9" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
);

const ChapterTabs = ({ chapters, activeId, state, locks, onSelect, onLongPress }: TabsProps) => {
  const listRef = useRef<HTMLDivElement>(null);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pressFired = useRef(false);

  const cancelPress = () => clearTimeout(pressTimer.current);
  // Long press: shuts a chapter opened early (and later ones), or locks/unlocks editing on a finished chapter.
  const startPress = (c: Chapter) => {
    pressFired.current = false;
    const action = longPressAction(c, state);
    if (!action) return;
    pressTimer.current = setTimeout(() => {
      pressFired.current = true;
      navigator.vibrate?.(20);
      onLongPress(action);
    }, LONG_PRESS_MS);
  };
  useEffect(() => cancelPress, []);

  // Keep the active tab centered, including after a swipe changes the chapter.
  useEffect(() => {
    const list = listRef.current;
    const tab = list?.querySelector<HTMLElement>('.tab.is-active');
    if (!list || !tab) return;
    list.scrollTo({ left: tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2, behavior: 'smooth' });
  }, [activeId]);

  return (
  <div ref={listRef} className="tabs" role="tablist" aria-label="Chapters">
    {chapters.map((c) => {
      const pct = chapterPct(c, state);
      const locked = locks.has(c.id);
      const frozen = !locked && isFrozen(c, state);
      return (
        <button key={c.id} type="button" role="tab" aria-selected={c.id === activeId} className={`tab${c.id === activeId ? ' is-active' : ''}${pct >= 100 ? ' is-complete' : ''}${locked ? ' is-locked' : ''}${frozen ? ' is-frozen' : ''}`} onClick={() => {
          if (pressFired.current) {
            pressFired.current = false;
            return;
          }
          onSelect(c.id);
        }} onPointerDown={() => startPress(c)} onPointerUp={cancelPress} onPointerLeave={cancelPress} onPointerCancel={cancelPress} onContextMenu={(e) => e.preventDefault()}>
          <span className="tab-short">{c.short}</span>
          <span className="tab-pct">
            {locked ? (
              <>
                <LockIcon />
                <span className="sr">locked</span>
              </>
            ) : (
              <>
                {fmtPct(pct)}
                {frozen && (
                  <>
                    {' '}
                    <LockIcon />
                    <span className="sr">locked for editing</span>
                  </>
                )}
              </>
            )}
          </span>
          <span className="tab-meter" style={{ width: locked ? 0 : `${pct}%` }} />
        </button>
      );
    })}
  </div>
  );
};

export const App = () => {
  const auth = useAuth();
  const progress = useProgress(auth.token || null);
  // First launch offers sign in / sign up once; "Skip for now" dismisses it and the Account card reopens it.
  const [gateOpen, setGateOpen] = useState(() => authAvailable && !hasSeenGate());
  const closeGate = () => {
    markGateSeen();
    setGateOpen(false);
  };
  // Holds entrance animations back until the splash has lifted; later mounts animate immediately.
  const [booting, setBooting] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setBooting(false), 2600);
    return () => clearTimeout(t);
  }, []);
  const { ui, patch, toggleCollapsed, setCollapsedMany, setChapter, activeChapterId } = useUiState();
  const [query, setQuery] = useState('');
  /** Category pill picked per tab (chapter id → pill id). */
  const [tabPick, setTabPick] = useState<Record<string, string | null>>({});
  const deferredQuery = useDeferredValue(query.trim().toLowerCase());
  const { state } = progress;

  const overall = useMemo(() => tally(trackedItems, state), [state]);
  const locks = useMemo(() => chapterLocks(state), [state]);
  const results = useMemo(() => (deferredQuery.length >= 2 ? searchAll(deferredQuery, locks) : null), [deferredQuery, locks]);

  const viewId: ViewId = ui.screen === 'save' ? 'story' : ui.screen;
  const view = views.find((v) => v.id === viewId)!;
  const chapter = view.chapters.find((c) => c.id === activeChapterId(viewId)) ?? view.chapters[0];
  // Rolled once per visit from the chapter open at load, so it doesn't change on switches or ticks.
  const rollNow = (avoidLine?: string): Greeting => {
    const ctx = { chapterId: chapter.id, checked: state.checked };
    let next = rollGreeting(new Date().getHours(), overall.pct, ctx);
    for (let i = 0; i < 8 && next.line === avoidLine; i++) next = rollGreeting(new Date().getHours(), overall.pct, ctx);
    return next;
  };
  const [greeting, setGreeting] = useState<Greeting>(() => rollNow());
  const [swapKey, setSwapKey] = useState(0); // remounts the greeting so its swap animation replays on every tap
  const nextGreeting = () => {
    setGreeting((g) => rollNow(g.line));
    setSwapKey((k) => k + 1);
  };

  const chapterTally = tally(chapterItems(chapter), state);
  const chapterPctValue = chapterPct(chapter, state);
  const showFilters = viewId === 'story' || viewId === 'side';
  const [filterOpen, setFilterOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  // Sticky group labels sit directly under the sticky header, whatever its height.
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    // The header only sticks from 720px up; on phones it scrolls away, so labels stick to the top.
    const sync = () => document.documentElement.style.setProperty('--header-h', getComputedStyle(el).position === 'sticky' ? `${el.offsetHeight}px` : '0px');
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    window.addEventListener('resize', sync);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', sync);
    };
  }, []);
  const closeFilter = useCallback(() => setFilterOpen(false), []);
  const activeFilters = (showFilters && ui.filter !== 'all' ? 1 : 0) + (ui.hideDone ? 1 : 0) + (viewId === 'story' && ui.showSpoilers ? 1 : 0);
  const lock = locks.get(chapter.id);
  const canFilter = !lock && !(ui.screen === 'save' && !results);

  // Chapter navigation (tabs) remembers its direction so the content can slide in from that side.
  const [slide, setSlide] = useState<{ viewId: ViewId; chapterId: string; dir: 'next' | 'prev' } | null>(null);
  const chapterIndex = view.chapters.findIndex((c) => c.id === chapter.id);
  const goToChapter = useCallback(
    (id: string) => {
      const to = view.chapters.findIndex((c) => c.id === id);
      if (to < 0 || to === chapterIndex) return;
      setSlide({ viewId, chapterId: id, dir: to > chapterIndex ? 'next' : 'prev' });
      setChapter(viewId, id);
    },
    [view, viewId, chapterIndex, setChapter],
  );
  const slideDir = !results && slide?.viewId === viewId && slide.chapterId === chapter.id ? slide.dir : undefined;
  const actions = { toggleCheck: progress.toggleCheck, setChecks: progress.setChecks, setCount: progress.setCount, setChoice: progress.setChoice };

  const visibleItems = (items: Item[]) =>
    items.filter((i) => (!showFilters || matchesFilter(i, ui.filter)) && (!ui.hideDone || !isDone(i, state)));

  const pills = tabFilters[chapter.id];
  const pick = pills ? (tabPick[chapter.id] ?? null) : null;
  const listTab = Boolean(pills) || chapter.sections.some(hasGroups);
  const groupKeys = chapter.sections
    .filter(hasGroups)
    .flatMap((s) => [...new Set(s.items.map((i) => (i.kind === 'check' ? i.group : undefined)))].filter((g): g is string => Boolean(g)).map((g) => `${chapter.id}:${s.id}:g:${g}`));
  const allFolded = groupKeys.length > 0 && groupKeys.every((k) => ui.collapsed[k]);
  const pillDone = (ids: Set<string>) => ids.size > 0 && [...ids].every((id) => Boolean(state.checked[id]));
  const shownPills = pills?.filter((p) => !ui.hideDone || pick === p.id || !pillDone(p.ids));
  const pickedIds = pick ? pills?.find((p) => p.id === pick)?.ids : undefined;

  const selectScreen = (s: Screen) => {
    patch({ screen: s });
    setQuery('');
    window.scrollTo({ top: 0 });
  };

  // Chapters opened early (previous one unfinished) and finished chapters hide their check boxes.
  const isEarly = (c: Chapter) => relockKeysFor(c, state).length > 0 || isFrozen(c, state);

  const renderSection = (section: Section, key: string, items: Item[], heading?: string, collapsible = true, bare = false, owner?: Chapter) => (
    <SectionBlock
      key={key}
      section={section}
      visible={items}
      heading={heading}
      collapsed={Boolean(ui.collapsed[key])}
      collapsible={collapsible}
      bare={bare}
      readOnly={owner ? isEarly(owner) : false}
      missedPhase={owner ? hasMissedPhase(owner, state) : false}
      onToggleCollapsed={() => toggleCollapsed(key)}
      onToggleGroup={hasGroups(section) && !pick ? (g) => toggleCollapsed(`${key}:g:${g}`) : undefined}
      isGroupCollapsed={(g) => Boolean(ui.collapsed[`${key}:g:${g}`])}
      state={state}
      showSpoilers={ui.showSpoilers}
      actions={actions}
    />
  );

  return (
    <div className={`app${booting ? ' is-booting' : ''}`}>
      <header className="top" ref={headerRef}>
        <div className="top-inner">
          <div
            className={`greet${swapKey ? ' is-swap' : ''}`}
            role="button"
            tabIndex={0}
            aria-label="Show another message"
            onClick={nextGreeting}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                nextGreeting();
              }
            }}
          >
            <span key={`a${swapKey}`} className="avatar" aria-hidden="true" style={{ background: `linear-gradient(145deg, ${greeting.hue[0]}, ${greeting.hue[1]})` }}>
              <img src={greeting.image} alt="" width={48} height={48} onError={(e) => e.currentTarget.remove()} />
              {greeting.initials}
            </span>
            <div key={`t${swapKey}`} className="greet-text">
              <span className="eyebrow">{greeting.name} says</span>
              <h1>{greeting.line}</h1>
            </div>
          </div>
          <div className="overall">
            <div className="overall-text">
              <span>{overall.done} / {overall.total} tracked</span>
              <b>{fmtPct(overall.pct)}</b>
            </div>
            <ProgressBar pct={overall.pct} label="Overall progress" />
          </div>
        </div>
      </header>

      <div className="layout">
        <main className="main" data-slide={slideDir}>
          {ui.screen === 'save' && !results ? (
            <SidePanel progress={progress} auth={auth} onOpenAuth={() => setGateOpen(true)} />
          ) : (
            <>
              {!results && (
                <>
                <ChapterTabs chapters={view.chapters} activeId={chapter.id} state={state} locks={locks} onSelect={goToChapter} onLongPress={(a) => (a.kind === 'lock' ? progress.lockChapters(a.keys) : progress.unlockChapters(a.keys))} />

                <div className="chapter-head">
                  <div>
                    <h2>{chapter.label}</h2>
                    <p className="sub">{chapter.sub}</p>
                  </div>
                  <div className="chapter-stat">
                    <b>{chapter.id === 'complete' ? fmtPct(chapterPctValue) : `${chapterTally.done}/${chapterTally.total}`}</b>
                    <ProgressBar pct={chapterPctValue} size="sm" label={`${chapter.label} progress`} />
                  </div>
                </div>

                </>
              )}

              <div className="search-row">
              <div className="search">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-4-4" />
                </svg>
                <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search the ledger…" aria-label="Search" />
                {query && (
                  <button type="button" className="clear" aria-label="Clear search" onClick={() => setQuery('')}>
                    ×
                  </button>
                )}
              </div>
              {canFilter && !showFilters && !listTab && (
                <button
                  type="button"
                  className={`filter-btn${ui.hideDone ? ' is-active' : ''}`}
                  aria-label="Hide completed"
                  aria-pressed={ui.hideDone}
                  title="Hide completed"
                  onClick={() => patch({ hideDone: !ui.hideDone })}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 8.5 4 9.5 6a14 14 0 0 1-2.6 3.4M6.5 6.8C4.4 8.2 3 10.3 2.5 12c1 2 4.5 6 9.5 6 1.5 0 2.8-.4 4-1M9.9 9.9a3 3 0 0 0 4.2 4.2" />
                  </svg>
                </button>
              )}
              {canFilter && showFilters && (
                <button
                  type="button"
                  className={`filter-btn${activeFilters > 0 ? ' is-active' : ''}`}
                  aria-label={activeFilters > 0 ? `Filter, ${activeFilters} active` : 'Filter'}
                  aria-haspopup="dialog"
                  onClick={() => setFilterOpen(true)}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
                    <circle cx="16" cy="7" r="2" />
                    <circle cx="8" cy="17" r="2" />
                  </svg>
                  {activeFilters > 0 && <b aria-hidden="true">{activeFilters}</b>}
                </button>
              )}
              </div>

              {results ? (
                <>
                  <p className="sub results-sub">
                    {results.reduce((n, g) => n + g.items.length, 0)} matches for “{query.trim()}”
                  </p>
                  {results.length === 0 ? <p className="empty">No matches.</p> : results.map((g) => renderSection(g.section, `search:${g.key}`, g.items, g.chapter.label, true, false, g.chapter))}
                </>
              ) : lock ? (
                <div className="locked-card" role="status">
                  <LockIcon />
                  <h3>{chapter.label} is locked</h3>
                  <p>
                    {lock.remaining === 0
                      ? `Finish ${lock.blocker.label} to open it.`
                      : `Tick ${lock.remaining} more main mission${lock.remaining === 1 ? '' : 's'} in ${lock.blocker.label} to open it. Optional missions and tasks don't count.`}
                  </p>
                  <button type="button" className="pill" onClick={() => progress.unlockChapters(unlockKeysFor(chapter, locks))}>
                    Unlock early
                  </button>
                </div>
              ) : (
                <>
                  {pills && (
                    <div className="pills" role="group" aria-label="Categories">
                      {shownPills?.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          className={`chip${pick === p.id ? ' is-on' : ''}${pillDone(p.ids) ? ' is-done' : ''}`}
                          aria-pressed={pick === p.id}
                          onClick={() => setTabPick((cur) => ({ ...cur, [chapter.id]: cur[chapter.id] === p.id ? null : p.id }))}
                        >
                          {pillDone(p.ids) && (
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                              <path d="M5 12.5l4.5 4.5L19 7" />
                            </svg>
                          )}
                          {p.label}
                        </button>
                      ))}
                    </div>
                  )}
                  {listTab && (
                    <div className="group-tools">
                      <button type="button" className={`tool-hide${ui.hideDone ? ' is-on' : ''}`} aria-pressed={ui.hideDone} onClick={() => patch({ hideDone: !ui.hideDone })}>
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 8.5 4 9.5 6a14 14 0 0 1-2.6 3.4M6.5 6.8C4.4 8.2 3 10.3 2.5 12c1 2 4.5 6 9.5 6 1.5 0 2.8-.4 4-1M9.9 9.9a3 3 0 0 0 4.2 4.2" />
                        </svg>
                        Hide completed
                      </button>
                      {!pick && groupKeys.length > 1 && (
                        <button type="button" onClick={() => setCollapsedMany(groupKeys, !allFolded)}>
                          {allFolded ? 'Expand all' : 'Collapse all'}
                        </button>
                      )}
                    </div>
                  )}
                  {chapter.sections.map((s) =>
                    renderSection(s, `${chapter.id}:${s.id}`, visibleItems(pickedIds && s.bare ? s.items.filter((i) => pickedIds.has(i.id)) : s.items), undefined, chapter.sections.length > 1 && !s.bare, Boolean(s.bare), chapter),
                  )}
                </>
              )}
            </>
          )}
        </main>

        <aside className="aside" aria-label="Summary">
          <SidePanel progress={progress} auth={auth} onOpenAuth={() => setGateOpen(true)} />
        </aside>
      </div>

      <BottomNav screen={ui.screen} onSelect={selectScreen} />
      <FilterSheet
        open={filterOpen}
        onClose={closeFilter}
        options={showFilters ? FILTERS : null}
        filter={ui.filter}
        hideDone={ui.hideDone}
        showSpoilers={viewId === 'story' ? ui.showSpoilers : null}
        onChange={patch}
      />
      {gateOpen && <AuthGate auth={auth} onClose={closeGate} />}
      <Splash />
    </div>
  );
};
