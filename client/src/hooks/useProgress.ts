import { useCallback, useEffect, useRef, useState } from 'react';
import type { CountItem, ProgressState, SyncStatus } from '../types';
import { ApiError, fetchProgress, pushProgress, syncEnabled } from '../lib/api';
import { emptyProgress, toProgressState } from '../lib/progressState';
import { clamp } from '../lib/format';
import { maxFor, storageKey } from '../lib/selectors';
import { readJson, writeJson } from '../lib/storage';

const PROGRESS_KEY = 'gta6:progress';
const PUSH_DELAY_MS = 1000;
const SAVE_DELAY_MS = 300;

const isAnything = (v: unknown): v is unknown => v !== undefined;

const loadLocal = (): ProgressState => toProgressState(readJson(PROGRESS_KEY, null, isAnything)) ?? emptyProgress();

const errorStatus = (err: unknown): SyncStatus => (err instanceof ApiError && err.status === 0 ? 'offline' : 'error');
const errorMessage = (err: unknown) => (err instanceof Error ? err.message : 'Unknown error');

export type ActionResult = { ok: true } | { ok: false; error: string };

/** Progress is always saved on the device; with a sign-in `token` it is also saved to the account. */
export const useProgress = (token: string | null) => {
  const enabled = syncEnabled && !!token;
  const [state, setState] = useState<ProgressState>(loadLocal);
  const [status, setStatus] = useState<SyncStatus>(enabled ? 'loading' : 'disabled');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);

  const stateRef = useRef(state);
  const tokenRef = useRef(token);
  const dirtyRef = useRef(false);
  const inFlightRef = useRef(false);
  const readyRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Rapid taps (counters) coalesce into one localStorage write; hiding or closing the page flushes immediately.
  useEffect(() => {
    stateRef.current = state;
    const timer = setTimeout(() => writeJson(PROGRESS_KEY, state), SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [state]);

  useEffect(() => {
    const flush = () => writeJson(PROGRESS_KEY, stateRef.current);
    const onVisibility = () => document.visibilityState === 'hidden' && flush();
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const markSynced = useCallback(() => {
    setStatus('synced');
    setSyncError(null);
    setLastSyncedAt(Date.now());
  }, []);

  const adopt = useCallback((remote: ProgressState) => {
    stateRef.current = remote;
    setState(remote);
  }, []);

  const push = useCallback(async (): Promise<void> => {
    if (!tokenRef.current || !readyRef.current || !dirtyRef.current) return;
    if (inFlightRef.current) return; // re-run after the current request settles
    if (!navigator.onLine) {
      setStatus('offline');
      return;
    }
    inFlightRef.current = true;
    dirtyRef.current = false;
    setStatus('syncing');
    try {
      const result = await pushProgress(tokenRef.current, stateRef.current);
      // Server copy is newer (another device wrote later): it wins.
      if (result.kind === 'conflict' && !dirtyRef.current) adopt(result.state);
      markSynced();
    } catch (err) {
      dirtyRef.current = true;
      setStatus(errorStatus(err));
      setSyncError(errorMessage(err));
    } finally {
      inFlightRef.current = false;
    }
    if (dirtyRef.current && navigator.onLine) void push();
  }, [adopt, markSynced]);

  const schedulePush = useCallback(() => {
    if (!tokenRef.current) return;
    dirtyRef.current = true;
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => void push(), PUSH_DELAY_MS);
  }, [push]);

  const commit = useCallback(
    (mutate: (prev: ProgressState) => Omit<ProgressState, 'updatedAt'>) => {
      setState((prev) => ({ ...mutate(prev), updatedAt: Math.max(Date.now(), prev.updatedAt + 1) }));
      schedulePush();
    },
    [schedulePush],
  );

  /** Pull the server copy; adopt it if newer, push local if newer. */
  const reconcile = useCallback(
    async (isCancelled: () => boolean = () => false) => {
      const current = tokenRef.current;
      if (!current) return;
      try {
        const remote = await fetchProgress(current);
        if (isCancelled()) return;
        readyRef.current = true;
        const local = stateRef.current;
        if (remote && remote.updatedAt > local.updatedAt) {
          dirtyRef.current = false;
          adopt(remote);
          markSynced();
        } else if ((!remote && local.updatedAt > 0) || (remote && remote.updatedAt < local.updatedAt)) {
          dirtyRef.current = true;
          await push();
        } else {
          markSynced();
        }
      } catch (err) {
        if (isCancelled()) return;
        readyRef.current = true;
        dirtyRef.current = stateRef.current.updatedAt > 0;
        setStatus(errorStatus(err));
        setSyncError(errorMessage(err));
      }
    },
    [adopt, markSynced, push],
  );

  // Sign in / sign out: point sync at the new session and reconcile with the account's saved copy.
  useEffect(() => {
    tokenRef.current = token;
    readyRef.current = false;
    clearTimeout(timerRef.current);
    if (!enabled) {
      dirtyRef.current = false;
      setStatus('disabled');
      return;
    }
    let cancelled = false;
    setStatus('loading');
    void reconcile(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [token, enabled, reconcile]);

  useEffect(() => {
    if (!enabled) return;
    const onOnline = () => void reconcile();
    const onOffline = () => setStatus('offline');
    const onVisible = () => {
      if (document.visibilityState === 'visible' && !inFlightRef.current) void reconcile();
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [enabled, reconcile]);

  const toggleCheck = useCallback(
    (id: string) =>
      commit((prev) => {
        const { [id]: wasChecked, ...rest } = prev.checked;
        return { ...prev, checked: wasChecked ? rest : { ...rest, [id]: true } };
      }),
    [commit],
  );

  const setChecks = useCallback(
    (ids: string[], value: boolean) =>
      commit((prev) => {
        const checked = { ...prev.checked };
        for (const id of ids) {
          if (value) checked[id] = true;
          else delete checked[id];
        }
        return { ...prev, checked };
      }),
    [commit],
  );

  const setCount = useCallback(
    (item: CountItem, value: number) => {
      if (item.derivedFrom || !Number.isFinite(value)) return;
      const key = storageKey(item);
      const next = clamp(Math.round(value), 0, maxFor(item));
      commit((prev) => {
        const { [key]: _old, ...rest } = prev.counts;
        return { ...prev, counts: next === 0 ? rest : { ...rest, [key]: next } };
      });
    },
    [commit],
  );

  const unlockChapters = useCallback(
    (keys: string[]) =>
      commit((prev) => ({ ...prev, checked: { ...prev.checked, ...Object.fromEntries(keys.map((k) => [k, true as const])) } })),
    [commit],
  );

  const lockChapters = useCallback(
    (keys: string[]) =>
      commit((prev) => {
        const drop = new Set(keys);
        return { ...prev, checked: Object.fromEntries(Object.entries(prev.checked).filter(([k]) => !drop.has(k))) };
      }),
    [commit],
  );

  const setChoice = useCallback(
    (id: string, index: number | null) =>
      commit((prev) => {
        const { [id]: _old, ...rest } = prev.choices;
        return { ...prev, choices: index === null ? rest : { ...rest, [id]: index } };
      }),
    [commit],
  );

  const reset = useCallback(() => commit(() => emptyProgress()), [commit]);

  const importBackup = useCallback(
    (raw: unknown): ActionResult => {
      const parsed = toProgressState(raw);
      if (!parsed) return { ok: false, error: 'File is not a valid backup' };
      commit(() => parsed);
      return { ok: true };
    },
    [commit],
  );

  const retrySync = useCallback(() => void reconcile(), [reconcile]);

  return {
    state,
    sync: { enabled, status, error: syncError, lastSyncedAt },
    toggleCheck,
    setChecks,
    setCount,
    setChoice,
    unlockChapters,
    lockChapters,
    reset,
    importBackup,
    retrySync,
  };
};

export type ProgressApi = ReturnType<typeof useProgress>;
