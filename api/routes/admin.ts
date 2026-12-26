import { Hono } from 'hono';
import type { AppEnv } from '../types';
import { PRODUCT_SELECT, fail, iso, nowSec, toProduct, type ProductRow } from '../lib/util';

export const admin = new Hono<AppEnv>();

admin.use('*', async (c, next) => {
  const user = c.get('user');
  if (!user?.is_admin) return fail(c, 403, 'Admins only.');
  await next();
});

admin.get('/overview', async (c) => {
  const db = c.env.DB;
  const count = async (sql: string) => (await db.prepare(sql).first<{ n: number }>())?.n ?? 0;
  const [views, chats, sellers, products, paying, sellerRows, productRows] = await Promise.all([
    count(`SELECT COUNT(*) AS n FROM events WHERE type = 'view'`),
    count(`SELECT COUNT(*) AS n FROM events WHERE type = 'whatsapp'`),
    count(`SELECT COUNT(*) AS n FROM users WHERE role = 'seller'`),
    count('SELECT COUNT(*) AS n FROM products'),
    count('SELECT COUNT(*) AS n FROM subscriptions WHERE paid_until > unixepoch()'),
    db.prepare(
      `SELECT u.id, u.display_name, u.city, u.seller_verified, u.created_at, COALESCE(s.paid_until, 0) AS paid_until,
              s.paystack_subscription_code AS sub_code
         FROM users u LEFT JOIN subscriptions s ON s.seller_id = u.id WHERE u.role = 'seller' ORDER BY u.created_at DESC LIMIT 100`,
    ).all<{ id: string; display_name: string; city: string | null; seller_verified: number; created_at: number; paid_until: number; sub_code: string | null }>(),
    db.prepare(`SELECT ${PRODUCT_SELECT} FROM products p JOIN users u ON u.id = p.seller_id ORDER BY p.created_at DESC LIMIT 30`).all<ProductRow>(),
  ]);
  return c.json({
    totals: { views, chats, sellers, products, paying },
    sellers: sellerRows.results.map((s) => ({
      id: s.id, display_name: s.display_name, city: s.city, seller_verified: !!s.seller_verified,
      created_at: iso(s.created_at), paid_until: iso(s.paid_until || null), paid: s.paid_until > nowSec(), complimentary: s.paid_until > nowSec() && !s.sub_code,
    })),
    products: productRows.results.map(toProduct),
  });
});

admin.post('/sellers/:id/verify', async (c) => {
  const b = (await c.req.json().catch(() => null)) as { verified?: unknown } | null;
  if (typeof b?.verified !== 'boolean') return fail(c, 400, 'Invalid request.');
  const r = await c.env.DB.prepare(`UPDATE users SET seller_verified = ?1 WHERE id = ?2 AND role = 'seller'`).bind(b.verified ? 1 : 0, c.req.param('id')).run();
  return r.meta.changes ? c.json({ ok: true }) : fail(c, 404, 'Seller not found.');
});

/** Give a seller free listing days (launch offers, support goodwill). */
admin.post('/sellers/:id/comp', async (c) => {
  const b = (await c.req.json().catch(() => null)) as { days?: unknown } | null;
  const days = Number(b?.days);
  if (!Number.isInteger(days) || days < 1 || days > 365) return fail(c, 400, 'Days must be 1 to 365.');
  const seller = await c.env.DB.prepare(`SELECT id FROM users WHERE id = ?1 AND role = 'seller'`).bind(c.req.param('id')).first();
  if (!seller) return fail(c, 404, 'Seller not found.');
  await c.env.DB.prepare(
    `INSERT INTO subscriptions (seller_id, status, paid_until) VALUES (?1, 'active', ?2)
     ON CONFLICT(seller_id) DO UPDATE SET paid_until = MAX(subscriptions.paid_until, unixepoch()) + ?3, updated_at = unixepoch()`,
  ).bind(c.req.param('id'), nowSec() + days * 86400, days * 86400).run();
  return c.json({ ok: true });
});

admin.delete('/products/:id', async (c) => {
  const row = await c.env.DB.prepare('SELECT image_url FROM products WHERE id = ?1').bind(c.req.param('id')).first<{ image_url: string | null }>();
  if (!row) return fail(c, 404, 'Listing not found.');
  await c.env.DB.prepare('DELETE FROM products WHERE id = ?1').bind(c.req.param('id')).run();
  if (row.image_url?.startsWith('/api/images/')) await c.env.IMAGES.delete(row.image_url.replace('/api/images/', ''));
  return c.json({ ok: true });
});
