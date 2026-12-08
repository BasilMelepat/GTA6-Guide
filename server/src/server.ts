import { createApp } from './app.js';
import { connectDb } from './db.js';

const port = Number(process.env.PORT ?? 4000);

connectDb()
  .then(() => {
    createApp().listen(port, () => console.log(`[server] listening on :${port}`));
  })
  .catch((err: unknown) => {
    console.error('[server] failed to start', err);
    process.exit(1);
  });
