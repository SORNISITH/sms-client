import { Hono } from 'hono';
import { streamSSE } from 'hono/streaming';
import { serveStatic } from 'hono/bun';
import { existsSync } from 'node:fs';
import { z } from 'zod';
import { CreaterStore } from './store';

const port = Number(process.env.PORT ?? 3000);
const store = new CreaterStore();

const requestNumberSchema = z.object({
  service: z.string().min(1).max(20),
  country: z.string().min(2).max(4),
});

// Background loop for mock SMS delivery, TTL expiry, and real provider polling.
void store.refreshLiveBalance();
setInterval(() => {
  void store.tick();
}, 2000);

const app = new Hono();

app.onError((err, c) => {
  const message = err instanceof Error ? err.message : 'Unexpected server error.';
  return c.json({ error: message }, 400);
});

app.get('/api/state', (c) => {
  return c.json(store.getState());
});

app.get('/api/stream', (c) => {
  return streamSSE(c, async (stream) => {
    let alive = true;
    const sendState = async () => {
      if (!alive) return;
      await stream.writeSSE({
        event: 'state',
        data: JSON.stringify(store.getState()),
      });
    };

    const unsubscribe = store.subscribe(() => {
      void sendState();
    });

    stream.onAbort(() => {
      alive = false;
      unsubscribe();
    });

    await sendState();
    while (alive) {
      await stream.sleep(2000);
      await sendState();
    }
  });
});

app.post('/api/numbers', async (c) => {
  const body = await c.req.json();
  const parsed = requestNumberSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Select a valid service and country.' }, 400);
  }
  const number = await store.requestNumber(parsed.data.service, parsed.data.country);
  return c.json({ number, state: store.getState() }, 201);
});

app.post('/api/numbers/:id/simulate', (c) => {
  const msg = store.deliverMockSms(c.req.param('id'));
  return c.json({ message: msg, state: store.getState() });
});

app.post('/api/numbers/:id/cancel', async (c) => {
  const number = await store.cancelNumber(c.req.param('id'));
  return c.json({ number, state: store.getState() });
});

app.post('/api/numbers/:id/done', async (c) => {
  const number = await store.completeNumber(c.req.param('id'));
  return c.json({ number, state: store.getState() });
});

app.delete('/api/numbers/:id', (c) => {
  store.deleteRecord(c.req.param('id'));
  return c.json({ state: store.getState() });
});

app.get('/api/settings', (c) => {
  const s = store.getState();
  return c.json({ settings: s.settings, meta: s.settingsMeta });
});

app.put('/api/settings', async (c) => {
  const body = await c.req.json();
  const settings = store.updateSettings(body);
  return c.json({ settings, state: store.getState() });
});

app.post('/api/reset', (c) => {
  store.resetHistory();
  return c.json({ state: store.getState() });
});

app.get('/api/export', (c) => {
  const csv = store.exportCsv();
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="creater-history.csv"',
    },
  });
});

// Serve built frontend when dist/ exists.
if (existsSync('dist')) {
  app.use('/assets/*', serveStatic({ root: './dist' }));
  app.use('/favicon.ico', serveStatic({ root: './dist' }));
  app.get('*', (c) => {
    if (c.req.path.startsWith('/api/')) {
      return c.json({ error: 'Not found.' }, 404);
    }
    return c.html(Bun.file('dist/index.html').text());
  });
} else {
  app.get('/', (c) =>
    c.text('creater API is running. Run `bun run build` or `bun run dev:web` for the UI.', 200)
  );
}

export default {
  port,
  fetch: app.fetch,
};

console.log(`creater server listening on http://localhost:${port}`);
