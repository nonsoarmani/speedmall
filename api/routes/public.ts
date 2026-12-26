import { Hono } from 'hono';
import type { AppEnv } from '../types';
import { PRODUCT_SELECT, clientIp, fail, iso, nowSec, rateLimit, sellerIsPaid, toProduct, type ProductRow } from '../lib/util';
import { WORLDS } from '../../src/lib/worlds';

export const pub = new Hono<AppEnv>();

pub.get('/products', async (c) => {
  const world = c.req.query('world') ?? 'grocery';
  if (!WORLDS.some((w) => w.id === world)) return c.json({ products: [] });
  const { results } = await c.env.DB.prepare(
    `SELECT ${PRODUCT_SELECT} FROM products p JOIN users u ON u.id = p.seller_id
      WHERE p.world = ?1 AND p.is_active = 1 AND ${sellerIsPaid(c.env)}
      ORDER BY p.created_at DESC LIMIT 200`,
  )
    .bind(world)
    .all<ProductRow>();
  c.header('Cache-Control', 'public, max-age=20');
  return c.json({ products: results.map(toProduct) });
});

pub.get('/products/:id', async (c) => {
  const row = await c.env.DB.prepare(
    `SELECT ${PRODUCT_SELECT} FROM products p JOIN users u ON u.id = p.seller_id WHERE p.id = ?1 AND ${sellerIsPaid(c.env)}`,
  )
    .bind(c.req.param('id'))
    .first<ProductRow>();
  if (!row) return fail(c, 404, 'This product is no longer on the shelf.');
  return c.json({ product: toProduct(row) });
});

pub.get('/sellers/:id', async (c) => {
  const id = c.req.param('id');
  const seller = await c.env.DB.prepare(
    `SELECT id, display_name, avatar, city, seller_verified, created_at FROM users WHERE id = ?1 AND role = 'seller'`,
  )
    .bind(id)
    .first<{ id: string; display_name: string; avatar: string; city: string | null; seller_verified: number; created_at: number }>();
  if (!seller) return fail(c, 404, 'This seller could not be found.');

  const [prods, stats] = await Promise.all([
    c.env.DB.prepare(
      `SELECT ${PRODUCT_SELECT} FROM products p JOIN users u ON u.id = p.seller_id
        WHERE p.seller_id = ?1 AND p.is_active = 1 AND ${sellerIsPaid(c.env)} ORDER BY p.created_at DESC`,
    )
      .bind(id)
      .all<ProductRow>(),
    c.env.DB.prepare(
      `SELECT COALESCE(SUM(e.type = 'view'), 0) AS views, COALESCE(SUM(e.type = 'click'), 0) AS clicks,
              COALESCE(SUM(e.type = 'whatsapp'), 0) AS chats
         FROM products p LEFT JOIN events e ON e.product_id = p.id WHERE p.seller_id = ?1`,
    )
      .bind(id)
      .first<{ views: number; clicks: number; chats: number }>(),
  ]);
  return c.json({
    seller: { ...seller, seller_verified: !!seller.seller_verified, created_at: iso(seller.created_at) },
    products: prods.results.map(toProduct),
    stats: stats ?? { views: 0, clicks: 0, chats: 0 },
  });
});

/** Views and clicks. De-duplicated per browser session; a seller's own visits are ignored. */
pub.post('/events', async (c) => {
  const b = (await c.req.json().catch(() => null)) as { productId?: unknown; type?: unknown; sessionKey?: unknown } | null;
  const type = b?.type;
  const key = b?.sessionKey;
  if (typeof b?.productId !== 'string' || (type !== 'view' && type !== 'click') || typeof key !== 'string' || key.length < 8 || key.length > 64) {
    return fail(c, 400, 'Invalid event.');
  }
  if (!(await rateLimit(c.env.DB, `events:${clientIp(c)}`, 120, 60))) return c.body(null, 204);

  const product = await c.env.DB.prepare(
    `SELECT p.seller_id FROM products p WHERE p.id = ?1 AND p.is_active = 1 AND ${sellerIsPaid(c.env)}`,
  )
    .bind(b.productId)
    .first<{ seller_id: string }>();
  if (!product || product.seller_id === c.get('user')?.id) return c.body(null, 204);

  const window = type === 'view' ? 3600 : 300;
  const dupe = await c.env.DB.prepare(
    'SELECT 1 FROM events WHERE product_id = ?1 AND type = ?2 AND session_key = ?3 AND created_at > ?4 LIMIT 1',
  )
    .bind(b.productId, type, key, nowSec() - window)
    .first();
  if (!dupe) {
    await c.env.DB.prepare('INSERT INTO events (product_id, type, user_id, session_key) VALUES (?1, ?2, ?3, ?4)')
      .bind(b.productId, type, c.get('user')?.id ?? null, key)
      .run();
  }
  return c.body(null, 204);
});

/** The only way to get a seller's WhatsApp number: signed in, rate limited, logged. */
pub.post('/products/:id/contact', async (c) => {
  const user = c.get('user');
  if (!user) return fail(c, 401, 'sign in required');
  const b = (await c.req.json().catch(() => null)) as { sessionKey?: unknown } | null;
  const key = typeof b?.sessionKey === 'string' && b.sessionKey.length >= 8 && b.sessionKey.length <= 64 ? b.sessionKey : null;
  if (!key) return fail(c, 400, 'Invalid request.');
  if (!(await rateLimit(c.env.DB, `contact:${user.id}`, 30, 3600))) return fail(c, 429, 'too many contacts');

  const r = await c.env.DB.prepare(
    `SELECT sc.whatsapp_number, p.title, p.price, p.seller_id, u.display_name AS seller_name, u.city AS seller_city, u.seller_verified
       FROM products p
       JOIN seller_contacts sc ON sc.seller_id = p.seller_id
       JOIN users u ON u.id = p.seller_id
      WHERE p.id = ?1 AND p.is_active = 1 AND ${sellerIsPaid(c.env)}`,
  )
    .bind(c.req.param('id'))
    .first<{ whatsapp_number: string; title: string; price: number; seller_id: string; seller_name: string; seller_city: string | null; seller_verified: number }>();
  if (!r) return fail(c, 404, 'listing unavailable');
  if (r.seller_id === user.id) return fail(c, 400, 'this is your own listing');

  await c.env.DB.prepare(`INSERT INTO events (product_id, type, user_id, session_key) VALUES (?1, 'whatsapp', ?2, ?3)`)
    .bind(c.req.param('id'), user.id, key)
    .run();
  return c.json({
    whatsapp_number: r.whatsapp_number,
    title: r.title,
    price: r.price,
    seller_name: r.seller_name,
    seller_city: r.seller_city,
    seller_verified: !!r.seller_verified,
  });
});
