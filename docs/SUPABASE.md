# Supabase plan — moving Edu Dash from `local` to `supabase`

> Status: **plan, not implemented.** `CONFIG.backend` is `'local'`; `supabaseAuth` in `shared/auth.js` and the `supabase` backend in `shared/store.js` are stubs. This file replaces the earlier version, which described an older API (`mirror`, `PREF_KEYS`, only name/avatar/prefs).
> Test every phase with **`tools/file-admin.html` → Supabase tab** (signed-out and signed-in tests).

## 0. Why, and what stays the same

Local mode keeps accounts, password checks and progress in the browser (`edu:session`, `edu:data`). That is fine for testing but:
- data is lost when the browser data is cleared, and is not shared between devices;
- password hashes sit in `localStorage` (PBKDF2, 100 000 iterations, FNV fallback on plain http);
- `official_registered: true` is set on every local account and is **client-side only** — anyone can edit it in DevTools;
- there is no e-mail verification, no password reset, no real deletion.

Supabase gives server-side auth (bcrypt, e-mail confirmation, reset), Postgres with Row Level Security (RLS), storage for avatars, and Edge Functions. The public APIs of `auth` and `prefs`/`appData`/`activity` stay the same, so `arabic/` and `philo/` pages should not change.

| File | Change |
|---|---|
| `shared/config.js` | `backend: 'supabase'`, `supabaseUrl`, `supabaseAnonKey` (anon/publishable key only) |
| `shared/store.js` | implement the `supabase` backend object (same methods as `local`) |
| `shared/auth.js` | implement `supabaseAuth` with the same methods as `localAuth`: `exists, signIn, signUp(email, password, name, extra), updateProfile(patch), changePassword, signOut, getUser` |
| `vendor/supabase.js` (new) | vendored supabase-js ESM build (see 4.1) |
| `sw.js` | bump `VERSION`; never cache Supabase requests |
| `netlify.toml` | CSP `connect-src` for the project URL |
| `docs/` pages and `privacyPolicy.html` | update text (phase 6) |

---

## Phase 1 — Project setup (30 min)

1. Create **two** projects: `edu-dash-dev` and `edu-dash-prod`. Never test against prod.
2. Region: pick the closest (EU for Morocco).
3. Authentication → Providers → Email: **Confirm email ON**; minimum password length 8 (the app already requires `PW_SHORT`); enable leaked-password protection if your plan offers it.
4. Authentication → URL configuration: Site URL `https://educ-dash.netlify.app`; redirect URLs for `https://edu-dash.test/**` (Laragon) and `http://localhost:*/**`.
5. Authentication → Attack protection: CAPTCHA (hCaptcha/Turnstile) on sign-up and password reset; keep default rate limits.
6. Settings → API: copy URL and the **anon/publishable** key. Never copy `service_role` / secret keys into this repository.
7. Custom SMTP (Resend, Brevo…) before launch; the built-in mailer is rate-limited and not for production.

## Phase 2 — Schema

Local data model to cover: `edu:session` {id, email, name, official_registered}; `edu:data` {v, prefs{mode, lang}, users{id → info{name, avatar, role, level, source, birthday…}, apps{appId → {key → value}}, activity}}.

```sql
-- ============ profiles ============
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text check (char_length(name) <= 80),
  avatar_url  text,
  role        text check (role in ('student','parent','teacher','other')),
  level       text check (char_length(level) <= 40),
  source      text check (char_length(source) <= 40),
  birthday    date check (birthday is null or (birthday > date '1930-01-01' and birthday < current_date)),
  prefs       jsonb not null default '{}'::jsonb,        -- { mode, lang }
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ============ entitlements: written by the server only ============
create table public.entitlements (
  user_id             uuid primary key references auth.users(id) on delete cascade,
  official_registered boolean not null default false,    -- replaces the client-side flag
  plan                text not null default 'free',      -- see docs/STRIPE.md
  valid_until         timestamptz,
  updated_at          timestamptz not null default now()
);

-- ============ per-app key/value ============
create table public.app_data (
  user_id    uuid not null references auth.users(id) on delete cascade,
  app_id     text not null check (char_length(app_id) <= 40),
  key        text not null check (char_length(key) <= 120),
  value      jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, app_id, key),
  check (pg_column_size(value) < 200000)                 -- 200 KB per value
);

-- ============ activity (counters / streaks) ============
create table public.activity (
  user_id uuid not null references auth.users(id) on delete cascade,
  day     date not null,
  app_id  text not null,
  count   int  not null default 0 check (count between 0 and 10000),
  primary key (user_id, day, app_id)
);

-- ============ consent (minors, privacy policy version) ============
create table public.consents (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  kind        text not null,              -- 'terms' | 'privacy' | 'guardian'
  version     text not null,
  given_at    timestamptz not null default now()
);

-- create profile + entitlement automatically on sign-up
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name) values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email,'@',1)));
  insert into public.entitlements (user_id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger t_profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger t_app_data_touch before update on public.app_data for each row execute function public.touch_updated_at();
```

## Phase 3 — Row Level Security and privileges (the part that protects data)

```sql
alter table public.profiles     enable row level security;
alter table public.entitlements enable row level security;
alter table public.app_data     enable row level security;
alter table public.activity     enable row level security;
alter table public.consents     enable row level security;

-- profiles: own row, own columns only
create policy profiles_select on public.profiles for select to authenticated using (auth.uid() = id);
create policy profiles_update on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
-- (insert is done by the trigger; no insert/delete policy for users)

-- entitlements: read your own, never write
create policy entitlements_select on public.entitlements for select to authenticated using (auth.uid() = user_id);

-- app_data and activity: own rows
create policy app_data_all on public.app_data for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy activity_all on public.activity for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- consents: read own, insert own (append-only)
create policy consents_select on public.consents for select to authenticated using (auth.uid() = user_id);
create policy consents_insert on public.consents for insert to authenticated with check (auth.uid() = user_id);

-- Column and role privileges: RLS limits ROWS, grants limit COLUMNS.
revoke all on public.profiles, public.entitlements, public.app_data, public.activity, public.consents from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (name, avatar_url, role, level, source, birthday, prefs) on public.profiles to authenticated;
grant select on public.entitlements to authenticated;
grant select, insert, update, delete on public.app_data, public.activity to authenticated;
grant select, insert on public.consents to authenticated;
```

Why the column grants matter: without them, the `profiles_update` policy lets a user `PATCH` any column they can see; with the `entitlements` table separate and read-only, nobody can make themselves "official". The **anon** role gets **no** table access at all. **Test:** Supabase tab → signed-out tests must show no readable table and a rejected insert; signed-in tests must show no other users' rows, a rejected insert for another `user_id` (403, not a 409 foreign-key error), and a blocked `official_registered` / `plan` update.

## Phase 4 — Code

### 4.1 SDK: vendor it, do not import from esm.sh at runtime
The old plan imported `https://esm.sh/@supabase/supabase-js@2`. That is a supply-chain risk (a CDN change runs code on your login page) and forces `script-src https://esm.sh` in the CSP. Instead download one pinned ESM build into `vendor/supabase.js` (e.g. `@supabase/supabase-js@2.x.y/dist/module/index.js` bundled, or the `dist/umd` file), commit it, and `import { createClient } from '../vendor/supabase.js'`. Add the file to `sw.js` SHELL only if you need offline sign-in screens.

### 4.2 `shared/config.js`
```js
export const CONFIG = {
  backend: 'supabase',
  supabaseUrl: 'https://YOUR-PROJECT.supabase.co',
  supabaseAnonKey: 'sb_publishable_…',   // or the legacy anon JWT; never a service_role / sb_secret key
  siteUrl: 'https://educ-dash.netlify.app',
  // …existing fields unchanged
};
```
Use the dev project values on Laragon, prod values on Netlify (two config files are risky; prefer deriving from `location.hostname` inside `config.js`).

### 4.3 `shared/auth.js` — `supabaseAuth`
Same shape as `localAuth` (`exists, signIn, signUp, updateProfile, changePassword, signOut, getUser`). Keep the error codes the UI already understands (`REQUIRED, PW_SHORT, ACCOUNT_EXISTS, NO_ACCOUNT, BAD_PASSWORD, NOT_SIGNED_IN, SAVE_FAILED`) by mapping Supabase errors:

| Supabase | Edu Dash code |
|---|---|
| `invalid_credentials` | `BAD_PASSWORD` (do not reveal whether the account exists; `NO_ACCOUNT` only for local mode) |
| `user_already_exists` / `email_exists` | `ACCOUNT_EXISTS` |
| `weak_password` | `PW_SHORT` |
| no session | `NOT_SIGNED_IN` |
| anything else | `SAVE_FAILED` |

Sketch:
```js
const sb = createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });

const supabaseAuth = {
  async signUp(email, password, name, extra) {
    const { data, error } = await sb.auth.signUp({ email, password, options: { data: { name }, emailRedirectTo: CONFIG.siteUrl + '/profile.html' } });
    if (error) throw mapError(error);
    // profile row exists thanks to the trigger; now fill the optional fields
    if (data.session && extra) await sb.from('profiles').update(pick(extra, ['role','level','source','birthday'])).eq('id', data.user.id);
    return userView(data.user);
  },
  async signIn(email, password) { /* signInWithPassword → userView(session.user) */ },
  async updateProfile(patch) { /* update profiles with the allowed columns only; email change → sb.auth.updateUser({ email }) (confirmation e-mail) */ },
  async changePassword(oldPw, newPw) { /* re-authenticate with oldPw, then sb.auth.updateUser({ password: newPw }) */ },
  async signOut() { await sb.auth.signOut(); },
  getUser() { /* synchronous: read the mirror written by onAuthStateChange */ }
};
```
`getUser()` is synchronous in the current API, so mirror the session into `edu:session` (id, email, name, `official_registered` read from `entitlements`) from `sb.auth.onAuthStateChange`, as the old plan did. Treat that mirror as a **display cache**; the server decides entitlements.

New flows required by `docs/TODO.md` ("before Supabase"):
- **Forgot password:** `sb.auth.resetPasswordForEmail(email, { redirectTo: siteUrl + '/reset.html' })`, a `reset.html` page that handles `PASSWORD_RECOVERY` and calls `updateUser({ password })`.
- **E-mail change:** `updateUser({ email })` with "secure email change" enabled.
- **Account deletion:** see phase 7.

### 4.4 `shared/store.js` — `supabase` backend
Implement the same methods as the `local` object (`prefs.get/setMode/setLang/setProfile/sync`, `appData.get/set/remove/clear`, `activity`). Principles:
- **Local first, then sync.** Keep writing to the local copy, then call the backend; catch network errors and queue them (phase 8).
- `prefs` → `profiles.prefs`, `setProfile` → `profiles` allowed columns only.
- `appData` → upsert on `(user_id, app_id, key)`; always take `user_id` from `sb.auth.getUser()`, never from the caller.
- `activity` → upsert per `(user_id, day, app_id)`.
- Debounce frequent writes (drafts) — about one request per second per key.
- Validate on the client **and** rely on the SQL `check` constraints; the server is the real validator.

## Phase 5 — Migrating existing local users
Local accounts cannot be converted (different password scheme, no verified e-mail). On first Supabase sign-in on a device that holds `edu:data` for the same e-mail:
1. Ask: "Import progress saved on this device?" (consent, not automatic).
2. Upload `apps` and `activity` for that user id with upserts, then mark `edu:data.users[id].migrated = true`.
3. Keep the local data until the user confirms; provide an export (JSON) first.
Because local hashes are never sent, users re-register with the same e-mail and confirm it.

## Phase 6 — Privacy and consent (needed before real users, especially minors)
- Rewrite `privacyPolicy.html` and `termsOfUse.html`: what is stored (name, e-mail, role, level, **birthday**, progress), where (Supabase region), retention, rights (access, correction, deletion), contact.
- Morocco: personal data law 09-08 and the CNDP regime (declaration/authorisation for processing); if you have EU/French users, GDPR applies too. Get legal advice; this file is not legal advice.
- Minors: compute age from `birthday`; below the threshold require guardian consent (record in `consents` kind `'guardian'`). Prefer collecting only the year or an age band — less data, less risk.
- Show consent on sign-up and store version + time in `consents`.

## Phase 7 — Account deletion (Edge Function)
Deleting from `auth.users` needs the service role, so it cannot be done from the browser.
```ts
// supabase/functions/delete-account/index.ts
import { createClient } from 'jsr:@supabase/supabase-js@2';
Deno.serve(async (req) => {
  const jwt = (req.headers.get('Authorization') ?? '').replace('Bearer ', '');
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: { user }, error } = await admin.auth.getUser(jwt);
  if (error || !user) return new Response('unauthorized', { status: 401 });
  await admin.storage.from('avatars').remove([`${user.id}/avatar`]);
  const { error: e2 } = await admin.auth.admin.deleteUser(user.id);   // cascades to all tables
  return new Response(e2 ? 'error' : 'ok', { status: e2 ? 500 : 200 });
});
```
Secrets live only in Supabase's function environment. The browser calls `sb.functions.invoke('delete-account')` after a typed confirmation. Also cancel any Stripe subscription first (see `docs/STRIPE.md`).

## Phase 8 — Offline outbox
Supabase is online-only. Keep the UI working from the local copy and queue failed writes:
1. On failure, push `{ table, op, payload, ts }` into an IndexedDB (or `edu:outbox` localStorage for small volumes) queue.
2. Flush on `online`, on sign-in and on page load; last-write-wins using `updated_at`.
3. Show the existing sync chip as "pending" while the queue is not empty.
Start with `try/catch + console.warn` (as in the old plan) and add the outbox when users report lost drafts.

## Phase 9 — Avatars (Storage)
- Bucket `avatars`, **private** (or public if you accept guessable-URL exposure: use non-guessable names).
- Path `{user_id}/avatar`; policies: `insert/update/delete` for `auth.uid()::text = (storage.foldername(name))[1]`; `select` the same (use signed URLs).
- Limit size (e.g. 512 KB) and types (`image/webp`, `image/jpeg`); resize client-side with the existing avatar helper (top of `shared/auth.js`, was `avatar.js`) before upload.
- `profiles.avatar_url` stores the path, not a public URL.

## Phase 10 — Headers, CSP and the service worker
- `netlify.toml`: currently **Report-Only** CSP. Add `connect-src 'self' https://YOUR-PROJECT.supabase.co wss://YOUR-PROJECT.supabase.co` and enforce once clean. `tools/file-admin.html` → Hardening generates the full policy (toggle Supabase; leave esm.sh **off** once the SDK is vendored).
- `sw.js`: do not intercept cross-origin requests to `*.supabase.co`, and never cache `/auth/`, `/rest/`, `/storage/` responses. Bump `VERSION`.
- The Supabase session (JWT + refresh token) lives in `localStorage`, so an XSS can steal it: keep the CSP strict and keep using `html```/`mount()` from `shared/dom.js` everywhere (never `innerHTML`). Run the Code audit tab after each change.

## Phase 11 — Test plan
| # | Test | Tool |
|---|---|---|
| 1 | Anonymous cannot read/write any table | file-admin → Supabase → signed-out tests |
| 2 | User A cannot read/write user B (use two test accounts) | file-admin → signed-in tests |
| 3 | User cannot change `entitlements` / `official_registered` / `plan` | signed-in tests |
| 4 | Sign-up → e-mail confirm → sign-in → profile fields saved | manual |
| 5 | Reset password and e-mail change links work on Laragon https and on Netlify | manual |
| 6 | Draft written on device 1 appears on device 2 | manual |
| 7 | Uninstalling one PWA does not delete another app's data | manual (original check) |
| 8 | Deleting the account removes rows and the avatar | manual + SQL check |
| 9 | No `service_role`/secret key in any file | file-admin → Code audit |
| 10 | CSP enforced, no violations in the console | file-admin → Live probe / Headers |

## Phase 12 — Rollout and rollback
1. Dev project → fix everything above → copy the SQL to prod (keep it in `supabase/migrations/*.sql` in the repo; use the Supabase CLI to apply).
2. Soft launch to a few users; watch Auth logs and the database advisor (Dashboard → Advisors: "RLS disabled", "exposed functions").
3. Backups: enable daily backups (paid) or schedule `pg_dump`; test a restore once.
4. Rollback: set `backend: 'local'`; remote data stays untouched. There is no automatic merge back; export tables as CSV first.

## Known limits
- Local-only data (guest) stays on the device until sign-in.
- Free tier projects pause after inactivity; use a paid plan for production.
- Row counts and storage limits depend on your Supabase plan: check the current pricing page.
- Images and lessons stored in Google Drive are unrelated to this migration; they are not served by Supabase.
