import { Router, type Request, type Response, type NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import { User, type UserDoc } from '../models/User.js';
import { profileIdFor } from '../profiles.js';
import { DUMMY_HASH, hashPassword, requireUser, signToken, toPublicUser, verifyPassword } from '../auth.js';
import { parseCredentials } from '../validation.js';

type Handler = (req: Request, res: Response) => Promise<void>;
const wrap = (fn: Handler) => (req: Request, res: Response, next: NextFunction) => fn(req, res).catch(next);

const isDuplicateKey = (err: unknown) => (err as { code?: number }).code === 11000;

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Try again in a few minutes.' },
});

const sessionFor = async (user: UserDoc, requested?: string) => ({
  token: signToken(String(user._id)),
  user: toPublicUser(user, await profileIdFor(user, requested)),
});

export const authRouter = Router();

authRouter.post(
  '/signup',
  authLimiter,
  wrap(async (req, res) => {
    const parsed = parseCredentials(req.body, 'signup');
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    const { email, password, name, profileId } = parsed.value;

    // Accounts are shared with the RDR2 guide, so an existing email means "sign in instead".
    if (await User.exists({ email })) {
      res.status(409).json({ error: 'That email is already registered. Try signing in.' });
      return;
    }
    try {
      const user = await User.create({ email, name: name ?? '', passwordHash: await hashPassword(password) });
      res.status(201).json(await sessionFor(user, profileId));
    } catch (err) {
      if (!isDuplicateKey(err)) throw err;
      res.status(409).json({ error: 'That email is already registered. Try signing in.' });
    }
  }),
);

authRouter.post(
  '/login',
  authLimiter,
  wrap(async (req, res) => {
    const parsed = parseCredentials(req.body, 'login');
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    const { email, password, profileId } = parsed.value;
    const user = await User.findOne({ email }).select('+passwordHash');
    const ok = await verifyPassword(password, user ? user.passwordHash : DUMMY_HASH);
    if (!user || !ok) {
      res.status(401).json({ error: 'Email or password is wrong.' });
      return;
    }
    res.json(await sessionFor(user, profileId));
  }),
);

authRouter.get(
  '/me',
  requireUser,
  wrap(async (_req, res) => {
    const user = res.locals.user as UserDoc;
    res.json({ user: toPublicUser(user, await profileIdFor(user)) });
  }),
);
