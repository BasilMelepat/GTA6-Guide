const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const PROFILE_ID_RE = /^GTA6-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/;

const randomBlock = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => ALPHABET[n % ALPHABET.length]).join('');

export const generateProfileId = () => `GTA6-${randomBlock()}-${randomBlock()}`;

/** Accepts loose input ("gta6 abcd efgh", "ABCDEFGH") and returns the canonical code or null. */
export const normalizeProfileId = (input: string): string | null => {
  const compact = input.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^GTA6/, '');
  if (compact.length !== 8) return null;
  const id = `GTA6-${compact.slice(0, 4)}-${compact.slice(4)}`;
  return PROFILE_ID_RE.test(id) ? id : null;
};
