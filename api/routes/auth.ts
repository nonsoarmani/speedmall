import { Hono, type Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { AppEnv, UserRow } from '../types';
import { DUMMY_HASH, hashPassword, randomToken, sha256Hex, verifyPassword } from '../lib/crypto';
import { clientIp, fail, nowSec, publicUser, rateLimit } from '../lib/util';
import { POLICY_VERSION } from '../../src/lib/site';

export const COOKIE = 'sm_session';
const SESSION_DAYS = 30;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function startSession(c: Context<AppEnv>, userId: string) {
  const token = randomToken();
  const id = await sha256Hex(token);
  await c.env.DB.prepare('INSERT INTO sessions (id, user_id, expires_at) VALUES (?1, ?2, ?3)')
    .bind(id, userId, nowSec() + SESSION_DAYS * 86400)
    .run();
  setCookie(c, COOKIE, token, {
    httpOnly: true,
    secure: new URL(c.req.url).protocol === 'https:',
    sameSite: 'Lax',
    path: '/',
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function userForToken(db: D1Database, token: string): Promise<UserRow | null> {
  const id = await sha256Hex(token);
  return db
    .prepare(`SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ?1 AND s.expires_at > unixepoch()`)
    .bind(id)
    .first<UserRow>();
}

export const auth = new Hono<AppEnv>();

auth.post('/signup', async (c) => {
  if (!(await rateLimit(c.env.DB, `signup:${clientIp(c)}`, 10, 3600))) return fail(c, 429, 'Too many sign-ups from this network. Try again later.');
  const body = (await c.req.json().catch(() => null)) as { email?: unknown; password?: unknown; accepted_terms?: unknown } | null;
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (body?.accepted_terms !== true) return fail(c, 400, 'Please accept the Terms and Privacy Policy to continue.');
  if (!EMAIL_RE.test(email) || email.length > 254) return fail(c, 400, 'Enter a valid email address.');
  if (password.length < 8 || password.length > 128) return fail(c, 400, 'Password must be 8 to 128 characters.');

  const id = crypto.randomUUID();
  try {
    await c.env.DB.prepare('INSERT INTO users (id, email, password_hash, terms_version, terms_accepted_at) VALUES (?1, ?2, ?3, ?4, unixepoch())')
      .bind(id, email, await hashPassword(password), POLICY_VERSION)
      .run();
  } catch (e) {
    if (String(e).includes('UNIQUE')) return fail(c, 409, 'An account with this email already exists. Try signing in.');
    throw e;
  }
  await startSession(c, id);
  const user = await c.env.DB.prepare('SELECT * FROM users WHERE id = ?1').bind(id).first<UserRow>();
  return c.json({ user: publicUser(user!) }, 201);
});

auth.post('/login', async (c) => {
  const body = (await c.req.json().catch(() => null)) as { email?: unknown; password?: unknown } | null;
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password.slice(0, 128) : '';
  if (!email || !password) return fail(c, 400, 'Enter your email and password.');
  const okIp = await rateLimit(c.env.DB, `login-ip:${clientIp(c)}`, 30, 900);
  const okEmail = await rateLimit(c.env.DB, `login-email:${email}`, 10, 900);
  if (!okIp || !okEmail) return fail(c, 429, 'Too many attempts. Wait a few minutes and try again.');

  const user = await c.env.DB.prepare('SELECT * FROM users WHERE email = ?1').bind(email).first<UserRow>();
  const valid = await verifyPassword(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !valid) return fail(c, 401, 'Wrong email or password.');
  await startSession(c, user.id);
  return c.json({ user: publicUser(user) });
});

auth.post('/logout', async (c) => {
  const token = getCookie(c, COOKIE);
  if (token) await c.env.DB.prepare('DELETE FROM sessions WHERE id = ?1').bind(await sha256Hex(token)).run();
  deleteCookie(c, COOKIE, { path: '/' });
  return c.json({ ok: true });
});
