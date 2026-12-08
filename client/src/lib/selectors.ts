import type { Chapter, CountItem, Item, ProgressState, Section } from '../types';
import { allChapters, chapterItems, storyChapters } from '../data/gta6';

const itemById = new Map<string, Item>(allChapters.flatMap(chapterItems).map((i) => [i.id, i]));

/** Key under which a counter's value is stored (100% lines share their source counter's value). */
export const storageKey = (item: CountItem) => item.ref ?? item.id;

export const maxFor = (item: CountItem): number => item.total ?? (item.ref ? maxFor(itemById.get(item.ref) as CountItem) : 1e9);

export const countValue = (item: CountItem, s: ProgressState): number =>
  item.derivedFrom ? item.derivedFrom.filter((id) => isDoneId(id, s)).length : (s.counts[storageKey(item)] ?? 0);

export const isDone = (item: Item, s: ProgressState): boolean =>
  item.kind === 'check' ? s.checked[item.id] === true : countValue(item, s) >= item.target;

const isDoneId = (id: string, s: ProgressState) => {
  const item = itemById.get(id);
  return item ? isDone(item, s) : false;
};

/** Fractional completion 0..1 — counters contribute partially toward their target. */
export const ratio = (item: Item, s: ProgressState): number =>
  item.kind === 'check' ? (isDone(item, s) ? 1 : 0) : item.target > 0 ? Math.min(countValue(item, s) / item.target, 1) : 0;

export interface Tally {
  done: number;
  total: number;
  pct: number;
}

export const tally = (items: Item[], s: ProgressState): Tally => {
  const unique = [...new Map(items.map((i) => [i.id, i])).values()];
  const total = unique.length;
  const done = unique.filter((i) => isDone(i, s)).length;
  const partial = unique.reduce((sum, i) => sum + ratio(i, s), 0);
  return { done, total, pct: total ? (partial / total) * 100 : 0 };
};

export const sectionTally = (sec: Section, s: ProgressState) => tally(sec.items, s);

/** In-game 100% estimate: each line credits min(value/target, 1) × weight. */
export const weightedPercent = (items: Item[], s: ProgressState): number => {
  const lines = items.filter((i): i is CountItem => i.kind === 'count' && i.weight !== undefined);
  const totalWeight = lines.reduce((sum, i) => sum + (i.weight ?? 0), 0);
  if (!totalWeight) return 0;
  return (lines.reduce((sum, i) => sum + ratio(i, s) * (i.weight ?? 0), 0) / totalWeight) * 100;
};

/** Main missions gate the next chapter; optional missions and tasks never do. */
export const requiredIds = (chapter: Chapter): string[] =>
  chapterItems(chapter).filter((i) => i.kind === 'check' && i.type === 'main').map((i) => i.id);

export const overrideKey = (chapter: Chapter) => `ov-${chapter.id}`;

export interface ChapterLock {
  /** The earliest unfinished chapter holding this one shut. */
  blocker: Chapter;
  remaining: number;
}

const remainingRequired = (chapter: Chapter, s: ProgressState) => requiredIds(chapter).filter((id) => !s.checked[id]).length;

/** Story chapter id → lock info. Chapters absent from the map are open (the first chapter, and every non-story chapter). */
export const chapterLocks = (s: ProgressState): Map<string, ChapterLock> => {
  const locks = new Map<string, ChapterLock>();
  let blocker: Chapter | null = null;
  storyChapters.forEach((chapter, index) => {
    if (blocker) locks.set(chapter.id, { blocker, remaining: remainingRequired(blocker, s) });
    const next = storyChapters[index + 1];
    const passable = remainingRequired(chapter, s) === 0 || (next !== undefined && s.checked[overrideKey(next)] === true);
    if (!blocker && !passable) blocker = chapter;
  });
  return locks;
};

/** Override keys that open every chapter up to and including `chapter` (for players resuming a save). */
export const unlockKeysFor = (chapter: Chapter, locks: Map<string, ChapterLock>): string[] => {
  const lock = locks.get(chapter.id);
  if (!lock) return [];
  const from = storyChapters.findIndex((c) => c.id === lock.blocker.id) + 1;
  const to = storyChapters.findIndex((c) => c.id === chapter.id);
  return storyChapters.slice(from, to + 1).map(overrideKey);
};
