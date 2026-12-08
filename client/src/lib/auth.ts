import type { AuthUser } from '../types';
import { ApiError, request, syncEnabled } from './api';
import { isRecord, readJson, removeKey, writeJson } from './storage';

const TOKEN_KEY = 'gta6:token';
const USER_KEY = 'gta6:user';
const SEEN_KEY = 'gta6:authSeen';

const MOCK = import.meta.env.VITE_MOCK_AUTH === '1';
/** Accounts need the API (or the preview mock). */
export const authAvailable = syncEnabled || MOCK;

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const MIN_PASSWORD = 8;

const isString = (v: unknown): v is string => typeof v === 'string';
const isUser = (v: unknown): v is AuthUser =>
  isRecord(v) && isString(v.id) && isString(v.email) && isString(v.name) && isString(v.profileId);

export const storedToken = () => readJson(TOKEN_KEY, '', isString);
export const storedUser = () => readJson<AuthUser | null>(USER_KEY, null, (v): v is AuthUser | null => v === null || isUser(v));
export const saveSession = (token: string, user: AuthUser) => {
  writeJson(TOKEN_KEY, token);
  writeJson(USER_KEY, user);
};
export const clearSession = () => {
  removeKey(TOKEN_KEY);
  removeKey(USER_KEY);
};
export const hasSeenGate = () => readJson(SEEN_KEY, false, (v): v is boolean => typeof v === 'boolean');
export const markGateSeen = () => writeJson(SEEN_KEY, true);

interface Session {
  token: string;
  user: AuthUser;
}

export interface Credentials {
  email: string;
  password: string;
  name?: string;
  profileId?: string;
}

const parseSession = (body: unknown): Session => {
  if (!isRecord(body) || !isString(body.token) || !isUser(body.user)) throw new ApiError(500, 'Malformed server response');
  return { token: body.token, user: body.user };
};

const mockSession = ({ email, name, profileId }: Credentials): Session => ({
  token: 'mock',
  user: { id: 'mock', email, name: name?.trim() || email.split('@')[0], profileId: profileId ?? 'GTA6-MOCK-2345' },
});

const post = (path: string, payload: Credentials) => request(path, { method: 'POST', body: JSON.stringify(payload) });

export const signUp = async (creds: Credentials): Promise<Session> =>
  MOCK ? mockSession(creds) : parseSession(await post('/api/auth/signup', creds));

export const signIn = async (creds: Credentials): Promise<Session> =>
  MOCK ? mockSession(creds) : parseSession(await post('/api/auth/login', creds));

/** Validates a stored token. Throws ApiError(401) when the session is no longer valid. */
export const fetchMe = async (token: string): Promise<AuthUser> => {
  if (MOCK) return storedUser() ?? mockSession({ email: 'player@example.com', password: '' }).user;
  const body = await request('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } });
  if (!isRecord(body) || !isUser(body.user)) throw new ApiError(500, 'Malformed server response');
  return body.user;
};
