import type { Context } from 'hono';
import type { AppEnv, Env, UserRow } from '../types';

export const nowSec = () => Math.floor(Date.now() / 1000);
export const iso = (sec: number | null | undefined) => (sec ? new Date(sec * 1000).toISOString() : null);

export const LISTING_FEE_NAIRA = 2500;
export const LISTING_FEE_KOBO = LISTING_FEE_NAIRA * 100;
/** Paystack bills monthly on the same calendar day, so we allow a little slack past 31 days. */
export const PAID_PERIOD_SEC = 32 * 86400;

export function publicUser(u: UserRow) {
  let interests: string[] = [];
  try {
    interests = JSON.parse(u.interests);
  } catch {
    /* keep [] */
  }
  return {
    id: u.id,
    email: u.email,
    role: u.role,
    display_name: u.display_name,
    avatar: u.avatar,
    gender: u.gender,
    interests,
    city: u.city,
    assigned_world: u.assigned_world,
    is_admin: !!u.is_admin,
    seller_verified: !!u.seller_verified,
    onboarded: !!u.assigned_world,
    created_at: iso(u.created_at),
  };
}

export const fail = (c: Context, status: 400 | 401 | 402 | 403 | 404 | 409 | 413 | 429 | 500 | 502, error: string) =>
  c.json({ error }, status);

export function requireUser(c: Context<AppEnv>): UserRow | null {
  return c.get('user');
}

/** SQL fragment: is this seller's listing fee paid? (alias `p` = products) */
export const sellerIsPaid = (env: Env) =>
  env.REQUIRE_SUBSCRIPTION === 'false'
    ? '1=1'
    : 'EXISTS (SELECT 1 FROM subscriptions s WHERE s.seller_id = p.seller_id AND s.paid_until > unixepoch())';

/** Fixed-window rate limiter backed by D1. Returns true while under the limit. */
export async function rateLimit(db: D1Database, key: string, limit: number, windowSec: number): Promise<boolean> {
  const window = Math.floor(nowSec() / windowSec);
  const row = await db
    .prepare(
      `INSERT INTO rate_limits (key, window, count, expires_at) VALUES (?1, ?2, 1, ?3)
       ON CONFLICT(key, window) DO UPDATE SET count = count + 1
       RETURNING count`,
    )
    .bind(key, window, (window + 2) * windowSec)
    .first<{ count: number }>();
  return (row?.count ?? 1) <= limit;
}

export const clientIp = (c: Context) => c.req.header('CF-Connecting-IP') ?? 'unknown';

export const EVENT_RETENTION_SEC = 365 * 86400;

/** Housekeeping, run on roughly 1% of requests (Pages Functions have no cron). */
export async function purge(db: D1Database) {
  const t = nowSec();
  await db.batch([
    db.prepare('DELETE FROM events WHERE created_at < ?1').bind(t - EVENT_RETENTION_SEC),
    db.prepare('DELETE FROM sessions WHERE expires_at < ?1').bind(t),
    db.prepare('DELETE FROM rate_limits WHERE expires_at < ?1').bind(t),
  ]);
}

export type ProductRow = {
  id: string; seller_id: string; title: string; description: string; category: string; world: string;
  price: number; original_price: number; image_url: string | null; stock: number; is_active: number;
  created_at: number; s_name: string; s_avatar: string; s_city: string | null; s_verified: number;
};

export const PRODUCT_SELECT = `p.id, p.seller_id, p.title, p.description, p.category, p.world, p.price, p.original_price,
  p.image_url, p.stock, p.is_active, p.created_at,
  u.display_name AS s_name, u.avatar AS s_avatar, u.city AS s_city, u.seller_verified AS s_verified`;

export function toProduct(r: ProductRow) {
  return {
    id: r.id, seller_id: r.seller_id, title: r.title, description: r.description, category: r.category,
    world: r.world, price: r.price, original_price: r.original_price, image_url: r.image_url, stock: r.stock,
    is_active: !!r.is_active, created_at: iso(r.created_at),
    seller: { display_name: r.s_name, avatar: r.s_avatar, city: r.s_city, seller_verified: !!r.s_verified },
  };
}
