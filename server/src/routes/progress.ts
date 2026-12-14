import { Router, type Request, type Response, type NextFunction } from 'express';
import { Progress } from '../models/Progress.js';
import type { UserDoc } from '../models/User.js';
import { requireUser } from '../auth.js';
import { parseProgress } from '../validation.js';

type Handler = (req: Request, res: Response) => Promise<void>;
const wrap = (fn: Handler) => (req: Request, res: Response, next: NextFunction) => fn(req, res).catch(next);

const toPayload = (doc: InstanceType<typeof Progress>) => ({
  checked: doc.checked,
  counts: Object.fromEntries(doc.counts ?? new Map()),
  choices: Object.fromEntries(doc.choices ?? new Map()),
  updatedAt: doc.clientUpdatedAt,
});

export const progressRouter = Router();

// Progress belongs to the signed-in account; there is no public, code-addressed access.
progressRouter.use(requireUser);

progressRouter.get(
  '/me',
  wrap(async (_req, res) => {
    const userId = (res.locals.user as UserDoc)._id;
    const doc = await Progress.findOne({ userId });
    if (!doc) {
      res.status(404).json({ error: 'No progress saved yet' });
      return;
    }
    res.json(toPayload(doc));
  }),
);

// Last-write-wins on the client's timestamp; an older write gets 409 with the newer server copy.
progressRouter.put(
  '/me',
  wrap(async (req, res) => {
    const parsed = parseProgress(req.body);
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    const { checked, counts, choices, updatedAt } = parsed.value;
    const userId = (res.locals.user as UserDoc)._id;

    const existing = await Progress.findOne({ userId });
    if (existing && existing.clientUpdatedAt > updatedAt) {
      res.status(409).json({ error: 'Server copy is newer', progress: toPayload(existing) });
      return;
    }

    const doc = await Progress.findOneAndUpdate(
      { userId },
      { $set: { checked, counts, choices, clientUpdatedAt: updatedAt } },
      { new: true, upsert: true, runValidators: true },
    );
    if (!doc) throw new Error('Upsert returned no document');
    res.json(toPayload(doc));
  }),
);
