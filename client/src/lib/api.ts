import type { ProgressState } from '../types';
import { toProgressState, toServerPayload } from './progressState';

const API_URL = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '');
const TIMEOUT_MS = 10_000;

export const syncEnabled = API_URL.length > 0;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly body?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** status 0 = network failure / timeout / offline. */
export const request = async (path: string, init: RequestInit = {}): Promise<unknown> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init.headers },
      signal: controller.signal,
    });
    const body: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      const message = (body as { error?: string } | null)?.error ?? `HTTP ${res.status}`;
      throw new ApiError(res.status, message, body);
    }
    return body;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(0, controller.signal.aborted ? 'Request timed out' : 'Network unavailable');
  } finally {
    clearTimeout(timer);
  }
};

const parseOrThrow = (body: unknown): ProgressState => {
  const state = toProgressState(body);
  if (!state) throw new ApiError(500, 'Malformed server response');
  return state;
};

const authed = (token: string): HeadersInit => ({ Authorization: `Bearer ${token}` });

/** Returns null when the account has no saved progress yet (404). */
export const fetchProgress = async (token: string): Promise<ProgressState | null> => {
  try {
    return parseOrThrow(await request('/api/progress/me', { headers: authed(token) }));
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
};

export type PushResult = { kind: 'saved'; state: ProgressState } | { kind: 'conflict'; state: ProgressState };

export const pushProgress = async (token: string, state: ProgressState): Promise<PushResult> => {
  try {
    const body = await request('/api/progress/me', {
      method: 'PUT',
      headers: authed(token),
      body: JSON.stringify(toServerPayload(state)),
    });
    return { kind: 'saved', state: parseOrThrow(body) };
  } catch (err) {
    if (err instanceof ApiError && err.status === 409) {
      return { kind: 'conflict', state: parseOrThrow((err.body as { progress?: unknown } | null)?.progress) };
    }
    throw err;
  }
};
