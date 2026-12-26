import { Hono, type Context } from 'hono';
import type { AppEnv, UserRow } from '../types';
import { hmacSha512Hex, timingSafeEqual } from '../lib/crypto';
import { LISTING_FEE_KOBO, fail, nowSec } from '../lib/util';
import { applyCharge, isListingFeeAmount, paystack, resolveSeller } from '../lib/paystack';
import { billingState } from './seller';

export const billing = new Hono<AppEnv>();

billing.use('*', async (c, next) => {
  const user = c.get('user');
  if (!user) return fail(c, 401, 'Please sign in first.');
  if (user.role !== 'seller') return fail(c, 403, 'This is for seller accounts.');
  await next();
});

const siteOrigin = (c: Context) => new URL(c.req.url).origin;

billing.post('/checkout', async (c) => {
  const user = c.get('user') as UserRow;
  const plan = c.env.PAYSTACK_PLAN_CODE;
  if (!c.env.PAYSTACK_SECRET_KEY || !plan) return fail(c, 502, 'Billing is not set up yet. Please try again later.');

  const sub = await c.env.DB.prepare('SELECT status, paid_until, paystack_subscription_code FROM subscriptions WHERE seller_id = ?1')
    .bind(user.id)
    .first<{ status: string; paid_until: number; paystack_subscription_code: string | null }>();
  const st = billingState(sub);
  if (st.state === 'active' || st.state === 'ending') return fail(c, 409, 'Your listing fee is already paid for this period.');
  if (st.state === 'problem') return fail(c, 409, 'Your last payment failed. Use "Update payment method" to fix your card.');

  try {
    const res = await paystack<{ authorization_url: string; reference: string }>(c.env, '/transaction/initialize', {
      method: 'POST',
      body: JSON.stringify({
        email: user.email,
        amount: LISTING_FEE_KOBO,
        plan,
        currency: 'NGN',
        callback_url: `${siteOrigin(c)}/seller?billing=return`,
        metadata: { seller_id: user.id, purpose: 'listing_fee' },
      }),
    });
    return c.json({ url: res.data.authorization_url });
  } catch {
    return fail(c, 502, 'Could not start the payment. Please try again.');
  }
});

/** Called when the seller returns from Paystack. The webhook usually gets there first; this makes it instant. */
billing.get('/verify', async (c) => {
  const user = c.get('user') as UserRow;
  const reference = c.req.query('reference') ?? c.req.query('trxref') ?? '';
  if (!/^[\w.-]{6,100}$/.test(reference)) return fail(c, 400, 'Missing payment reference.');
  try {
    const res = await paystack<{
      status: string; amount: number; currency: string; paid_at?: string; reference: string;
      metadata?: { seller_id?: string; purpose?: string } | null; customer?: { customer_code?: string };
    }>(c.env, `/transaction/verify/${encodeURIComponent(reference)}`);
    const d = res.data;
    if (d.status !== 'success') return fail(c, 402, 'That payment was not completed.');
    if (d.metadata?.seller_id !== user.id || d.metadata?.purpose !== 'listing_fee' || !isListingFeeAmount(d.amount, d.currency)) {
      return fail(c, 403, 'That payment does not belong to this account.');
    }
    await applyCharge(c.env, {
      sellerId: user.id,
      customerCode: d.customer?.customer_code,
      reference: d.reference,
      paidAtSec: d.paid_at ? Math.floor(Date.parse(d.paid_at) / 1000) : nowSec(),
    });
    return c.json({ ok: true });
  } catch {
    return fail(c, 502, 'Could not confirm the payment yet. Refresh in a minute.');
  }
});

/** Paystack's hosted page where the seller updates their card or cancels. */
billing.post('/portal', async (c) => {
  const user = c.get('user') as UserRow;
  const sub = await c.env.DB.prepare('SELECT paystack_subscription_code AS code FROM subscriptions WHERE seller_id = ?1').bind(user.id).first<{ code: string | null }>();
  if (!sub?.code) return fail(c, 404, 'No subscription to manage.');
  try {
    const res = await paystack<{ link: string }>(c.env, `/subscription/${encodeURIComponent(sub.code)}/manage/link`);
    return c.json({ url: res.data.link });
  } catch {
    return fail(c, 502, 'Could not open the billing page. Please try again.');
  }
});

type WebhookData = {
  reference?: string; amount?: number; currency?: string; paid_at?: string; paidAt?: string;
  metadata?: { seller_id?: string; purpose?: string } | null;
  customer?: { customer_code?: string; email?: string };
  plan?: { plan_code?: string } | null;
  subscription_code?: string; email_token?: string; status?: string;
  subscription?: { subscription_code?: string };
};

export async function paystackWebhook(c: Context<AppEnv>) {
  const secret = c.env.PAYSTACK_SECRET_KEY;
  if (!secret) return c.body(null, 503);
  const raw = await c.req.text();
  const sig = c.req.header('x-paystack-signature') ?? '';
  const expected = await hmacSha512Hex(secret, raw);
  const enc = new TextEncoder();
  if (!timingSafeEqual(enc.encode(sig), enc.encode(expected))) return c.body(null, 401);

  const { event, data } = JSON.parse(raw) as { event: string; data: WebhookData };
  const planCode = c.env.PAYSTACK_PLAN_CODE;
  const db = c.env.DB;
  const customerCode = data.customer?.customer_code ?? null;
  const sellerId = await resolveSeller(c.env, { metaSellerId: data.metadata?.seller_id, customerCode, email: data.customer?.email });

  switch (event) {
    case 'charge.success': {
      if (!sellerId || !isListingFeeAmount(data.amount, data.currency) || !data.reference) break;
      const knownSubscriber = !!customerCode && !!(await db.prepare('SELECT 1 FROM subscriptions WHERE paystack_customer_code = ?1 AND paystack_subscription_code IS NOT NULL').bind(customerCode).first());
      const ours = (planCode && data.plan?.plan_code === planCode) || data.metadata?.purpose === 'listing_fee' || knownSubscriber;
      if (!ours) break;
      const paidAt = Date.parse(data.paid_at ?? data.paidAt ?? '');
      await applyCharge(c.env, { sellerId, customerCode, reference: data.reference, paidAtSec: Number.isFinite(paidAt) ? Math.floor(paidAt / 1000) : nowSec() });
      break;
    }
    case 'subscription.create': {
      if (!sellerId || !data.subscription_code || (planCode && data.plan?.plan_code && data.plan.plan_code !== planCode)) break;
      await db.prepare(
        `INSERT INTO subscriptions (seller_id, status, paystack_customer_code, paystack_subscription_code, paystack_email_token)
         VALUES (?1, 'active', ?2, ?3, ?4)
         ON CONFLICT(seller_id) DO UPDATE SET status = 'active', paystack_customer_code = excluded.paystack_customer_code,
           paystack_subscription_code = excluded.paystack_subscription_code, paystack_email_token = excluded.paystack_email_token,
           updated_at = unixepoch()`,
      ).bind(sellerId, customerCode, data.subscription_code, data.email_token ?? null).run();
      break;
    }
    case 'subscription.not_renew':
    case 'subscription.disable':
    case 'invoice.payment_failed': {
      const code = data.subscription_code ?? data.subscription?.subscription_code;
      if (!code) break;
      const status = event === 'subscription.not_renew' ? 'non-renewing' : event === 'subscription.disable' ? 'cancelled' : 'attention';
      await db.prepare('UPDATE subscriptions SET status = ?1, updated_at = unixepoch() WHERE paystack_subscription_code = ?2').bind(status, code).run();
      break;
    }
  }
  return c.body(null, 200);
}
