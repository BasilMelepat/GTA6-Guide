import { Router, type Request, type Response, type NextFunction } from 'express';
import { Progress } from '../models/Progress.js';
import { PROFILE_ID_RE, parseProgress } from '../validation.js';

type Handler = (req: Request, res: Response) => Promise<void>;
const wrap = (fn: Handler) => (req: Request, res: Response, next: NextFunction) => fn(req, res).catch(next);

const toPayload = (doc: InstanceType<typeof Progress>) => ({
  profileId: doc.profileId,
  checked: doc.checked,
  counts: Object.fromEntries(doc.counts ?? new Map()),
  choices: Object.fromEntries(doc.choices ?? new Map()),
  updatedAt: doc.clientUpdatedAt,
});

export const progressRouter = Router();

progressRouter.param('profileId', (req, res, next, id: string) => {
  if (!PROFILE_ID_RE.test(id)) {
    res.status(400).json({ error: 'Invalid sync code' });
    return;
  }
  next();
});

progressRouter.get(
  '/:profileId',
  wrap(async (req, res) => {
    const doc = await Progress.findOne({ profileId: req.params.profileId });
    if (!doc) {
      res.status(404).json({ error: 'No progress saved for this code' });
      return;
    }
    res.json(toPayload(doc));
  }),
);

// Last-write-wins on the client's timestamp; an older write gets 409 with the newer server copy.
progressRouter.put(
  '/:profileId',
  wrap(async (req, res) => {
    const parsed = parseProgress(req.body);
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    const { checked, counts, choices, updatedAt } = parsed.value;
    const profileId = req.params.profileId;

    const existing = await Progress.findOne({ profileId });
    if (existing && existing.clientUpdatedAt > updatedAt) {
      res.status(409).json({ error: 'Server copy is newer', progress: toPayload(existing) });
      return;
    }

    const doc = await Progress.findOneAndUpdate(
      { profileId },
      { $set: { checked, counts, choices, clientUpdatedAt: updatedAt } },
      { new: true, upsert: true, runValidators: true },
    );
    if (!doc) throw new Error('Upsert returned no document');
    res.json(toPayload(doc));
  }),
);
