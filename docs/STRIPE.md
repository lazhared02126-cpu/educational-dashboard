# Stripe plan — paid access for Edu Dash

> Status: **plan, nothing implemented.** There is no payment code in the project. This plan depends on `docs/SUPABASE.md` (real accounts and a server-side `entitlements` table). Do not sell anything on the current local-only accounts: the `official_registered` flag lives in the browser and can be edited by anyone.
> Test with **`tools/file-admin.html` → Stripe tab** (key classifier, webhook signature check, endpoint exposure) and the Code audit tab (secret scan).

## 1. Decide first

1. **Can you use Stripe?** Stripe is available only for businesses in supported countries. If your legal entity is in Morocco, check the current supported-countries list: you may need a foreign entity (e.g. via Stripe Atlas) or a different provider. Do this before any development.
2. **Alternatives** if Stripe is not possible or customers do not pay by international card: a merchant-of-record such as Paddle or Lemon Squeezy (they handle VAT), or a Moroccan/Maghreb gateway (e.g. CMI or Payzone) for local cards, or bank transfer / invoices for private schools. The architecture below (checkout page → webhook → `entitlements`) stays the same; only the provider call changes.
3. **What do you sell?** Options that fit the product:
   - *Learner plan* — unlock the official PDF (today's `official_registered` gate), more lessons, no ads.
   - *Family plan* — several learners under one parent account (needs a `parent` role and a household table).
   - *School plan* — your SaaS for private schools is a B2B product: invoice per school per term/year (Stripe Invoicing or bank transfer) rather than self-service cards.
4. **Prices and currency:** MAD vs EUR/USD. Stripe presents in the price currency; conversion fees apply to the customer's card.
5. **Minors:** the payer must be an adult (parent). The checkout asks for the parent's e-mail; learners under the age threshold never see card forms.

## 2. Architecture

```
Browser (static site)                Server (Supabase Edge Function or Netlify Function)       Stripe
 pricing page ──click──▶  create-checkout-session  ──(secret key, user id from JWT)──────────▶ Checkout Session
 redirect to Stripe-hosted Checkout ◀────────────────────────────── session.url ───────────────┘
 customer pays on stripe.com (card data never touches your site)
                                      stripe-webhook ◀──── signed events (checkout.session.completed,
                                       │ verify signature                invoice.paid, customer.subscription.*)
                                       ▼
                               Supabase: entitlements (service role only writes)
 app reads entitlements (RLS: own row, read-only) ──▶ unlock content
 "Manage subscription" ──▶ create-portal-session ──▶ Stripe Customer Portal
```

Rules that keep this safe:
- Use **hosted Stripe Checkout** and the **Customer Portal**: no card fields on your pages, PCI scope stays minimal (SAQ A).
- **Only the webhook** changes entitlements. The success page is a thank-you page; it never grants access.
- The secret key and webhook secret exist **only** in the function environment, never in the repo, `config.js` or any file under the publish folder.
- The browser sends only a price *lookup key* (`learner_monthly`), never an amount; the server maps keys to Stripe price ids.
- The Supabase user id is passed as `client_reference_id` and `metadata.user_id`, taken from the verified JWT on the server — not from the request body.

## 3. Stripe dashboard setup (test mode first)
1. Create the account; stay in **test mode** (separate keys, separate data).
2. Products → create "Learner plan", prices (monthly, yearly) with **lookup keys**.
3. Settings → Customer portal: allow cancel, update payment method, invoice history; set the return URL.
4. Settings → Tax: enable Stripe Tax if you are registered for VAT where you sell; otherwise decide and document how tax is handled.
5. Developers → API keys: the **publishable** key (`pk_test_…`, may be in the browser, though Checkout redirect does not even need it) and the **secret** key (`sk_test_…`, server only). Prefer a **restricted key** with only the permissions the functions use (Checkout Sessions: write; Customer portal: write; Customers: write; Subscriptions: read).
6. Developers → Webhooks → endpoint URL (e.g. `https://educ-dash.netlify.app/.netlify/functions/stripe-webhook`), events listed in section 5; copy the signing secret `whsec_…`.

## 4. Database (added to the Supabase schema)
```sql
alter table public.entitlements
  add column stripe_customer_id text unique,
  add column stripe_subscription_id text unique,
  add column status text;                     -- active | trialing | past_due | canceled …

create table public.stripe_events (          -- idempotency + audit; server only
  id          text primary key,              -- evt_… from Stripe
  type        text not null,
  received_at timestamptz not null default now()
);
alter table public.stripe_events enable row level security;      -- no policies: only service role can touch it
revoke all on public.stripe_events from anon, authenticated;
```
`entitlements` keeps its RLS "select own row, no writes" from the Supabase plan. Optionally add a table `payments_log` for refunds/disputes handled by hand.

## 5. Server functions
Use the platform you will already have: **Supabase Edge Functions** (Deno; secrets via `supabase secrets set`) keep everything in one place. Netlify Functions also work with this static site (add `netlify/functions/`; secrets in site environment variables; `node_bundler = "esbuild"`).

### 5.1 `create-checkout-session`
1. Require `Authorization: Bearer <user JWT>`; verify with Supabase and get `user.id`, `email`.
2. Accept `{ lookup_key }`; reject keys not in an allow-list.
3. Reuse or create the Stripe customer (store `stripe_customer_id` in `entitlements`).
4. Create a Checkout Session: `mode: 'subscription'` (or `'payment'` for one-off), `line_items`, `client_reference_id: user.id`, `success_url: siteUrl + '/billing-success.html?session_id={CHECKOUT_SESSION_ID}'`, `cancel_url: siteUrl + '/pricing.html'`, `allow_promotion_codes`, `automatic_tax` if enabled.
5. Return `{ url }`; the browser does `location.href = url`.
6. Add an **idempotency key** and rate-limit per user.

### 5.2 `stripe-webhook`
```ts
// pseudo-code
const sig = req.headers.get('stripe-signature');
const raw = await req.text();                       // RAW body — never parse before verifying
const event = await stripe.webhooks.constructEventAsync(raw, sig, WEBHOOK_SECRET);   // throws → return 400
if (await seen(event.id)) return new Response('ok');   // idempotent: insert into stripe_events; on conflict, stop
switch (event.type) {
  case 'checkout.session.completed':      // link customer/subscription to user_id; mark active
  case 'invoice.paid':                    // extend valid_until
  case 'invoice.payment_failed':          // status = past_due (grace period)
  case 'customer.subscription.updated':   // plan / status / cancel_at_period_end
  case 'customer.subscription.deleted':   // official_registered = false
}
return new Response('ok');                // 2xx fast; do heavy work after responding
```
Rules: 400 on a bad signature, 2xx for events you ignore, handle the same event twice safely, handle events out of order (always re-read the subscription from Stripe when in doubt), log the event id. Netlify note: use the raw `event.body` and honour `isBase64Encoded`.

### 5.3 `create-portal-session`
Authenticated; looks up the user's `stripe_customer_id` and returns a Customer Portal URL.

## 6. Front-end changes (small)
- `pricing.html` (new, same styling): plan cards, a button that calls `create-checkout-session`, then redirects. Use `h()`/`html```/`mount()` helpers, no `innerHTML`.
- `billing-success.html`: "Thanks — your access is being activated"; poll `entitlements` for ~30 s, then show the result. Never unlock based on the URL.
- `profile.html`: "Subscription" block (plan, renewal date, **Manage** button → portal).
- Replace reads of the local `official_registered` flag by `entitlements.official_registered` (cached in the session mirror for display only). For truly paid content (PDFs, premium lessons) serve it from Supabase Storage with signed URLs gated by RLS, or from a function that checks entitlement — content shipped in the static site is visible to everyone.
- Privacy: update `privacyPolicy.html` and `termsOfUse.html` (Stripe as processor, what is shared, refunds/cancellation, VAT, auto-renewal notice, withdrawal rights for EU buyers).

## 7. Security and CSP
Checkout redirect needs no new CSP at all. If you later embed Stripe.js (Elements/Payment Links in an iframe), add: `script-src https://js.stripe.com`; `frame-src https://js.stripe.com https://hooks.stripe.com`; `connect-src https://api.stripe.com`; `img-src https://*.stripe.com`. Load Stripe.js **only** from `https://js.stripe.com` (never self-hosted) and only on the pricing page. `tools/file-admin.html` → Hardening generates the header with the Stripe toggle.

Checklist:
- [ ] No `sk_`, `rk_` or `whsec_` anywhere in the repo (Code audit tab).
- [ ] Webhook rejects unsigned and wrongly signed requests (Stripe tab → endpoint test: GET 405/404, unsigned POST 400).
- [ ] Webhook is idempotent (`stripe_events`).
- [ ] Entitlements writable only by the service role (Supabase tab: self-update of `plan`/`official_registered` blocked).
- [ ] Live and test keys in separate environments; production secrets not on developer machines.
- [ ] Alerts: Stripe dashboard e-mail for failed webhooks; Radar rules default.

## 8. Local development (Laragon)
1. Install the Stripe CLI; `stripe login`.
2. `stripe listen --forward-to http://localhost:54321/functions/v1/stripe-webhook` (Supabase local) or to the Netlify dev URL; copy the printed `whsec_…` (it differs from the dashboard secret!) into your local environment file **outside** `www/`.
3. `stripe trigger checkout.session.completed` to fire sample events; use the Stripe tab to compare signatures when debugging.
4. Test cards: `4242 4242 4242 4242` (success), `4000 0025 0000 3155` (3-D Secure), `4000 0000 0000 9995` (declined). Test clocks simulate renewals and failures.

## 9. Test plan
| # | Scenario | Expected |
|---|---|---|
| 1 | Signed-out user clicks Buy | redirected to sign-in; no Stripe call |
| 2 | Signed-in user pays with 4242… | webhook → `official_registered = true`; profile shows plan |
| 3 | 3-D Secure card | extra step, then success |
| 4 | Declined card | stays free; message shown |
| 5 | Cancel in the portal | `cancel_at_period_end`; access until period end |
| 6 | Payment fails on renewal (test clock) | `past_due`, grace period, then locked |
| 7 | Same webhook delivered twice | one change only |
| 8 | Forged webhook (no signature) | 400, no change |
| 9 | User edits `edu:session` in DevTools | UI may show, but protected content is still refused |
| 10 | Refund in dashboard | `charge.refunded` handled by hand or by event; access policy documented |

## 10. Go-live checklist
1. Business details, bank account, identity verification complete in Stripe.
2. Terms, refund policy, privacy policy, contact and legal entity visible on the site.
3. Live-mode products, prices, portal config and webhook created (they are **separate** from test mode); live secrets set in production only.
4. CSP enforced; `/tools/` and `/docs/` not published; HSTS on.
5. One real small payment and refund performed by you.
6. Monitoring: webhook failures, Supabase logs, error log (`__edu_errors__` on the client).

## 11. Cost and effort (rough)
- Build: ~3–5 days for Checkout + Portal + webhook + entitlements + pricing page, after Supabase auth works.
- Running cost: provider fees per transaction (check current Stripe pricing for your country), Supabase/Netlify plans, optional Stripe Tax.
- Support load: refunds, failed payments, receipts — decide who answers and how quickly.
