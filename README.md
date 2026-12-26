# SpeedMall

A gamified discount marketplace for Nigerian shoppers. Shoppers walk a first-person mall corridor, tap a
discounted product, see an **OPay Shield Pay** reminder, and land in the seller's **WhatsApp** chat with a
message already written. SpeedMall never handles buyers' money.

Sellers pay a flat **₦2,500/month listing fee** (Paystack subscription). Listings are visible while the fee is paid.

**Stack:** Vite + React + TypeScript + Tailwind on **Cloudflare Pages**; backend is **Pages Functions** (Hono) with
**D1** (database) and **R2** (photos). No Supabase.

```
src/           the website (React)
api/           the backend (Hono routes: auth, products, billing, admin)
functions/     Cloudflare entry point that hands /api/* to api/
migrations/    database schema (D1)
seed/demo.sql  optional demo sellers and products
tests/         API tests (they run the real backend locally)
```

## Run it on your computer

```bash
nvm use                      # Node 20
npm install
npm run db:migrate:local     # creates the local database
npm run db:seed:local        # optional demo data
cp .dev.vars.example .dev.vars   # optional: add Paystack TEST keys
npm run dev                  # terminal 1 (the website)
npm run dev:api              # terminal 2 (the backend)
```

Open **http://localhost:8788** (not 5173). `npm run check` runs typecheck, lint, tests, build and the API tests.

## Go live on Cloudflare (once)

1. **GitHub:** push this repo (private is fine).
2. **Database:** `npx wrangler login`, then `npx wrangler d1 create speedmall`. Paste the `database_id` it prints into
   `wrangler.jsonc`, then run `npm run db:migrate:remote`.
3. **Photo storage:** `npx wrangler r2 bucket create speedmall-images`.
4. **Pages project:** Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git → pick the repo.
   Build command `npm run build`, output directory `dist`, variable `NODE_VERSION` = `20`. The D1 and R2 bindings
   come from `wrangler.jsonc`.
5. **Paystack** (needs your Paystack account, live mode after Paystack approves your business):
   - Dashboard → Products → Plans → create plan **"SpeedMall listing fee"**, **Monthly**, **₦2,500**. Copy the plan code (`PLN_...`).
   - Pages project → Settings → Variables and Secrets (Production): add secret `PAYSTACK_SECRET_KEY` (your `sk_live_...`) and `PAYSTACK_PLAN_CODE`.
   - Paystack → Settings → API Keys & Webhooks → set the webhook URL to `https://YOUR-DOMAIN/api/paystack/webhook`.
6. **Make yourself admin** (unlocks `/owner`): sign up on the live site, then
   `npx wrangler d1 execute speedmall --remote --command "UPDATE users SET is_admin = 1 WHERE email = 'you@example.com'"`.
7. **Custom domain:** Pages project → Custom domains.

While you are recruiting your first sellers you can set the variable `REQUIRE_SUBSCRIPTION` to `false` (Pages → Variables) so
every listing is visible, or use "+30 free days" on a seller in `/owner`.

## Before you launch

- Fill in `src/lib/site.ts` with your **registered business name, contact email and address**. They appear in the
  Privacy Policy and Terms. Have a Nigerian lawyer read both documents, and check whether you must register with the NDPC.
- Business choices written into the Terms that you may want to change: 18+ only, no refund for a month already started,
  cancel anytime with listings live until the paid period ends.
- Test one full payment in Paystack **test mode** first (use a test card from Paystack's docs).

## How things work

- **Accounts:** email + password, stored as salted PBKDF2 hashes; sessions are HttpOnly cookies (30 days). There is no
  email verification or password reset yet.
- **WhatsApp numbers** are never in public data. `POST /api/products/:id/contact` returns one to a signed-in user, rate limited to 30/hour.
- **Listing fee:** a seller's products show to buyers only while `subscriptions.paid_until` is in the future.
  Paystack webhooks (`charge.success`, `subscription.create`, `subscription.not_renew`, `subscription.disable`,
  `invoice.payment_failed`) keep it up to date. Failed renewals are not retried by Paystack, so listings hide until the seller fixes their card.
- **Privacy tools:** `/account` lets users download their data and delete their account. Activity records older than 12 months are purged automatically.

## Not built yet

Email verification and password reset, a way to report a listing or seller, and bot protection (Cloudflare Turnstile) on sign-up.
