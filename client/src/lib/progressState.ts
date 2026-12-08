import type { ProgressState } from '../types';
import { isRecord } from './storage';

export const emptyProgress = (): ProgressState => ({ checked: {}, counts: {}, choices: {}, updatedAt: 0 });

const numberRecord = (v: unknown): Record<string, number> =>
  isRecord(v)
    ? Object.fromEntries(Object.entries(v).filter((e): e is [string, number] => typeof e[1] === 'number' && Number.isFinite(e[1]) && e[1] >= 0))
    : {};

/** Coerces stored/imported/server JSON into a valid ProgressState. `checked` may be an array (server) or record (local). */
export const toProgressState = (v: unknown): ProgressState | null => {
  if (!isRecord(v)) return null;
  const checkedIds = Array.isArray(v.checked)
    ? v.checked.filter((id): id is string => typeof id === 'string')
    : isRecord(v.checked)
      ? Object.keys(v.checked).filter((k) => (v.checked as Record<string, unknown>)[k] === true)
      : [];
  return {
    checked: Object.fromEntries(checkedIds.map((id) => [id, true as const])),
    counts: numberRecord(v.counts),
    choices: numberRecord(v.choices),
    updatedAt: typeof v.updatedAt === 'number' && Number.isFinite(v.updatedAt) ? v.updatedAt : 0,
  };
};

export const isProgressState = (v: unknown): v is ProgressState => toProgressState(v) !== null;

export const toServerPayload = (s: ProgressState) => ({
  checked: Object.keys(s.checked),
  counts: s.counts,
  choices: s.choices,
  updatedAt: s.updatedAt,
});
