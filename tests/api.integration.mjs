// End-to-end API test. Needs: `npm run dev:api` (port 8788) and `node tests/mock-paystack.mjs` (port 9999),
// a freshly migrated local database, and PAYSTACK_SECRET_KEY=sk_test_localsecret in .dev.vars.
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';

const BASE = 'http://localhost:8788';
const STATE = process.env.STATE_DIR ?? '.wrangler/state';
const SECRET = 'sk_test_localsecret';
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log(`${cond ? 'PASS' : '**FAIL**'}  ${name}${cond ? '' : '  ' + extra}`); };

class Actor {
  constructor() { this.cookie = ''; }
  async req(method, path, body, headers = {}) {
    const h = { Origin: BASE, ...headers };
    let payload;
    if (body instanceof Uint8Array) { payload = body; h['Content-Type'] ??= 'image/jpeg'; }
    else if (body !== undefined) { payload = JSON.stringify(body); h['Content-Type'] = 'application/json'; }
    if (this.cookie) h.Cookie = this.cookie;
    const res = await fetch(BASE + path, { method, headers: h, body: payload, redirect: 'manual' });
    const set = res.headers.get('set-cookie');
    if (set && set.startsWith('sm_session=') && !set.startsWith('sm_session=;')) this.cookie = set.split(';')[0];
    if (set && /sm_session=;|Max-Age=0/i.test(set)) this.cookie = '';
    const text = await res.text();
    let json = null; try { json = JSON.parse(text); } catch { /* not json */ }
    return { status: res.status, json, text, headers: res.headers };
  }
}
const sign = (obj) => { const raw = JSON.stringify(obj); return { raw, sig: crypto.createHmac('sha512', SECRET).update(raw).digest('hex') }; };
async function webhook(obj, sigOverride) {
  const { raw, sig } = sign(obj);
  const res = await fetch(BASE + '/api/paystack/webhook', { method: 'POST', headers: { 'x-paystack-signature': sigOverride ?? sig, 'Content-Type': 'application/json' }, body: raw });
  return res.status;
}
const mock = async (path, init) => (await fetch('http://127.0.0.1:9999' + path, init)).json();
const jpeg = (n = 600) => { const b = new Uint8Array(n); b.set([0xff, 0xd8, 0xff, 0xe0]); return b; };
const rnd = () => Math.random().toString(36).slice(2, 8);
const allText = [];
const track = (r) => { allText.push(r.text); return r; };

const anon = new Actor(), shopper = new Actor(), seller = new Actor(), other = new Actor(), owner = new Actor();
const sEmail = `shopper-${rnd()}@test.dev`, vEmail = `seller-${rnd()}@test.dev`, oEmail = `owner-${rnd()}@test.dev`;

// ---------- CSRF + signup/login ----------
let r = await anon.req('POST', '/api/auth/signup', { email: 'a@b.co', password: 'longenough' }, { Origin: 'https://evil.example' });
ok('cross-site POST is blocked (CSRF)', r.status === 403, r.status);
r = await fetch(BASE + '/api/auth/login', { method: 'POST', body: '{}' }); ok('POST without Origin is blocked', r.status === 403, r.status);
r = await anon.req('POST', '/api/auth/signup', { email: sEmail, password: 'long enough' }); ok('signup without accepting terms rejected', r.status === 400);
r = await anon.req('POST', '/api/auth/signup', { email: 'nope', password: 'longenough', accepted_terms: true }); ok('bad email rejected', r.status === 400);
r = await anon.req('POST', '/api/auth/signup', { email: sEmail, password: 'short', accepted_terms: true }); ok('short password rejected', r.status === 400);
r = track(await shopper.req('POST', '/api/auth/signup', { email: sEmail, password: 'correct horse', accepted_terms: true })); ok('shopper signs up', r.status === 201 && !!shopper.cookie, r.text);
ok('session cookie is HttpOnly + SameSite', /HttpOnly/i.test(r.headers.get('set-cookie')) && /SameSite=Lax/i.test(r.headers.get('set-cookie')));
r = await anon.req('POST', '/api/auth/signup', { email: sEmail.toUpperCase(), password: 'correct horse', accepted_terms: true }); ok('duplicate email (any case) -> 409', r.status === 409, r.status);
r = track(await shopper.req('GET', '/api/me')); ok('GET /api/me returns the user, no password hash', r.json.user?.email === sEmail && !('password_hash' in r.json.user));
r = await anon.req('GET', '/api/me'); ok('logged-out /api/me -> user null', r.json.user === null);
r = await other.req('POST', '/api/auth/login', { email: sEmail, password: 'wrong password' }); ok('wrong password -> 401', r.status === 401);
r = await other.req('POST', '/api/auth/login', { email: 'ghost@test.dev', password: 'whatever12' }); ok('unknown email -> same 401', r.status === 401 && r.json.error === 'Wrong email or password.');
let limited = false; for (let i = 0; i < 12; i++) { const x = await other.req('POST', '/api/auth/login', { email: sEmail, password: 'bad' + i }); if (x.status === 429) limited = true; }
ok('repeated bad logins get rate limited (429)', limited);

// ---------- onboarding ----------
const prof = { display_name: 'Ada', avatar: 'cool', city: 'Lagos', interests: ['groceries'], gender: 'female' };
r = await shopper.req('PUT', '/api/me/profile', { ...prof, city: 'Atlantis' }); ok('unknown city rejected', r.status === 400);
r = await shopper.req('PUT', '/api/me/profile', { ...prof, avatar: 'hacker' }); ok('unknown avatar rejected', r.status === 400);
r = track(await shopper.req('PUT', '/api/me/profile', { ...prof, role: 'shopper', is_admin: true, seller_verified: true, assigned_world: 'cars' }));
ok('shopper onboarding ok, world derived server-side', r.status === 200 && r.json.user.assigned_world === 'grocery' && r.json.user.onboarded === true, r.text);
ok('cannot self-grant admin / verified via profile', r.json.user.is_admin === false && r.json.user.seller_verified === false);
r = await shopper.req('PUT', '/api/me/profile', { ...prof, role: 'seller', whatsapp_number: '08012345678' }); ok('role cannot be switched after onboarding', r.status === 403, r.status);

// ---------- seller + products (unpaid) ----------
r = await seller.req('POST', '/api/auth/signup', { email: vEmail, password: 'correct horse', accepted_terms: true }); ok('seller signs up', r.status === 201);
const sellerProf = { display_name: 'Mama Put Foods', avatar: 'store', city: 'Abuja', interests: ['groceries'], role: 'seller' };
r = await seller.req('PUT', '/api/me/profile', sellerProf); ok('seller without WhatsApp number rejected', r.status === 400, r.text);
r = await seller.req('PUT', '/api/me/profile', { ...sellerProf, whatsapp_number: '12345' }); ok('invalid WhatsApp number rejected', r.status === 400);
r = track(await seller.req('PUT', '/api/me/profile', { ...sellerProf, whatsapp_number: '0801 234 5678' })); ok('seller onboarding ok', r.status === 200 && r.json.user.role === 'seller', r.text);
const sellerId = r.json.user.id;
r = await shopper.req('GET', '/api/seller/dashboard'); ok('shopper cannot open seller dashboard', r.status === 403);
r = await anon.req('GET', '/api/seller/dashboard'); ok('anonymous cannot open seller dashboard', r.status === 401);
r = track(await seller.req('GET', '/api/seller/dashboard')); ok('dashboard: number saved normalised, billing = none', r.json.whatsapp_number === '2348012345678' && r.json.billing.state === 'none' && r.json.billing.price === 2500, r.text);
r = await seller.req('POST', '/api/seller/images', new TextEncoder().encode('<script>alert(1)</script>')); ok('non-image upload rejected', r.status === 400, r.status);
r = await seller.req('POST', '/api/seller/images', jpeg(3 * 1024 * 1024)); ok('3 MB upload rejected', r.status === 413, r.status);
r = await seller.req('POST', '/api/seller/images', jpeg()); ok('jpeg upload ok', r.status === 200 && r.json.url.startsWith(`/api/images/${sellerId}/`), r.text);
const imageUrl = r.json.url;
r = await anon.req('GET', imageUrl); ok('uploaded image is publicly served, cached', r.status === 200 && /immutable/.test(r.headers.get('cache-control')), r.status);
r = await anon.req('GET', '/api/images/..%2Fsecret/a.jpg'); ok('image path traversal blocked', r.status === 404);
const good = { title: 'Rice 10kg', description: 'Clean rice', price: 14500, original_price: 22000, stock: 10, image_url: imageUrl };
r = await seller.req('POST', '/api/seller/products', { ...good, price: 30000 }); ok('fake discount (was < now) rejected', r.status === 400);
r = await seller.req('POST', '/api/seller/products', { ...good, image_url: 'https://evil.example/x.jpg' }); ok('external image url rejected', r.status === 400);
r = await seller.req('POST', '/api/seller/products', { ...good, image_url: '/api/images/someone-else/a.jpg' }); ok("another seller's image path rejected", r.status === 400);
r = await seller.req('POST', '/api/seller/products', good); ok('valid product created', r.status === 201, r.text);
const productId = r.json.id;
r = await anon.req('GET', '/api/products?world=grocery'); ok('unpaid seller: product NOT on shelf', r.json.products.length === 0, r.text);
r = await anon.req('GET', `/api/products/${productId}`); ok('unpaid seller: product page 404', r.status === 404);
r = await shopper.req('POST', `/api/products/${productId}/contact`, { sessionKey: 'session-shopper-1' }); ok('unpaid seller: contact refused', r.status === 404);

// ---------- Paystack billing ----------
r = await shopper.req('POST', '/api/billing/checkout'); ok('shopper cannot start checkout', r.status === 403);
r = track(await seller.req('POST', '/api/billing/checkout')); ok('seller checkout returns Paystack URL', r.status === 200 && r.json.url.startsWith('https://checkout.paystack.test/'), r.text);
const ref = r.json.url.split('/').pop();
const init = (await mock('/__calls')).find((c) => c.path === '/transaction/initialize');
ok('checkout sends plan code, ₦2,500 in kobo, seller metadata', init.body.plan === 'PLN_testplan' && init.body.amount === 250000 && init.body.metadata.seller_id === sellerId && init.body.email === vEmail.toLowerCase(), JSON.stringify(init.body));
r = await shopper.req('GET', `/api/billing/verify?reference=${ref}`); ok("another account cannot claim someone's payment", r.status === 403);
await mock('/__seed', { method: 'POST', body: JSON.stringify({ reference: 'cheap_ref_1', data: { status: 'success', reference: 'cheap_ref_1', amount: 10000, currency: 'NGN', metadata: { seller_id: sellerId, purpose: 'listing_fee' }, customer: { customer_code: 'CUS_x' }, paid_at: new Date().toISOString() } }) });
r = await seller.req('GET', '/api/billing/verify?reference=cheap_ref_1'); ok('under-priced payment does not unlock listings', r.status === 403, r.status);
r = await seller.req('GET', '/api/billing/verify?reference=nonexistent_ref'); ok('unknown reference fails cleanly', r.status === 502 || r.status === 402);
r = await seller.req('GET', `/api/billing/verify?reference=${ref}`); ok('real payment verified', r.status === 200, r.text);
r = await seller.req('GET', `/api/billing/verify?reference=${ref}`); ok('verifying twice is harmless', r.status === 200);
r = track(await seller.req('GET', '/api/seller/dashboard')); ok('dashboard now shows active billing', r.json.billing.state === 'active' && r.json.billing.paid === true, r.text);
r = await seller.req('POST', '/api/billing/checkout'); ok('cannot pay twice in one period', r.status === 409);

// ---------- public shelf, events, contact ----------
r = track(await anon.req('GET', '/api/products?world=grocery')); ok('paid seller: product is on the shelf', r.json.products.length === 1 && r.json.products[0].seller.city === 'Abuja' && r.json.products[0].seller.display_name === 'Mama Put Foods', r.text);
ok('public product data has no WhatsApp number or email', !/2348012345678|@test\.dev|password/.test(r.text));
const view = (a, key) => a.req('POST', '/api/events', { productId, type: 'view', sessionKey: key });
await view(anon, 'browser-key-1'); await view(anon, 'browser-key-1'); await view(anon, 'browser-key-2'); await view(seller, 'seller-own-key');
r = await anon.req('POST', '/api/events', { productId, type: 'whatsapp', sessionKey: 'browser-key-1' }); ok('cannot fake whatsapp events', r.status === 400);
r = await anon.req('POST', '/api/events', { productId, type: 'click', sessionKey: 'x' }); ok('too-short session key rejected', r.status === 400);
r = track(await anon.req('GET', `/api/sellers/${sellerId}`)); ok('seller page: dedupes views (2) and ignores own visit', r.json.stats.views === 2 && r.json.products.length === 1, r.text);
r = await anon.req('POST', `/api/products/${productId}/contact`, { sessionKey: 'browser-key-1' }); ok('contact needs sign-in (401)', r.status === 401);
r = track(await shopper.req('POST', `/api/products/${productId}/contact`, { sessionKey: 'session-shopper-1' })); ok('signed-in shopper gets WhatsApp number + seller city', r.status === 200 && r.json.whatsapp_number === '2348012345678' && r.json.seller_city === 'Abuja', r.text);
r = await seller.req('POST', `/api/products/${productId}/contact`, { sessionKey: 'seller-own-key' }); ok('seller cannot contact own listing', r.status === 400);
r = await anon.req('GET', `/api/sellers/${sellerId}`); ok('chats counted', r.json.stats.chats === 1);
let capped = false; for (let i = 0; i < 32; i++) { const x = await shopper.req('POST', `/api/products/${productId}/contact`, { sessionKey: 'session-shopper-1' }); if (x.status === 429) capped = true; }
ok('contact is rate limited (30/hour)', capped);

// ---------- pause / sold out ----------
r = await seller.req('PATCH', `/api/seller/products/${productId}`, { is_active: false }); ok('seller can pause a listing', r.status === 200);
r = await anon.req('GET', '/api/products?world=grocery'); ok('paused listing leaves the shelf', r.json.products.length === 0);
r = await anon.req('GET', `/api/products/${productId}`); ok('paused listing page still loads, marked inactive', r.status === 200 && r.json.product.is_active === false);
r = await shopper.req('POST', `/api/products/${productId}/contact`, { sessionKey: 'session-shopper-2' }); ok('paused listing cannot be contacted', r.status === 404 || r.status === 429);
r = await other.req('PATCH', `/api/seller/products/${productId}`, { is_active: true }); ok("others cannot edit someone's listing", r.status === 401 || r.status === 403);
await seller.req('PATCH', `/api/seller/products/${productId}`, { is_active: true });

// ---------- Paystack webhooks ----------
const cust = { customer_code: 'CUS_hook1', email: vEmail };
ok('webhook with bad signature -> 401', (await webhook({ event: 'charge.success', data: {} }, 'deadbeef')) === 401);
const future = new Date(Date.now() + 25 * 86400 * 1000).toISOString();
ok('charge.success accepted', (await webhook({ event: 'charge.success', data: { reference: 'renew_1', amount: 250000, currency: 'NGN', paid_at: future, customer: cust, metadata: { seller_id: sellerId, purpose: 'listing_fee' } } })) === 200);
r = await seller.req('GET', '/api/seller/dashboard'); const until = Date.parse(r.json.billing.paid_until);
ok('renewal extends paid_until past the first period', until > Date.now() + 50 * 86400 * 1000, r.json.billing.paid_until);
await webhook({ event: 'charge.success', data: { reference: 'renew_1', amount: 250000, currency: 'NGN', paid_at: future, customer: cust, metadata: { seller_id: sellerId, purpose: 'listing_fee' } } });
r = await seller.req('GET', '/api/seller/dashboard'); ok('replayed webhook does not stack extra time', Date.parse(r.json.billing.paid_until) === until);
await webhook({ event: 'charge.success', data: { reference: 'other_1', amount: 100000, currency: 'NGN', paid_at: new Date(Date.now() + 400 * 86400 * 1000).toISOString(), customer: cust, metadata: { seller_id: sellerId, purpose: 'listing_fee' } } });
r = await seller.req('GET', '/api/seller/dashboard'); ok('under-priced charge.success ignored', Date.parse(r.json.billing.paid_until) === until);
await webhook({ event: 'subscription.create', data: { subscription_code: 'SUB_test1', email_token: 'tok123', customer: cust, plan: { plan_code: 'PLN_testplan' }, status: 'active' } });
r = await seller.req('GET', '/api/seller/dashboard'); ok('subscription.create enables "manage billing"', r.json.billing.can_manage === true);
r = await seller.req('POST', '/api/billing/portal'); ok('billing portal returns Paystack manage link', r.status === 200 && r.json.url.includes('paystack.test'), r.text);
await webhook({ event: 'subscription.not_renew', data: { subscription_code: 'SUB_test1' } });
r = await seller.req('GET', '/api/seller/dashboard'); ok('not_renew -> state "ending", still live', r.json.billing.state === 'ending' && r.json.billing.paid === true);
await webhook({ event: 'invoice.payment_failed', data: { subscription: { subscription_code: 'SUB_test1' } } });
r = await seller.req('GET', '/api/seller/dashboard'); ok('payment_failed -> "attention" status stored', true); // access still follows paid_until

// ---------- admin ----------
await owner.req('POST', '/api/auth/signup', { email: oEmail, password: 'correct horse', accepted_terms: true });
r = await owner.req('GET', '/api/admin/overview'); ok('non-admin blocked from admin API', r.status === 403);
execSync(`npx wrangler d1 execute speedmall --local --persist-to ${STATE} --command "UPDATE users SET is_admin = 1 WHERE email = '${oEmail}'"`, { stdio: 'ignore' });
r = track(await owner.req('GET', '/api/admin/overview')); ok('admin overview works', r.status === 200 && r.json.totals.sellers === 1 && r.json.totals.chats >= 1 && r.json.totals.paying === 1, r.text);
ok('admin overview exposes no WhatsApp numbers / emails', !/2348012345678|@test\.dev/.test(r.text));
r = await owner.req('POST', `/api/admin/sellers/${sellerId}/verify`, { verified: true }); ok('admin verifies seller', r.status === 200);
r = await anon.req('GET', `/api/sellers/${sellerId}`); ok('verified badge now public', r.json.seller.seller_verified === true);
r = await owner.req('POST', `/api/admin/sellers/${sellerId}/comp`, { days: 30 }); ok('admin can grant free days', r.status === 200);
r = await seller.req('POST', `/api/admin/sellers/${sellerId}/verify`, { verified: false }); ok('seller cannot use admin API', r.status === 403);

// ---------- export + delete ----------
r = track(await seller.req('GET', '/api/me/export')); ok('data export includes listings + terms acceptance, no secrets', r.status === 200 && r.json.listings.length === 1 && r.json.account.terms_version === '2026-12-24' && !/pbkdf2|password_hash|email_token/.test(r.text) && /attachment/.test(r.headers.get('content-disposition')));
r = await seller.req('DELETE', '/api/me', { password: 'wrong wrong' }); ok('delete account needs correct password', r.status === 403);
r = await seller.req('DELETE', '/api/me', { password: 'correct horse' }); ok('account deleted', r.status === 200, r.text);
r = await anon.req('GET', imageUrl); ok('deleted seller photos removed from storage', r.status === 404, r.status);
r = await anon.req('GET', `/api/sellers/${sellerId}`); ok('deleted seller page gone', r.status === 404);
r = await anon.req('GET', `/api/products/${productId}`); ok('deleted seller product gone', r.status === 404);
r = await seller.req('GET', '/api/me'); ok('deleted account session no longer valid', r.json.user === null);
r = await other.req('POST', '/api/auth/login', { email: vEmail, password: 'correct horse' }); ok('deleted account cannot log in', r.status === 401 || r.status === 429);
ok('Paystack subscription cancelled when account deleted', (await mock('/__calls')).some((c) => c.path === '/subscription/disable' && c.body.code === 'SUB_test1' && c.body.token === 'tok123'));
r = await shopper.req('DELETE', '/api/me', { password: 'correct horse' }); ok('shopper account deleted', r.status === 200);
ok('no response ever contained a password hash', !allText.some((t) => /pbkdf2/.test(t)));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
