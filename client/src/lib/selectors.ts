import type { Chapter, CountItem, Item, ProgressState, Section } from '../types';
import { allChapters, chapterItems, storyChapters } from '../data/gta6';

const itemById = new Map<string, Item>(allChapters.flatMap(chapterItems).map((i) => [i.id, i]));

/** Key under which a counter's value is stored (100% lines share their source counter's value). */
export const storageKey = (item: CountItem) => item.ref ?? item.id;

export const maxFor = (item: CountItem): number => item.total ?? (item.ref ? maxFor(itemById.get(item.ref) as CountItem) : 1e9);

export const countValue = (item: CountItem, s: ProgressState): number =>
  item.derivedFrom ? item.derivedFrom.filter((id) => isDoneId(id, s)).length : (s.counts[storageKey(item)] ?? 0);

export const isDone = (item: Item, s: ProgressState): boolean =>
  item.kind === 'check'
    ? s.checked[item.id] === true || Boolean(item.autoFrom?.length && item.autoFrom.every((id) => isDoneId(id, s)))
    : countValue(item, s) >= item.target;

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

const uniqueCache = new WeakMap<Item[], Item[]>();
/** De-duplicated by id; cached per input array (sections and chapters pass the same arrays every render). */
const uniqueItems = (items: Item[]): Item[] => {
  let unique = uniqueCache.get(items);
  if (!unique) {
    unique = [...new Map(items.map((i) => [i.id, i])).values()];
    uniqueCache.set(items, unique);
  }
  return unique;
};

/** One pass: completion count and fractional progress share a single value lookup per item. */
export const tally = (items: Item[], s: ProgressState): Tally => {
  const unique = uniqueItems(items);
  let done = 0;
  let partial = 0;
  for (const item of unique) {
    if (item.kind === 'check') {
      if (isDone(item, s)) {
        done++;
        partial++;
      }
      continue;
    }
    const value = countValue(item, s);
    if (value >= item.target) done++;
    if (item.target > 0) partial += Math.min(value / item.target, 1);
  }
  const total = unique.length;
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
const requiredCache = new WeakMap<Chapter, string[]>();
export const requiredIds = (chapter: Chapter): string[] => {
  let ids = requiredCache.get(chapter);
  if (!ids) {
    ids = chapterItems(chapter).filter((i) => i.kind === 'check' && i.type === 'main').map((i) => i.id);
    requiredCache.set(chapter, ids);
  }
  return ids;
};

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
  let blockerRemaining = 0;
  storyChapters.forEach((chapter, index) => {
    if (blocker) {
      locks.set(chapter.id, { blocker, remaining: blockerRemaining });
      return; // once blocked, every later chapter is locked by the same blocker
    }
    const remaining = remainingRequired(chapter, s);
    const next = storyChapters[index + 1];
    const passable = remaining === 0 || (next !== undefined && s.checked[overrideKey(next)] === true);
    if (!passable) {
      blocker = chapter;
      blockerRemaining = remaining;
    }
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

/**
 * Override keys to clear to shut `chapter` (and every later chapter) again, or [] when it isn't open only
 * because of an early unlock. A chapter that is open because its predecessor is finished stays open.
 */
export const relockKeysFor = (chapter: Chapter, s: ProgressState): string[] => {
  const index = storyChapters.findIndex((c) => c.id === chapter.id);
  const previous = storyChapters[index - 1];
  if (index < 1 || !previous || !s.checked[overrideKey(chapter)] || remainingRequired(previous, s) === 0) return [];
  return storyChapters.slice(index).map(overrideKey);
};

export const editKey = (chapter: Chapter) => `ed-${chapter.id}`;

const isStoryChapter = (chapter: Chapter) => storyChapters.some((c) => c.id === chapter.id);

/** A finished story chapter is frozen (no check boxes) until it is unlocked for editing. */
export const isFrozen = (chapter: Chapter, s: ProgressState): boolean =>
  isStoryChapter(chapter) && !s.checked[editKey(chapter)] && tally(chapterItems(chapter), s).pct >= 100;

export interface LongPressAction {
  keys: string[];
  /** 'lock' clears the keys, 'unlock' sets them. */
  kind: 'lock' | 'unlock';
}

/** What a long press on a chapter tab does: shut an early-opened chapter, or toggle edit access on a finished one. */
export const longPressAction = (chapter: Chapter, s: ProgressState): LongPressAction | null => {
  const relock = relockKeysFor(chapter, s);
  if (relock.length) return { keys: relock, kind: 'lock' };
  if (!isStoryChapter(chapter) || tally(chapterItems(chapter), s).pct < 100) return null;
  return { keys: [editKey(chapter)], kind: s.checked[editKey(chapter)] ? 'lock' : 'unlock' };
};

let previousMain: Map<string, string> | undefined;

/** Main mission id → the main mission listed just before it (story order, across chapters). */
const previousMainById = (): Map<string, string> => {
  if (!previousMain) {
    previousMain = new Map();
    const ids = storyChapters.flatMap((c) => chapterItems(c)).filter((i) => i.kind === 'check' && i.type === 'main').map((i) => i.id);
    ids.forEach((id, index) => index > 0 && previousMain!.set(id, ids[index - 1]!));
  }
  return previousMain;
};

/** A main mission can only be ticked once the main mission before it is done; an already-ticked one can still be unticked. */
export const isMainBlocked = (item: Item, s: ProgressState): boolean => {
  const previous = item.kind === 'check' && item.type === 'main' ? previousMainById().get(item.id) : undefined;
  return previous !== undefined && !s.checked[previous] && !s.checked[item.id];
};

/** Story chapters whose main missions are all done: the next chapter is open, so any unticked optional mission is missed. */
export const hasMissedPhase = (chapter: Chapter, s: ProgressState): boolean => {
  const required = requiredIds(chapter);
  return isStoryChapter(chapter) && required.length > 0 && required.every((id) => s.checked[id]);
};
