import { Hono } from 'hono';
import type { AppEnv, UserRow } from '../types';
import { LISTING_FEE_NAIRA, fail, iso, nowSec, rateLimit } from '../lib/util';
import { normalizeNigerianNumber } from '../../src/lib/whatsapp';

export const seller = new Hono<AppEnv>();

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const MAX_PRODUCTS = 100;

type SubRow = { status: string; paid_until: number; paystack_subscription_code: string | null };

/** none | active | ending | problem — what the seller dashboard should show. */
export function billingState(sub: SubRow | null) {
  const paid = !!sub && sub.paid_until > nowSec();
  let state: 'none' | 'active' | 'ending' | 'problem' = 'none';
  if (sub) {
    if (paid) state = sub.status === 'non-renewing' || sub.status === 'cancelled' ? 'ending' : 'active';
    else if (sub.paystack_subscription_code && sub.status !== 'cancelled') state = 'problem';
  }
  return { state, paid, paid_until: sub ? iso(sub.paid_until || null) : null, can_manage: !!sub?.paystack_subscription_code, complimentary: !!sub && !sub.paystack_subscription_code && paid };
}

seller.use('*', async (c, next) => {
  const user = c.get('user');
  if (!user) return fail(c, 401, 'Please sign in first.');
  if (user.role !== 'seller') return fail(c, 403, 'This is for seller accounts.');
  await next();
});

const me = (c: { get: (k: 'user') => UserRow | null }) => c.get('user') as UserRow;

seller.get('/dashboard', async (c) => {
  const user = me(c);
  const db = c.env.DB;
  const [products, counts, contact, sub] = await Promise.all([
    db.prepare('SELECT id, title, description, category, world, price, original_price, image_url, stock, is_active, created_at FROM products WHERE seller_id = ?1 ORDER BY created_at DESC').bind(user.id).all(),
    db.prepare(`SELECT e.product_id AS pid, e.type AS etype, COUNT(*) AS total FROM events e JOIN products p ON p.id = e.product_id WHERE p.seller_id = ?1 GROUP BY e.product_id, e.type`).bind(user.id).all(),
    db.prepare('SELECT whatsapp_number FROM seller_contacts WHERE seller_id = ?1').bind(user.id).first<{ whatsapp_number: string }>(),
    db.prepare('SELECT status, paid_until, paystack_subscription_code FROM subscriptions WHERE seller_id = ?1').bind(user.id).first<SubRow>(),
  ]);
  const required = c.env.REQUIRE_SUBSCRIPTION !== 'false';
  return c.json({
    products: (products.results as Record<string, unknown>[]).map((p) => ({ ...p, is_active: !!p.is_active, created_at: iso(p.created_at as number) })),
    counts: counts.results,
    whatsapp_number: contact?.whatsapp_number ?? null,
    seller_verified: !!user.seller_verified,
    billing: { ...billingState(sub), required, price: LISTING_FEE_NAIRA },
  });
});

seller.put('/whatsapp', async (c) => {
  const user = me(c);
  const b = (await c.req.json().catch(() => null)) as { number?: unknown } | null;
  const n = typeof b?.number === 'string' ? normalizeNigerianNumber(b.number) : null;
  if (!n) return fail(c, 400, 'Enter a valid Nigerian mobile number, e.g. 0801 234 5678.');
  await c.env.DB.prepare(
    `INSERT INTO seller_contacts (seller_id, whatsapp_number) VALUES (?1, ?2)
     ON CONFLICT(seller_id) DO UPDATE SET whatsapp_number = excluded.whatsapp_number, updated_at = unixepoch()`,
  )
    .bind(user.id, n)
    .run();
  return c.json({ whatsapp_number: n });
});

function looksLikeImage(b: Uint8Array): boolean {
  const jpeg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  const png = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  const webp = b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50;
  return jpeg || png || webp;
}

seller.post('/images', async (c) => {
  const user = me(c);
  if (!(await rateLimit(c.env.DB, `upload:${user.id}`, 40, 3600))) return fail(c, 429, 'Too many uploads. Try again later.');
  const declared = parseInt(c.req.header('Content-Length') ?? '0', 10);
  if (declared > MAX_IMAGE_BYTES) return fail(c, 413, 'Photo is too large (2 MB max).');
  const buf = await c.req.arrayBuffer();
  if (buf.byteLength === 0 || buf.byteLength > MAX_IMAGE_BYTES) return fail(c, 413, 'Photo is too large (2 MB max).');
  if (!looksLikeImage(new Uint8Array(buf, 0, Math.min(16, buf.byteLength)))) return fail(c, 400, 'That file is not a JPEG, PNG or WebP image.');
  const key = `${user.id}/${crypto.randomUUID()}.jpg`;
  const type = c.req.header('Content-Type')?.startsWith('image/') ? c.req.header('Content-Type')! : 'image/jpeg';
  await c.env.IMAGES.put(key, buf, { httpMetadata: { contentType: type, cacheControl: 'public, max-age=31536000, immutable' } });
  return c.json({ url: `/api/images/${key}` });
});

seller.post('/products', async (c) => {
  const user = me(c);
  const b = (await c.req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return fail(c, 400, 'Invalid request.');
  const title = typeof b.title === 'string' ? b.title.trim() : '';
  const description = typeof b.description === 'string' ? b.description.trim() : '';
  const price = Number(b.price);
  const original = Number(b.original_price);
  const stock = Math.floor(Number(b.stock ?? 0));
  const image = typeof b.image_url === 'string' ? b.image_url : '';
  if (title.length < 1 || title.length > 80) return fail(c, 400, 'Title must be 1 to 80 characters.');
  if (description.length > 300) return fail(c, 400, 'Description is too long (300 characters max).');
  if (!Number.isInteger(price) || !Number.isInteger(original) || price <= 0 || original < price || original > 1_000_000_000) {
    return fail(c, 400, 'Check the prices. The usual price must be at least the sale price.');
  }
  if (!Number.isFinite(stock) || stock < 0 || stock > 100000) return fail(c, 400, 'Check the number available.');
  if (!image.startsWith(`/api/images/${user.id}/`)) return fail(c, 400, 'Add a photo of the item.');

  const contact = await c.env.DB.prepare('SELECT 1 FROM seller_contacts WHERE seller_id = ?1').bind(user.id).first();
  if (!contact) return fail(c, 400, 'Add your WhatsApp number first.');
  const count = await c.env.DB.prepare('SELECT COUNT(*) AS n FROM products WHERE seller_id = ?1').bind(user.id).first<{ n: number }>();
  if ((count?.n ?? 0) >= MAX_PRODUCTS) return fail(c, 400, `You can list up to ${MAX_PRODUCTS} products.`);

  const id = crypto.randomUUID();
  await c.env.DB.prepare(
    `INSERT INTO products (id, seller_id, title, description, category, world, price, original_price, image_url, stock)
     VALUES (?1, ?2, ?3, ?4, 'groceries', 'grocery', ?5, ?6, ?7, ?8)`,
  )
    .bind(id, user.id, title, description, price, original, image, stock)
    .run();
  return c.json({ id }, 201);
});

seller.patch('/products/:id', async (c) => {
  const user = me(c);
  const b = (await c.req.json().catch(() => null)) as { is_active?: unknown } | null;
  if (typeof b?.is_active !== 'boolean') return fail(c, 400, 'Invalid request.');
  const r = await c.env.DB.prepare('UPDATE products SET is_active = ?1 WHERE id = ?2 AND seller_id = ?3')
    .bind(b.is_active ? 1 : 0, c.req.param('id'), user.id)
    .run();
  if (!r.meta.changes) return fail(c, 404, 'Listing not found.');
  return c.json({ ok: true });
});

seller.delete('/products/:id', async (c) => {
  const user = me(c);
  const row = await c.env.DB.prepare('SELECT image_url FROM products WHERE id = ?1 AND seller_id = ?2')
    .bind(c.req.param('id'), user.id)
    .first<{ image_url: string | null }>();
  if (!row) return fail(c, 404, 'Listing not found.');
  await c.env.DB.prepare('DELETE FROM products WHERE id = ?1 AND seller_id = ?2').bind(c.req.param('id'), user.id).run();
  if (row.image_url?.startsWith('/api/images/')) await c.env.IMAGES.delete(row.image_url.replace('/api/images/', ''));
  return c.json({ ok: true });
});
