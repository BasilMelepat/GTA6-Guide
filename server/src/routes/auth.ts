import { Router, type Request, type Response, type NextFunction } from 'express';
import { User } from '../models/User.js';
import { generateProfileId, hashPassword, requireUser, signToken, toPublicUser, verifyPassword, type UserDoc } from '../auth.js';
import { PROFILE_ID_RE, parseCredentials } from '../validation.js';

type Handler = (req: Request, res: Response) => Promise<void>;
const wrap = (fn: Handler) => (req: Request, res: Response, next: NextFunction) => fn(req, res).catch(next);

const DUPLICATE_KEY = 11000;
const isDuplicateKey = (err: unknown) => (err as { code?: number }).code === DUPLICATE_KEY;

export const authRouter = Router();

authRouter.post(
  '/signup',
  wrap(async (req, res) => {
    const parsed = parseCredentials(req.body, 'signup');
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    const { email, password, name, profileId } = parsed.value;

    if (await User.exists({ email })) {
      res.status(409).json({ error: 'An account with this email already exists' });
      return;
    }

    // Keep the device's existing sync code when free, so guest progress carries over.
    const wantsCode = profileId !== undefined && PROFILE_ID_RE.test(profileId) && !(await User.exists({ profileId }));
    try {
      const user = await User.create({
        email,
        name: name || email.split('@')[0],
        passwordHash: await hashPassword(password),
        profileId: wantsCode ? profileId : generateProfileId(),
      });
      res.status(201).json({ token: signToken(String(user._id)), user: toPublicUser(user as UserDoc) });
    } catch (err) {
      if (!isDuplicateKey(err)) throw err;
      res.status(409).json({ error: 'An account with this email already exists' });
    }
  }),
);

authRouter.post(
  '/login',
  wrap(async (req, res) => {
    const parsed = parseCredentials(req.body, 'login');
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    const user = await User.findOne({ email: parsed.value.email });
    // Same message for unknown email and wrong password.
    if (!user || !(await verifyPassword(parsed.value.password, user.passwordHash))) {
      res.status(401).json({ error: 'Incorrect email or password' });
      return;
    }
    res.json({ token: signToken(String(user._id)), user: toPublicUser(user as UserDoc) });
  }),
);

authRouter.get('/me', requireUser, (_req, res) => {
  res.json({ user: toPublicUser(res.locals.user as UserDoc) });
});
