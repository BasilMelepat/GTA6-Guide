export const PROFILE_ID_RE = /^GTA6-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/;

const LEGACY_KEY = 'gta6:profile';

/** Device key from before accounts. Sent once at sign in so progress saved under it is adopted by the account. */
export const legacyProfileId = (): string | undefined => {
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    const id = raw ? (JSON.parse(raw) as unknown) : null;
    return typeof id === 'string' && PROFILE_ID_RE.test(id) ? id : undefined;
  } catch {
    return undefined;
  }
};
