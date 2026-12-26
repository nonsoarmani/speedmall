import { Hono } from 'hono';
import { deleteCookie } from 'hono/cookie';
import type { AppEnv, UserRow } from '../types';
import { verifyPassword } from '../lib/crypto';
import { cancelSubscription } from '../lib/paystack';
import { fail, iso, publicUser } from '../lib/util';
import { AVATARS, INTERESTS, worldForInterests } from '../../src/lib/worlds';
import { NG_CITIES } from '../../src/lib/cities';
import { normalizeNigerianNumber } from '../../src/lib/whatsapp';
import { COOKIE } from './auth';

export const me = new Hono<AppEnv>();

me.get('/', (c) => {
  const user = c.get('user');
  return c.json({ user: user ? publicUser(user) : null });
});

me.put('/profile', async (c) => {
  const user = c.get('user');
  if (!user) return fail(c, 401, 'Please sign in first.');
  const b = (await c.req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return fail(c, 400, 'Invalid request.');

  const name = typeof b.display_name === 'string' ? b.display_name.trim() : '';
  if (name.length < 1 || name.length > 40) return fail(c, 400, 'Your name must be 1 to 40 characters.');

  const avatar = typeof b.avatar === 'string' ? b.avatar : '';
  if (!AVATARS.some((a) => a.id === avatar) && avatar !== 'store') return fail(c, 400, 'Pick one of the avatars.');

  const city = typeof b.city === 'string' ? b.city : '';
  if (!NG_CITIES.includes(city)) return fail(c, 400, 'Pick your city from the list.');

  const interests = Array.isArray(b.interests) ? b.interests.filter((i): i is string => typeof i === 'string') : [];
  if (interests.length < 1 || interests.length > 4 || interests.some((i) => !INTERESTS.some((x) => x.id === i))) {
    return fail(c, 400, 'Pick between 1 and 4 interests.');
  }

  const wantedRole = b.role === 'seller' || b.role === 'shopper' ? b.role : user.role;
  if (user.role_locked && wantedRole !== user.role) return fail(c, 403, 'Your account type cannot be changed.');
  const role = user.role_locked ? user.role : wantedRole;

  const gender = role === 'seller' ? null : b.gender === 'male' || b.gender === 'female' ? b.gender : null;
  const world = worldForInterests(interests).id;

  let whatsapp: string | null = null;
  if (role === 'seller') {
    whatsapp = typeof b.whatsapp_number === 'string' ? normalizeNigerianNumber(b.whatsapp_number) : null;
    if (!whatsapp) {
      const existing = await c.env.DB.prepare('SELECT whatsapp_number FROM seller_contacts WHERE seller_id = ?1').bind(user.id).first();
      if (!existing) return fail(c, 400, 'Enter a valid Nigerian WhatsApp number.');
    }
  }

  const stmts = [
    c.env.DB.prepare(
      `UPDATE users SET display_name = ?1, avatar = ?2, city = ?3, interests = ?4, assigned_world = ?5,
              gender = ?6, role = ?7, role_locked = 1 WHERE id = ?8`,
    ).bind(name, avatar, city, JSON.stringify(interests), world, gender, role, user.id),
  ];
  if (role === 'seller' && whatsapp) {
    stmts.push(
      c.env.DB.prepare(
        `INSERT INTO seller_contacts (seller_id, whatsapp_number) VALUES (?1, ?2)
         ON CONFLICT(seller_id) DO UPDATE SET whatsapp_number = excluded.whatsapp_number, updated_at = unixepoch()`,
      ).bind(user.id, whatsapp),
    );
  }
  await c.env.DB.batch(stmts);
  const fresh = await c.env.DB.prepare('SELECT * FROM users WHERE id = ?1').bind(user.id).first<UserRow>();
  return c.json({ user: publicUser(fresh!) });
});

/** Everything we hold about the signed-in user, as a download (NDPA right of access / portability). */
me.get('/export', async (c) => {
  const user = c.get('user');
  if (!user) return fail(c, 401, 'Please sign in first.');
  const db = c.env.DB;
  const [contact, products, sub, events] = await Promise.all([
    db.prepare('SELECT whatsapp_number, updated_at FROM seller_contacts WHERE seller_id = ?1').bind(user.id).first(),
    db.prepare('SELECT id, title, description, category, world, price, original_price, image_url, stock, is_active, created_at FROM products WHERE seller_id = ?1').bind(user.id).all(),
    db.prepare('SELECT status, paid_until, last_reference, updated_at FROM subscriptions WHERE seller_id = ?1').bind(user.id).first(),
    db.prepare('SELECT product_id, type, created_at FROM events WHERE user_id = ?1 ORDER BY created_at DESC LIMIT 5000').bind(user.id).all(),
  ]);
  c.header('Content-Disposition', 'attachment; filename="speedmall-my-data.json"');
  return c.json({
    exported_at: iso(Math.floor(Date.now() / 1000)),
    account: { ...publicUser(user), terms_version: user.terms_version, terms_accepted_at: iso(user.terms_accepted_at) },
    seller_contact: contact,
    listings: products.results,
    listing_fee_subscription: sub,
    activity: events.results,
  });
});

/** Permanent account deletion (NDPA right to erasure). */
me.delete('/', async (c) => {
  const user = c.get('user');
  if (!user) return fail(c, 401, 'Please sign in first.');
  const b = (await c.req.json().catch(() => null)) as { password?: unknown } | null;
  const password = typeof b?.password === 'string' ? b.password : '';
  if (!(await verifyPassword(password, user.password_hash))) return fail(c, 403, 'Wrong password.');

  await cancelSubscription(c.env, user.id);
  const imgs = await c.env.DB.prepare(`SELECT image_url FROM products WHERE seller_id = ?1 AND image_url LIKE '/api/images/%'`)
    .bind(user.id)
    .all<{ image_url: string }>();
  const keys = imgs.results.map((r) => r.image_url.replace('/api/images/', ''));
  if (keys.length) await c.env.IMAGES.delete(keys);
  // Cascades remove sessions, contact, products (and their events) and the subscription row.
  // Events from this user on other sellers' products stay, anonymised (user_id set to NULL).
  await c.env.DB.prepare('DELETE FROM users WHERE id = ?1').bind(user.id).run();
  deleteCookie(c, COOKIE, { path: '/' });
  return c.json({ ok: true });
});
