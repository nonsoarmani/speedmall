import { Hono } from 'hono';
import { getCookie } from 'hono/cookie';
import type { AppEnv } from './types';
import { auth, COOKIE, userForToken } from './routes/auth';
import { me } from './routes/me';
import { pub } from './routes/public';
import { seller } from './routes/seller';
import { billing, paystackWebhook } from './routes/billing';
import { admin } from './routes/admin';
import { fail, purge } from './lib/util';

const app = new Hono<AppEnv>();

app.use('/api/*', async (c, next) => {
  // CSRF: browsers always send Origin on cross-site POSTs. Paystack's webhook is signed instead.
  const m = c.req.method;
  if (m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS' && c.req.path !== '/api/paystack/webhook') {
    const origin = c.req.header('Origin');
    const same = origin ? origin === new URL(c.req.url).origin : ['same-origin', 'none'].includes(c.req.header('Sec-Fetch-Site') ?? '');
    if (!same) return fail(c, 403, 'Request blocked.');
  }
  const token = getCookie(c, COOKIE);
  c.set('user', token ? await userForToken(c.env.DB, token) : null);
  await next();
  if (!c.res.headers.has('Cache-Control')) c.res.headers.set('Cache-Control', 'no-store');
  if (Math.random() < 0.01) {
    try {
      c.executionCtx.waitUntil(purge(c.env.DB));
    } catch {
      /* no execution context outside Workers */
    }
  }
});

app.route('/api/auth', auth);
app.route('/api/me', me);
app.route('/api/seller', seller);
app.route('/api/billing', billing);
app.route('/api/admin', admin);
app.post('/api/paystack/webhook', paystackWebhook);
app.route('/api', pub);

app.get('/api/images/:uid/:file', async (c) => {
  const key = `${c.req.param('uid')}/${c.req.param('file')}`;
  if (!/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.jpg$/.test(key)) return c.notFound();
  const obj = await c.env.IMAGES.get(key);
  if (!obj) return c.notFound();
  return new Response(obj.body, {
    headers: {
      'Content-Type': obj.httpMetadata?.contentType ?? 'image/jpeg',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
});

app.notFound((c) => c.json({ error: 'Not found.' }, 404));
app.onError((err, c) => {
  console.error(err);
  return c.json({ error: 'Something went wrong. Please try again.' }, 500);
});

export default app;
