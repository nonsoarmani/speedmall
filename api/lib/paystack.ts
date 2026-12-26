import type { Env } from '../types';
import { LISTING_FEE_KOBO, PAID_PERIOD_SEC, nowSec } from './util';

export type PaystackResponse<T> = { status: boolean; message: string; data: T };

export async function paystack<T>(env: Env, path: string, init: RequestInit = {}): Promise<PaystackResponse<T>> {
  if (!env.PAYSTACK_SECRET_KEY) throw new Error('Billing is not configured yet.');
  const res = await fetch(`${env.PAYSTACK_API_BASE ?? 'https://api.paystack.co'}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) },
  });
  const body = (await res.json().catch(() => null)) as PaystackResponse<T> | null;
  if (!res.ok || !body?.status) throw new Error(body?.message ?? `Paystack error ${res.status}`);
  return body;
}

/** Record a successful listing-fee charge. Safe to call twice for the same payment. */
export async function applyCharge(
  env: Env,
  p: { sellerId: string; customerCode?: string | null; reference: string; paidAtSec?: number },
) {
  const until = (p.paidAtSec ?? nowSec()) + PAID_PERIOD_SEC;
  await env.DB.prepare(
    `INSERT INTO subscriptions (seller_id, status, paid_until, paystack_customer_code, last_reference, updated_at)
     VALUES (?1, 'active', ?2, ?3, ?4, unixepoch())
     ON CONFLICT(seller_id) DO UPDATE SET
       paid_until = MAX(subscriptions.paid_until, excluded.paid_until),
       status = CASE WHEN subscriptions.status IN ('cancelled','attention') THEN 'active' ELSE subscriptions.status END,
       paystack_customer_code = COALESCE(excluded.paystack_customer_code, subscriptions.paystack_customer_code),
       last_reference = excluded.last_reference,
       updated_at = unixepoch()`,
  )
    .bind(p.sellerId, until, p.customerCode ?? null, p.reference)
    .run();
}

export const isListingFeeAmount = (kobo: unknown, currency: unknown) =>
  typeof kobo === 'number' && kobo >= LISTING_FEE_KOBO && (currency === undefined || currency === 'NGN');

/** Find which seller a Paystack payment belongs to. */
export async function resolveSeller(
  env: Env,
  p: { metaSellerId?: unknown; customerCode?: string | null; email?: string | null },
): Promise<string | null> {
  if (typeof p.metaSellerId === 'string') {
    const r = await env.DB.prepare(`SELECT id FROM users WHERE id = ?1 AND role = 'seller'`).bind(p.metaSellerId).first<{ id: string }>();
    if (r) return r.id;
  }
  if (p.customerCode) {
    const r = await env.DB.prepare('SELECT seller_id FROM subscriptions WHERE paystack_customer_code = ?1').bind(p.customerCode).first<{ seller_id: string }>();
    if (r) return r.seller_id;
  }
  if (p.email) {
    const r = await env.DB.prepare(`SELECT id FROM users WHERE email = ?1 AND role = 'seller'`).bind(p.email.toLowerCase()).first<{ id: string }>();
    if (r) return r.id;
  }
  return null;
}

/** Best effort: stop future charges (used when a seller deletes their account). */
export async function cancelSubscription(env: Env, sellerId: string) {
  const sub = await env.DB.prepare('SELECT paystack_subscription_code AS code, paystack_email_token AS token FROM subscriptions WHERE seller_id = ?1')
    .bind(sellerId)
    .first<{ code: string | null; token: string | null }>();
  if (!sub?.code || !sub.token || !env.PAYSTACK_SECRET_KEY) return;
  try {
    await paystack(env, '/subscription/disable', { method: 'POST', body: JSON.stringify({ code: sub.code, token: sub.token }) });
  } catch {
    /* the seller can also cancel from Paystack's manage page; do not block deletion */
  }
}
