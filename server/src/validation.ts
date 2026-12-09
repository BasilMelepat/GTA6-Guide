export const PROFILE_ID_RE = /^GTA6-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/;
const ITEM_ID_RE = /^[a-z0-9-]{1,80}$/;
const MAX_KEYS = 2000;

export interface ProgressPayload {
  checked: string[];
  counts: Record<string, number>;
  choices: Record<string, number>;
  updatedAt: number;
}

type Result<T> = { ok: true; value: T } | { ok: false; error: string };

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const numberMap = (raw: unknown, label: string, max: number): Result<Record<string, number>> => {
  if (raw === undefined) return { ok: true, value: {} };
  if (!isRecord(raw)) return { ok: false, error: `${label} must be an object` };
  const entries = Object.entries(raw);
  if (entries.length > MAX_KEYS) return { ok: false, error: `${label} has too many keys` };
  const bad = entries.find(
    ([k, v]) => !ITEM_ID_RE.test(k) || typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > max,
  );
  return bad ? { ok: false, error: `${label}.${bad[0]} is invalid` } : { ok: true, value: Object.fromEntries(entries) as Record<string, number> };
};

export const parseProgress = (body: unknown): Result<ProgressPayload> => {
  if (!isRecord(body)) return { ok: false, error: 'Body must be a JSON object' };
  const { checked = [], counts, choices, updatedAt } = body;

  if (!Array.isArray(checked) || checked.length > MAX_KEYS || !checked.every((id) => typeof id === 'string' && ITEM_ID_RE.test(id)))
    return { ok: false, error: 'checked must be an array of item ids' };
  if (typeof updatedAt !== 'number' || !Number.isFinite(updatedAt) || updatedAt <= 0)
    return { ok: false, error: 'updatedAt must be a positive timestamp' };

  const countsResult = numberMap(counts, 'counts', 1e9);
  if (!countsResult.ok) return countsResult;
  const choicesResult = numberMap(choices, 'choices', 10);
  if (!choicesResult.ok) return choicesResult;

  return {
    ok: true,
    value: { checked: [...new Set(checked as string[])], counts: countsResult.value, choices: choicesResult.value, updatedAt },
  };
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export interface Credentials {
  email: string;
  password: string;
  name?: string;
  profileId?: string;
}

export const parseCredentials = (body: unknown, mode: 'login' | 'signup'): Result<Credentials> => {
  if (!isRecord(body)) return { ok: false, error: 'Body must be a JSON object' };
  const { email, password, name, profileId } = body;
  if (typeof email !== 'string' || email.length > 254 || !EMAIL_RE.test(email.trim())) return { ok: false, error: 'Enter a valid email address' };
  if (typeof password !== 'string' || password.length > 128) return { ok: false, error: 'Enter your password' };
  if (mode === 'signup' && password.length < 8) return { ok: false, error: 'Password must be at least 8 characters' };
  // Same cap as the RDR2 guide: bcrypt only reads the first 72 bytes.
  if (mode === 'signup' && password.length > 72) return { ok: false, error: 'Password must be 72 characters or fewer' };
  if (name !== undefined && (typeof name !== 'string' || name.trim().length > 60)) return { ok: false, error: 'Name must be 60 characters or fewer' };
  if (profileId !== undefined && typeof profileId !== 'string') return { ok: false, error: 'profileId must be a string' };
  return {
    ok: true,
    value: { email: email.trim().toLowerCase(), password, name: typeof name === 'string' ? name.trim() : undefined, profileId },
  };
};
