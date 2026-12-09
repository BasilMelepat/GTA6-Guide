import type { UserDoc } from './models/User.js';
import { Gta6Profile } from './models/Gta6Profile.js';
import { generateProfileId } from './auth.js';
import { PROFILE_ID_RE } from './validation.js';

const isDuplicateKey = (err: unknown) => (err as { code?: number }).code === 11000;

/** Storage key for this account's progress. Created on first use: an existing RDR2 account gets one the first time it signs in here. */
export const profileIdFor = async (user: UserDoc, requested?: string): Promise<string> => {
  const existing = await Gta6Profile.findOne({ userId: user._id });
  if (existing) return existing.profileId;

  // Adopt a legacy device key when it's free, so progress saved before accounts carries over.
  const keep = requested !== undefined && PROFILE_ID_RE.test(requested) && !(await Gta6Profile.exists({ profileId: requested }));
  try {
    const created = await Gta6Profile.create({ userId: user._id, profileId: keep && requested ? requested : generateProfileId() });
    return created.profileId;
  } catch (err) {
    if (!isDuplicateKey(err)) throw err;
    // Lost a race (parallel request or key taken): use whatever is stored, else retry once with a fresh key.
    const raced = await Gta6Profile.findOne({ userId: user._id });
    if (raced) return raced.profileId;
    return (await Gta6Profile.create({ userId: user._id, profileId: generateProfileId() })).profileId;
  }
};
