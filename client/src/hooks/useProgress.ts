import { useCallback, useEffect, useRef, useState } from 'react';
import type { CountItem, ProgressState, SyncStatus } from '../types';
import { ApiError, fetchProgress, pushProgress, syncEnabled } from '../lib/api';
import { emptyProgress, toProgressState } from '../lib/progressState';
import { generateProfileId, normalizeProfileId, PROFILE_ID_RE } from '../lib/profile';
import { clamp } from '../lib/format';
import { maxFor, storageKey } from '../lib/selectors';
import { readJson, writeJson } from '../lib/storage';

const PROGRESS_KEY = 'gta6:progress';
const PROFILE_KEY = 'gta6:profile';
const PUSH_DELAY_MS = 1000;

const isString = (v: unknown): v is string => typeof v === 'string';
const isAnything = (v: unknown): v is unknown => v !== undefined;

const loadLocal = (): ProgressState => toProgressState(readJson(PROGRESS_KEY, null, isAnything)) ?? emptyProgress();

const loadProfileId = (): string => {
  const stored = readJson(PROFILE_KEY, '', isString);
  if (PROFILE_ID_RE.test(stored)) return stored;
  const fresh = generateProfileId();
  writeJson(PROFILE_KEY, fresh);
  return fresh;
};

const errorStatus = (err: unknown): SyncStatus => (err instanceof ApiError && err.status === 0 ? 'offline' : 'error');
const errorMessage = (err: unknown) => (err instanceof Error ? err.message : 'Unknown error');

export type ActionResult = { ok: true } | { ok: false; error: string };

export const useProgress = () => {
  const [state, setState] = useState<ProgressState>(loadLocal);
  const [profileId, setProfileId] = useState<string>(loadProfileId);
  const [status, setStatus] = useState<SyncStatus>(syncEnabled ? 'loading' : 'disabled');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);

  const stateRef = useRef(state);
  const profileRef = useRef(profileId);
  const dirtyRef = useRef(false);
  const inFlightRef = useRef(false);
  const readyRef = useRef(!syncEnabled);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    stateRef.current = state;
    writeJson(PROGRESS_KEY, state);
  }, [state]);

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
    if (!syncEnabled || !readyRef.current || !dirtyRef.current) return;
    if (inFlightRef.current) return; // re-run after the current request settles
    if (!navigator.onLine) {
      setStatus('offline');
      return;
    }
    inFlightRef.current = true;
    dirtyRef.current = false;
    setStatus('syncing');
    try {
      const result = await pushProgress(profileRef.current, stateRef.current);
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
    if (!syncEnabled) return;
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
    async (id: string, isCancelled: () => boolean = () => false) => {
      try {
        const remote = await fetchProgress(id);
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

  useEffect(() => {
    if (!syncEnabled) return;
    let cancelled = false;
    setStatus('loading');
    void reconcile(profileId, () => cancelled);
    return () => {
      cancelled = true;
    };
  }, [profileId, reconcile]);

  useEffect(() => {
    if (!syncEnabled) return;
    const onOnline = () => void reconcile(profileRef.current);
    const onOffline = () => setStatus('offline');
    const onVisible = () => {
      if (document.visibilityState === 'visible' && !inFlightRef.current) void reconcile(profileRef.current);
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      document.removeEventListener('visibilitychange', onVisible);
      clearTimeout(timerRef.current);
    };
  }, [reconcile]);

  const toggleCheck = useCallback(
    (id: string) =>
      commit((prev) => {
        const { [id]: wasChecked, ...rest } = prev.checked;
        return { ...prev, checked: wasChecked ? rest : { ...rest, [id]: true } };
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

  const switchProfile = useCallback(
    async (input: string): Promise<ActionResult> => {
      const id = normalizeProfileId(input);
      if (!id) return { ok: false, error: 'Codes look like GTA6-XXXX-XXXX' };
      if (id === profileRef.current) return { ok: false, error: 'Already using this code' };
      if (!syncEnabled) return { ok: false, error: 'Sync server not configured' };
      try {
        const remote = await fetchProgress(id);
        if (!remote) return { ok: false, error: 'No progress saved for this code' };
        clearTimeout(timerRef.current);
        dirtyRef.current = false;
        adopt(remote);
        profileRef.current = id;
        writeJson(PROFILE_KEY, id);
        setProfileId(id);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: errorMessage(err) };
      }
    },
    [adopt],
  );

  /** Points this device at an account's sync code. The server copy wins when one exists; otherwise local progress is pushed. */
  const linkProfile = useCallback(
    async (id: string): Promise<void> => {
      if (!PROFILE_ID_RE.test(id) && syncEnabled) return;
      if (id === profileRef.current) return;
      if (syncEnabled) {
        try {
          const remote = await fetchProgress(id);
          clearTimeout(timerRef.current);
          if (remote) {
            dirtyRef.current = false;
            adopt(remote);
          } else {
            dirtyRef.current = stateRef.current.updatedAt > 0;
          }
        } catch {
          // Unreachable now: keep local progress and let the reconcile on the new code retry.
        }
      }
      profileRef.current = id;
      writeJson(PROFILE_KEY, id);
      setProfileId(id);
    },
    [adopt],
  );

  const retrySync = useCallback(() => void reconcile(profileRef.current), [reconcile]);

  return {
    state,
    profileId,
    sync: { enabled: syncEnabled, status, error: syncError, lastSyncedAt },
    toggleCheck,
    setCount,
    setChoice,
    unlockChapters,
    reset,
    importBackup,
    switchProfile,
    linkProfile,
    retrySync,
  };
};

export type ProgressApi = ReturnType<typeof useProgress>;
