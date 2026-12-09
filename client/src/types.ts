export type Who = 'J' | 'L' | 'JL';
export type MissionType = 'main' | 'optional' | 'task' | 'sf' | 'side';
export type Flag = 'missable' | 'choice' | 'ponr' | 'timed';

export interface CheckItem {
  kind: 'check';
  id: string;
  name: string;
  who?: Who;
  type?: MissionType;
  note?: string;
  flags?: Flag[];
  /** Options the player can record for a story decision. */
  choices?: string[];
  spoiler?: boolean;
}

export interface CountItem {
  kind: 'count';
  id: string;
  name: string;
  target: number;
  total?: number;
  money?: boolean;
  note?: string;
  /** Shares its stored value with another counter (100% lines reuse collectible counters). */
  ref?: string;
  /** Read-only: value is the number of these item ids that are done. */
  derivedFrom?: string[];
  /** Weight (%) toward in-game 100% completion. */
  weight?: number;
}

export type Item = CheckItem | CountItem;

export interface Section {
  id: string;
  title: string;
  blurb?: string;
  items: Item[];
}

export interface Chapter {
  id: string;
  label: string;
  short: string;
  sub: string;
  sections: Section[];
}

export type ViewId = 'story' | 'side' | 'collect' | 'complete';

export interface View {
  id: ViewId;
  label: string;
  chapters: Chapter[];
}

export interface ProgressState {
  checked: Record<string, true>;
  counts: Record<string, number>;
  choices: Record<string, number>;
  updatedAt: number;
}

export type SyncStatus = 'disabled' | 'loading' | 'syncing' | 'synced' | 'offline' | 'error';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  /** Storage key for this account's progress (server-side only; the client does not use it). */
  profileId: string;
}
