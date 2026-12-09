import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { NextFunction, Request, Response } from 'express';
import { HttpError } from './errors.js';
import { User, type UserDoc } from './models/User.js';

const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const PROFILE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
// bcrypt ignores input past 72 bytes; RDR2 truncates the same way.
const BCRYPT_MAX = 72;
const BCRYPT_ROUNDS = 12;
// Syntactically valid hash compared against when the email is unknown, so timing doesn't reveal which emails exist.
export const DUMMY_HASH = '$2a$12$BIPWdkry5AHOVcjqx4/GNUbipw3.FMTahov29ELSZgnu18DKRYfmt';

export const hashPassword = (password: string): Promise<string> => bcrypt.hash(password.slice(0, BCRYPT_MAX), BCRYPT_ROUNDS);

export const verifyPassword = (password: string, hash: string): Promise<boolean> => bcrypt.compare(password.slice(0, BCRYPT_MAX), hash);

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

export const toPublicUser = (user: UserDoc, profileId: string) => ({
  id: String(user._id),
  email: user.email,
  name: user.name || user.email.split('@')[0],
  profileId,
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
