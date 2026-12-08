import { createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { HttpError } from './errors.js';
import { User } from './models/User.js';

const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const KEY_LENGTH = 64;
const PROFILE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const deriveKey = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) => {
    scryptCb(password, salt, KEY_LENGTH, (err, key) => (err ? reject(err) : resolve(key)));
  });

export const hashPassword = async (password: string): Promise<string> => {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${(await deriveKey(password, salt)).toString('hex')}`;
};

export const verifyPassword = async (password: string, stored: string): Promise<boolean> => {
  const [saltHex, keyHex] = stored.split(':');
  if (!saltHex || !keyHex) return false;
  const expected = Buffer.from(keyHex, 'hex');
  const actual = await deriveKey(password, Buffer.from(saltHex, 'hex'));
  return expected.length === actual.length && timingSafeEqual(expected, actual);
};

const secret = (): string => {
  const value = process.env.AUTH_SECRET ?? '';
  if (value.length < 32) throw new HttpError(503, 'Accounts are not configured on this server');
  return value;
};

const sign = (body: string) => createHmac('sha256', secret()).update(body).digest('base64url');

export const signToken = (userId: string): string => {
  const body = Buffer.from(JSON.stringify({ sub: userId, exp: Date.now() + TOKEN_TTL_MS })).toString('base64url');
  return `${body}.${sign(body)}`;
};

const readToken = (token: string): string | null => {
  const [body, signature] = token.split('.');
  if (!body || !signature) return null;
  const expected = Buffer.from(sign(body));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as { sub?: unknown; exp?: unknown };
    return typeof payload.sub === 'string' && typeof payload.exp === 'number' && payload.exp > Date.now() ? payload.sub : null;
  } catch {
    return null;
  }
};

export const generateProfileId = (): string => {
  const block = () => Array.from(randomBytes(4), (b) => PROFILE_ALPHABET[b % PROFILE_ALPHABET.length]).join('');
  return `GTA6-${block()}-${block()}`;
};

export type UserDoc = NonNullable<Awaited<ReturnType<typeof User.findById>>>;

export const toPublicUser = (user: UserDoc) => ({
  id: String(user._id),
  email: user.email,
  name: user.name,
  profileId: user.profileId,
});

/** Resolves the bearer token to a user or responds 401. */
export const requireUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = /^Bearer (.+)$/.exec(req.headers.authorization ?? '')?.[1];
    const userId = token ? readToken(token) : null;
    const user = userId ? await User.findById(userId) : null;
    if (!user) {
      res.status(401).json({ error: 'Session expired. Sign in again.' });
      return;
    }
    res.locals.user = user;
    next();
  } catch (err) {
    next(err);
  }
};
