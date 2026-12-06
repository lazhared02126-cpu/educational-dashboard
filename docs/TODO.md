# Edu Dash — to-do list and status

Last updated: 2026-12-05 (version 0.0.46). Update this file at the end of every batch.
Version history lives in `versions.log`. Live site: https://educ-dash.netlify.app

## 1. What we have now

**Apps and structure**
- Launcher (home) + two apps: **Arabic Edu** and **Philo Edu**, each an installable PWA, working offline.
- One list of apps: `apps.json` only (ids, paths, colours, launcher card text, `"curriculum": true` for apps with lessons; read with `loadApps()` in `shared/config.js`). `data_apps.js` was deleted in 0.0.39. One service worker (`sw.js`).
- Languages: English, French, Arabic (right-to-left). Light and dark mode.

**Batch 1–2 (foundations, accounts)**
- Shared header/footer, install button, language and mode switch.
- Sign-in / register dialog (local, device only for now). Session user can carry `official_registered`.

**Batch 3 (data)**
- One storage place for everything, `edu:data` (`shared/data.js`), with activity events and cross-tab sync.
- Visit and progress counters (device only).

**Batch 4 (safety)**
- `shared/dom.js`: every piece of text is escaped before it reaches the page (no direct innerHTML).
- Content-Security-Policy in **Report-Only** mode (nothing blocked, violations logged).
- Same site address everywhere (`siteUrl`), preview-image fixing at deploy time.

**Lessons**
- Lesson generator (`tools/lesson-generator.html`) and link tester (in `shared/debug.html`).
- Arabic curriculum: about 4440 lesson links, 884 are placeholder pages. Philo curriculum: 172 lessons, all with a page.
- Lesson tools: Download PDF (browser print, A4, header/footer/page numbers, only for `official_registered` users) and Share.

**Batch 5 (this one)**
- Search box above the year cards on both home pages (names in en/fr/ar, accents ignored, placeholders not listed).
- Philo print layout (`@media print` in `philo/assets/css/styles.css`).
- This to-do file.

**Accounts, round 2 (0.0.38)**
- `/profile.html` (+ `shared/profile.js`): edit name, avatar/photo, birthday, role, level, source, language, mode; change password; activity figures. "Profile" link in every header while signed in. The e-mail cannot be changed (account id comes from it).
- One account per e-mail, password checked at sign-in (local test mode only). Birthday added. Photos: any browser-readable image, 20 MB max, saved as small JPEG.
- Lesson pre-paint script and og/canonical host fixed (generator + `tools/build.mjs`). The fixes are applied at every deploy by `tools/build.mjs` (step og); running it once locally (`node tools/build.mjs og`, needs Node) would also fix the files in the repo, optional.
- Before Supabase: birthday = personal data of possible minors (consent, privacy page section 1/2), e-mail change flow, account deletion, "forgot password".

**Year 1 secondary lesson conversion (0.0.29)**
- Converted samples (one per category, each the model for its siblings): Literature, Communication, Language, Rhetoric, Writing (module 1, lesson 1), with category kits `module.css` / `module.js` and links in `arabic/data_curriculum.js`.
- Sign-up (0.0.37): questions + avatar/photo + welcome bar built (local mode, not browser-tested). Before Supabase: photo storage, consent for minors, privacy page update, server-side validation. Local mode now refuses a second sign-up with the same e-mail and checks the password (0.0.38; still test mode, device only).
- Privacy page (0.0.35): `privacyPolicy.html` + `pages.css` (was legal.css). Review section 4 wording; rewrite sections 1, 2, 5 when Supabase accounts go live. Terms page done (0.0.36, old text unchanged; review before real accounts). All footer pages exist.
- Contact page (0.0.32): `contact.html` + `data_contact.js`. Social links ported (0.0.33); images + photo go in `/assets/contact/` (0.0.34). Privacy and Terms pages are still missing (footer links 404).
- `tools/add-app.html` (0.0.31): offline admin page that creates and registers an app. Since 0.0.41 it is the only add-app tool (add-app.mjs removed).
- add-app templates rewritten (0.0.30): current page conventions, registers + patches shared files.
- Docs: `road-plan.txt` has the full "add a new app" guide and the shared-vs-own list; README refreshed.

**Test page:** `/shared/debug.html` → “Run all”, or one batch at a time. Use “Copy report” to send me results.
(“Curriculum links” can time out on Netlify at 180 s; that is not a real failure.)

## 2. Next (small batches)

1. **Philo: the four section programmes** (Economy, Maths, Sciences, Letters) for Year 3 and Year 4: real module/lesson structure instead of the shared one.
2. **Lesson template from your sample pages**: one final look for Arabic and Philo lessons; the generator then writes it. After that, the Content-Security-Policy can be enforced (scripts in external files).
3. **Philo print layout, round 2**: adjust after you try printing real lessons (send a screenshot of the preview).
4. **Arabic print layout** (same idea as Philo), if wanted.
5. **Search, round 2**: search inside lesson text, “recent searches”, count a visit when a result is opened.

6. **Lesson conversion, next**: remaining lessons and modules of each Year 1 category (reuse the kits), then other years. Supply `images/tahaddum_al_aasab.png` for the Communication lesson. Enable the next-lesson links when lesson 2 exists.
7. **Content to check with the author** (not changed): Literature answer 1 ("5-12" vs 5-10, typo "منتتفض"); Language Ex. 4 item 2; Rhetoric header placeholders "غير معروف"; Writing typo "اكمس" and the verse "حمن/حوان".
8. ~~App lists in code~~ **Done in 0.0.39**: `lesson-generator.html`, `lesson-tools.js`, `debug.html`, `build.mjs` and `add-app` read `apps.json`. Still named by hand: footer "Visit also" links, `footer.<id>` strings in `shared/i18n.js`, per-app files in `sw.js` SHELL (all done automatically by `add-app`), and the Philo-only lesson folder layout in the generator.

9. **Step 2 done (0.0.40)**: `shared/ui.css` and `pages.css` replace six small css files. Later: delete the stub files (`shared/auth-modal.css`, `avatar.css`, `lesson-tools.css`, `search.css`, `contact.css`, `legal.css`) once the debug.html test "Shared stylesheets" is green on the live site; optionally add the `ui.css` link to old lesson pages (not needed: lesson-tools.js adds it).

10. **Step 5 done (0.0.41)**: `tools/build.mjs` replaces `check-links.mjs` + `resolve-og.mjs`; `add-app.mjs` removed (add-app.html stays, no Node needed). Delete the three old files after the first green deploy. Check the Netlify deploy log shows both "build og" and "build: links" lines.

11. **Step 3, release 1 done (0.0.42)**: `shared/pwa.js` replaces `pwa-status.js`, `net.js`, `version.js` (only register-sw.js loaded them). Delete those three files. Not merged on purpose: `include.js` (classic script that must run before the modules), `i18n.js`/`dom.js`/`ui.js` (lesson pages import them by exact path). Next: `account.js` (auth-modal, auth-signup, avatar, welcome, profile).

12. **debug.html (0.0.43)**: use "Latest changes" after each release (light), "Quick test" now and then, "Link scan only" only on a good connection.

13. **Step 3, release 2 done (0.0.44)**: `shared/account.js` replaces `auth-modal.js`, `auth-modal.i18n.js`, `auth-signup.js`, `welcome.js`. Delete those four files. `avatar.js` stays (auth.js needs its helpers) and `profile.js` stays (only the profile page loads it). Step 3 is finished; next Step 4 (per-app duplicates).

14. **Back link (0.0.45)**: contact / privacy / terms / profile return to the page you came from. `offline.html` still needs `data-back` on its link (send me the file).

15. **Fewer shared files (0.0.46)**: `install.js` is merged into `ui.js` and `palette.js` into `config.js` (17 -> 15 JS files in `shared/`). Pages and lessons import `initInstallButton` from `/shared/ui.js`; `index.html` imports `applyCardPalettes` from `/shared/config.js`. The old files are in `_dev/shared/`. `sw.js` is now `v24`.

## 3. Later

- Move accounts, progress and counters to **Supabase** (login, real `official_registered`, shared counters). Today everything stays on the device.
- Year 7 key rename `year7/module1` → `y7b/module1` where old data still exists.
- Replace placeholder lessons with real content as it is written.
- Old pages cleanup (see section 5).
- Admin console, push notifications, analytics (parked on purpose).
- Enforce the Content-Security-Policy (after item 2 above).

## 4. Parked / keep as is

- Placeholder lessons stay (they keep the curriculum complete).
- `official_registered` gate for printing is client-side only (hides the feature; real protection comes with Supabase).
- `sw.js` VERSION is bumped by hand at each delivery (now `v18`).
- Counters are per device.
- Never port `ED-general-encrypted-backup.js`.

## 5. Open items for you

- Delete the old root `lesson-generator.html` (the real one is `tools/lesson-generator.html`).
- Do not deploy these (working files): `.git/`, `.xfer/`, `CHANGES*.diff`, `BATCH*-NOTES.txt`, `BATCHES-TEST.txt`, `road-plan.txt`, `docs/all files.txt`, `arabic/tools/templates/`.
- Do not use the old zip `edu-dash-batch5.zip` (the abandoned CSP build). Use `edu-dash-batch5-search-print.zip`.

## 6. Rules

- Year 7 id is `y7b` everywhere.
- Development phase: resetting sessions and progress is fine.
- Small batches, files delivered with their original paths, test in the browser with `/shared/debug.html`.
