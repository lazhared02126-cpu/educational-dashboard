# Edu Dash — plan: done · to do · abandoned

Last updated: 2026-12-10 (version 0.0.60). This is the ONE plan file. Update it at the end of every batch.
Version history lives in `versions.log`. How to add / change / delete things: `road-plan.txt`. Live site: https://educ-dash.netlify.app

How to use it: a new idea goes under **To do**. When it is finished, move it to **Done** with its version number. If we decide not to do it, move it to **Abandoned / parked** with the reason, so nobody proposes it again by accident.

## 1. Done

- Headers test (0.0.60): ignores spaces after commas. Live run: /tools/* = SAMEORIGIN, all other pages = DENY (frame fix confirmed); 186 passed, 0 failed.

- Netlify headers test fix (0.0.59a): netlify.toml is not served by Netlify, so debug.html uses a built-in copy of the rules there. First live run: 163 passed, 0 failed.

- netlify.toml self-test (0.0.59): debug.html "Netlify headers" checks the published file and, on Netlify, the real headers. Laragon run of 0.0.58: 162 passed, 0 failed (the X-Frame-Options warning is expected locally).

- Admin tools frame fix + no innerHTML (0.0.58): `/tools/*` sends `X-Frame-Options: SAMEORIGIN` (tools/index.html uses iframes); `shared/include.js` uses DOMParser, so no `.innerHTML =` is left in page code. Numbering fixed: 0.0.55 = tools/index.html, 0.0.55a = hardening.

- `tools/index.html` (0.0.55): the four admin tools on one page (tabs).

- Save-failure notice (0.0.57): banner in `pwa.js` when a save fails (EN, FR, AR; Arabic wording by the owner).

- Self-test fix (0.0.56): the debug.html "back.prev" check had a wrong pattern and always failed; corrected. Full "Latest" run after 0.0.55: 156 passed.

- Hardening (0.0.55a): `X-Frame-Options: DENY`; failed saves are reported (`saveFailed()`, error log, `edu:save-failed`); activity day uses the local date; second corrupt backup keeps the first; one storage listener for prefs; session write errors become `SAVE_FAILED`; `sw.js` v29 records precache failures; debug.html test added.

- `tools/api.html` (0.0.54): rescans skip `_dev`, `dev`, `.git`, `node_modules`; built-in data is the real rescan of 2026-12-08.

- Step 3 finished (0.0.52): lessons and pages no longer import `i18n.js` (batch run done by the owner), the file is deleted, `sw.js` v28. `/shared` has 10 JS files.
- Step 3a (0.0.51): translation engine merged into `ui.js`; `i18n.js` is now a one-line stub; `tools/add-app.html` patches `ui.js`. Next: 3b (batch run) and 3c (delete the stub).

- `tools/batch-edit.html` (0.0.50): safe batch find / replace (scan, pilot, ZIP + UNDO ZIP, log with checksums). How to use: `road-plan.txt`, section I.

**Apps and structure**
- Launcher (home) + two apps, **Arabic Edu** and **Philo Edu**, each an installable PWA that works offline. English, French, Arabic (right-to-left), light and dark mode.
- One list of apps: `apps.json` (ids, paths, colours, launcher card text, `"curriculum": true` for apps with lessons), read with `loadApps()` in `shared/config.js`. `data_apps.js` deleted (0.0.39). One service worker (`sw.js`).
- Shared header/footer, language and mode switch, install button.

**Accounts**
- Sign-in / register dialog (local, device only for now); the session user can carry `official_registered`.
- Sign-up questions + avatar/photo + welcome bar (0.0.37). One account per e-mail, password checked at sign-in (0.0.38; local test mode only).
- `/profile.html` + `shared/profile.js` (0.0.38): name, photo, birthday, role, level, source, language, mode, password, activity. The e-mail cannot be changed (the account id comes from it).

**Data and safety**
- One storage object `edu:data` (`shared/store.js`: data layer + facade, since 0.0.48) with activity events and cross-tab sync; visit and progress counters (device only).
- `shared/dom.js`: all text escaped before it reaches the page (no direct innerHTML).
- Content-Security-Policy in Report-Only mode (nothing blocked, violations logged). One site address (`siteUrl`), preview-image fixing at deploy time.

**Lessons**
- Lesson generator (`tools/lesson-generator.html`), link tester (in `shared/debug.html`), lesson tools: Download PDF (A4, header/footer, only for `official_registered`) and Share.
- Arabic curriculum: about 4440 lesson links, 884 placeholder pages. Philo: 172 lessons, all with a page.
- Year 1 secondary samples (0.0.29): Literature, Communication, Language, Rhetoric, Writing (module 1, lesson 1), each the model for its siblings, with category kits `module.css` / `module.js`.
- Search box on both home pages (en/fr/ar, accents ignored) and Philo print layout (0.0.28).

**Pages and tools**
- Contact (0.0.32, social links 0.0.33, images in `/assets/contact/` 0.0.34), Privacy (0.0.35), Terms (0.0.36): all footer pages exist. Back link on contact / privacy / terms / profile (0.0.45).
- `tools/add-app.html` (0.0.31): the only add-app tool (`add-app.mjs` removed in 0.0.41), templates rewritten (0.0.30).
- `tools/build.mjs` (0.0.41) replaces `check-links.mjs` + `resolve-og.mjs`; it runs on every Netlify deploy.

**Fewer shared files (`shared/` went from 17 to 15 JS files with the 0.0.46 merges)**
- `shared/ui.css` + `pages.css` replaced six small css files (0.0.40); the stub files are deleted.
- `shared/pwa.js` replaced `pwa-status.js`, `net.js`, `version.js` (0.0.42).
- `shared/account.js` replaced `auth-modal.js`, `auth-modal.i18n.js`, `auth-signup.js`, `welcome.js` (0.0.44); it is now inside `shared/ui.js` (0.0.49).
- `install.js` merged into `ui.js` and `palette.js` into `config.js` (0.0.46); the old files are in `_dev/shared/`. Lesson pages now get their manifest link from `initInstallButton()`, so the install button can appear there.

**Tests and documents**
- `/shared/debug.html`: "Latest changes" after each release (light), "Quick test" now and then, "Link scan only" only on a good connection. "Curriculum links" can time out on Netlify at 180 s; that is not a real failure. A test exists for the 0.0.46 merge.
- `tools/api.html` data kept in step by hand for 0.0.46.
- Footer version is now dynamic (0.0.47): pages say just "Version" and `shared/pwa.js` adds the last `versions.log` entry. Only `FALLBACK_VERSION` in `shared/lesson-tools.js` is still typed by hand (build and debug warn when it is stale).
- This file is now the single plan (0.0.47); `road-plan.txt` stays as the how-to manual.

## 2. To do

**0. Fewer `shared/` files (owner request, started in 0.0.48)**
Goal: as few files in `/shared` as is safe. Counted in the uploaded copy: 14 JS files before 0.0.48, 12 after 0.0.48, 11 after 0.0.49, 10 after 0.0.52.
What limits it:
- About 1,560 lesson pages (plus the 884 placeholders) import only `/shared/ui.js` and `/shared/lesson-tools.js`, and load `/shared/include.js`. Those paths cannot change without a bulk find/replace over all lesson pages.
- `tools/build.mjs` (siteUrl) and `tools/file-admin.html` (key scan) read `shared/config.js`; file-admin's innerHTML check has an allow-list with `shared/dom.js`. So `config.js` and `dom.js` stay as they are unless those tools are rewritten with them.
- `lesson-tools.js` (PDF, only for official users), `profile.js` (only profile.html) and `search.js` (only the two home pages) stay separate: merged into ui.js they would be downloaded and parsed on every page.
Steps (each one: code + `sw.js` SHELL and VERSION + `debug.html` test + versions.log + this file + `tools/api.html` "Rescan folder" + zip):
- [x] **Step 1 (0.0.48):** `data.js` into `store.js`, `avatar.js` into `auth.js`. No lesson page touched. 14 to 12.
- [x] **Step 2 (0.0.49):** `account.js` into `ui.js`; `lesson-tools.js` and `profile.js` import from ui.js. No lesson page touched. 12 to 11.
- [x] **Step 3 (DONE 0.0.52; needed one bulk edit of the lesson pages; tool ready since 0.0.50: `tools/batch-edit.html`, preset "Step 3"):** put the `applyI18n` side effect and `SHARED_STRINGS` into `ui.js`, delete the line `import '/shared/i18n.js';` from every lesson page (find/replace over the whole project, the lesson generator and its template too), then delete `i18n.js`. The home pages also import `applyI18n` from i18n.js: change them to ui.js. 11 to 10.
- [ ] **Step 4 (optional, only if you accept rewriting the tools):** `config.js` + `dom.js` into one `core.js`; needs build.mjs, file-admin.html, debug.html and every page that imports them to change. 10 to 9. Not recommended unless you want the absolute minimum.
  Procedure for step 3: (3a, DONE in 0.0.51) code release: `ui.js` gets the i18n code (`applyI18n`, `SHARED_STRINGS`, the DOMContentLoaded side effect) and `i18n.js` becomes a one-line re-export stub (`export { applyI18n } from './ui.js';`) so nothing breaks while lessons still import it; deploy. (3b) open `tools/batch-edit.html`, preset "Step 3": scan, pilot 5 files, test them, apply the rest, scan again until "nothing to apply" (it also fixes the home pages, `offline.html`, `reference.js`, the lesson generator and `add-app.html` templates; the project check refuses to run before 3a). (3c) audit with the "Audit" preset (no hits), delete the `i18n.js` stub, update sw.js SHELL, debug.html and docs.
Target after step 3: `include.js`, `config.js`, `dom.js`, `store.js`, `auth.js`, `ui.js`, `lesson-tools.js`, `profile.js`, `search.js`, `pwa.js` (10 files, from 14).
Before every deploy of a step: search the whole real repo (not only the uploaded part) for the old file names, for example `/shared/data.js`, and run debug.html "Latest changes".

**Next, small batches**
-1. **Shared folder picker for the admin tools** (was planned as 0.0.56): one "choose project folder" step for all tools in `tools/index.html`.
-2. **CSP flag (not fixed on purpose):** every page has about 3 inline `<script>` blocks (pre-paint theme, `window.I18N`, module loader) and `debug.html` has inline `onclick`. With `script-src 'self'` enforced they would all be blocked. Needs hashes/nonces or external files first (see item 2 and Later).
0. **Assessment follow-ups** (from the 0.0.54 review): (a) memoised `load()` in `store.js`, with a test first; (b) merge guest progress into a new account on sign-up; (c) done in 0.0.57; (d) Supabase stub `getUser()` must not throw; (e) replace `alert`/`prompt` in `ui.js` and `lesson-tools.js` with in-page notices; (f) a "who does what" map in `README.md`.
1. **Philo: the four section programmes** (Economy, Maths, Sciences, Letters) for Years 3 and 4: real module/lesson structure instead of the shared one.
2. **Lesson template from your sample pages**: one final look for Arabic and Philo lessons; the generator then writes it. After that, the Content-Security-Policy can be enforced (scripts in external files).
3. **Philo print layout, round 2**: adjust after you try printing real lessons (send a screenshot of the preview).
4. **Arabic print layout** (same idea as Philo), if wanted.
5. **Search, round 2**: search inside lesson text, "recent searches", count a visit when a result is opened.
6. **Lesson conversion, next**: remaining lessons and modules of each Year 1 category (reuse the kits), then other years. Supply `images/tahaddum_al_aasab.png` for the Communication lesson. Enable the next-lesson links when lesson 2 exists.
7. **Content to check with the author** (not changed): Literature answer 1 ("5-12" vs 5-10, typo "منتتفض"); Language Ex. 4 item 2; Rhetoric header placeholders "غير معروف"; Writing typo "اكمس" and the verse "حمن/حوان".
8. `offline.html`: add `data-back` to its back link (send the file).
9. **Port from the old dashboard**: external-link cards (31), animation creator.
10. Year 7 key rename `year7/module1` → `y7b/module1` where old data still exists.
11. Replace placeholder lessons with real content as it is written.
12. Review privacy page section 4 wording and the terms text before real accounts.

**Later**
- Move accounts, progress and counters to **Supabase** (login, real `official_registered`, shared counters); see `docs/SUPABASE.md`. Before that: consent for minors (birthday is personal data), e-mail change flow, account deletion, "forgot password", photo storage, server-side validation, rewrite privacy sections 1, 2, 5.
- Enforce the Content-Security-Policy (after item 2).

## 3. Abandoned / parked

**Abandoned (decided not to do)**
- `edu-dash-batch5.zip`, the CSP build: do not use it; the used build is `edu-dash-batch5-search-print.zip`.
- Never port `ED-general-encrypted-backup.js`.
- Terminal scripts `add-app.mjs`, `check-links.mjs`, `resolve-og.mjs`: replaced by `tools/add-app.html` and `tools/build.mjs`.
- More merges of shared files, judged not worth it at the 0.0.46 review (the owner asked for more merges in 0.0.48, see To do item 0; the items below stay unmerged on purpose): `account.js` + `profile.js` (every page would load both), `lesson-tools.js` / `search.js` into other files (they load only where needed), `pwa.js` into `register-sw.js` (plain script vs module, tests name the file), `include.js` (a plain script that must run before the modules), `i18n.js` / `dom.js` / `ui.js` into each other (lesson pages import them by exact path). `avatar.js` stays because `auth.js` needs its helpers.

**Parked on purpose**
- Admin console, push notifications, analytics.
- Placeholder lessons stay (they keep the curriculum complete).
- The `official_registered` gate for printing is client-side only (hides the feature; real protection comes with Supabase).
- Counters are per device.
- `sw.js` VERSION is bumped by hand at each delivery. A letter suffix (v29b) marks a tiny change or an empty deploy used to test updates; v29 and v29b are the same code.
- Version numbers: `versions.log` entries are `0.0.N`; a letter (0.0.55a) is a second batch under the same number and is skipped by the tools that read the latest version.
- Keep out of the deployed site (owner is removing them from the repo): `docs/`, `tools/`, `shared/debug.html`, `TRACKING-*.txt`.

## 4. Open items for you

- Make sure `/shared/install.js` and `/shared/palette.js` are not in the published folder (debug.html warns).
- Check that the old files are gone from the repo: `pwa-status.js`, `net.js`, `version.js`, `auth-modal.js`, `auth-modal.i18n.js`, `auth-signup.js`, `welcome.js`, the root `lesson-generator.html`, `add-app.mjs`, `check-links.mjs`, `resolve-og.mjs`.
- Do not deploy these working files: `.git/`, `.xfer/`, `_dev/`, `CHANGES*.diff`, `BATCH*-NOTES.txt`, `BATCHES-TEST.txt`, `road-plan.txt`, `docs/all files.txt`, `arabic/tools/templates/`.
- `docs/all files.txt` still lists `install.js` and `palette.js` (it is a working file; refresh when convenient).

## 5. Rules

- Year 7 id is `y7b` everywhere.
- Development phase: resetting sessions and progress is fine.
- Small batches, files delivered with their original paths, test in the browser with `/shared/debug.html`.
- Never type the footer version in a page: leave "Version" and let `shared/pwa.js` fill it.
