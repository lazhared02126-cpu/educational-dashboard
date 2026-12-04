# Edu Dash — many installable PWAs on one Netlify site
Single origin (`edu-dash.netlify.app` or your custom domain). Each app under
`/<appId>/` has its own manifest (`id`, `start_url`, `scope`) → each installs
to the home screen separately.
## Deploy (GitHub → Netlify)
1. Push this repo to GitHub.
2. Netlify → Add new site → Import from GitHub.
3. Build command: *(empty)*. Publish directory: `.`  (already set in `netlify.toml`).
4. Deploy.
## Add an app
    node tools/add-app.mjs math "Math Edu" en ltr "#c0392b"
Arguments: `<id> "<Name>" [lang en|fr|ar] [dir ltr|rtl] [theme #hex]` (keep the quotes). Add `--dry-run` to preview
without writing anything. The id is lowercase letters, digits, hyphens.

The script:
- creates `math/` (index, header/footer, manifest, `assets/css/styles.css` copied from the Arabic look with your
  colour, `assets/js/app.js`, empty `assets/icons/`, a `sample-module/`), all in the current conventions;
- registers the app in `apps.json` (the only list of apps, including the launcher card text);
- patches `shared/i18n.js` (`footer.math`), the "Visit also" link in every other app's footer, `sw.js` (shell files +
  `VERSION`);
- prints what is left for you. Each edit is skipped when already done.

Left for you: the 4 icons (96, 144, 192, 512 px PNG in `math/assets/icons/`), the card text and `footer.math` translations,
the real home page, a `versions.log` entry. Only for apps with a curriculum: `tools/lesson-generator.html`,
`shared/lesson-tools.js` (`loadCurriculum`) and `shared/debug.html` still list `arabic` and `philo`.
Full detail: `road-plan.txt`, section C1.

### Add an app without the terminal: `tools/add-app.html`
Double-click `tools/add-app.html` (works offline, nothing is uploaded; admin use only). 1) "Choose project folder" and pick the
folder that contains `apps.json`. 2) Fill id, name, language, direction, colour. 3) "Preview" lists the new and modified files
(click one to read it) and the "Still to do" list. 4) "Download ZIP", unzip it in the project folder and overwrite;
in Chrome or Edge you can instead press "Write into the project folder". It makes exactly the same files and edits as the script.

### Add an app on Windows with the terminal (step by step)
1. **Install Node.js once.** Go to https://nodejs.org, download the **LTS** installer, run it, keep the defaults.
   Restart the computer or close and reopen your terminal afterwards.
2. **Open a terminal in the project folder.** In File Explorer open the folder that contains `apps.json`
   (the repo root, `educational-dashboard`). Click the address bar, type `powershell`, press Enter.
   A blue window opens already inside that folder. (Or right-click an empty area > "Open in Terminal".)
3. **Check Node works:** type `node --version` and press Enter. You should see something like `v22.x.x`.
   If you see "node is not recognized", reopen the terminal or reinstall Node.
4. **Preview first (safe):**
       node tools/add-app.mjs math "Math Edu" en ltr "#c0392b" --dry-run
   Nothing is written. Read the list of what would be done.
5. **Run it for real:**
       node tools/add-app.mjs math "Math Edu" en ltr "#c0392b"
   Put the name and the colour in quotes. The `#` colour must have 6 characters.
6. **Read the end of the output**: "Done" lists what was created or edited, "Still to do by hand" lists your tasks.
7. **Add the icons** to `math\assets\icons\`.
8. **Look at it:** `npx serve .` then open http://localhost:3000/math/ in the browser (stop the server with Ctrl+C).
9. **Check:** `node tools/check-links.mjs` should report no error once the icons exist.
10. **Publish:** commit and push to GitHub; Netlify deploys by itself.
Tips: use your project in Git (or a copy) so you can undo; an error such as "already exists" means that id was
already created; to start over, delete the `math` folder and undo the changes to `apps.json`,
`shared/i18n.js`, `sw.js` and the footers (`git restore <file>`).

## Icons (you provide)
`<app>/assets/icons/icon-96x96.png`, `icon-144x144.png`, `icon-192x192.png`,
`icon-512x512.png` — square PNG. Add maskable variants later if desired.
## File contracts (short)
- **Partials**: `<div data-include="/absolute/path.html"></div>` — resolved
  by `shared/include.js` before the `partials:ready` event fires.
- **Translations**: each HTML page sets `window.I18N = { key: {en,fr,ar} }`
  and tags elements with `data-i18n="key"` (or `data-i18n-attr="aria-label:key"`
  for attributes). Missing keys fall back to the element's current text.
- **Storage**: always via `prefs.*` or `appData.*` from `shared/store.js`.
  Namespace: cross-app `edu:*`, per-app `<appId>:*`. Never call
  `localStorage` directly from page scripts.
- **Auth**: only via `shared/auth.js`. `edu:session` is managed by it alone.
- **Header controls**: IDs `#theme-btn`, `#lang-sel`, `#user-chip`,
  `#install-btn` are auto-wired by `initHeader()` / `initInstallButton()`.
## Offline + updates
- HTML / CSS / JS / JSON: **network-first** → new deploys visible on next
  visit; every visited page cached offline.
- Images / fonts: **stale-while-revalidate** → fast, refreshed in background.
- Partials are cached when first fetched (i.e. first time a page using them
  is viewed online). A page that has never been opened online is *not* offline-
  available — its partials don't exist yet. This is intentional; the SW's
  `SHELL` covers the shared bootstrap.
- Service worker takes over immediately (`skipWaiting` + `clients.claim`).
- Bump `VERSION` in `sw.js` **only** when you change SW logic or need to
  purge the whole cache. Content edits do not need a bump.
## Adding nested pages
Drop files anywhere under `<app>/`, e.g. `/arabic/y1s/catLiterature/module1/AH_1SY_literature_module1_lesson1.html`.
Easiest: add the lesson to the app's `data_curriculum.js`, then generate the page with `tools/lesson-generator.html`.
A lesson page:
- `<body data-lesson="<file name>" data-module="catX/moduleN">`
- header/footer through `data-include`; `window.I18N` + `data-i18n` for every interface text
- `/shared/include.js`, `/register-sw.js`, then `initHeader()` / `initInstallButton()` and
  `import('/shared/lesson-tools.js')` (PDF + Share)
- `module.css` + `module.js` (`init(ctx)`) in the module folder, selectors scoped to `[data-module^="catX/"]`,
  no inline styles/handlers, light + dark mode, print rules
Year 1 secondary has one converted sample lesson per category (see `road-plan.txt`, C9b): copy its
`module.css` / `module.js` for the other lessons of that category.
## Test locally
    npx serve .
Open `http://localhost:3000/arabic/`. Service workers require localhost or
HTTPS. DevTools → Application → Manifest / Service Workers / Cache Storage.
Debug cross-app state: open `/shared/debug.html`.
## Important
- Storage (localStorage / IndexedDB / cookies / Cache) is **shared by origin**
  across all apps. Keys are namespaced (`edu:*`, `arabic:*`, `philo:*`, …).
- Uninstalling one app with "clear data" wipes the origin's data for **all**
  apps; offline pages re-cache on the next online visit.
- Auth in `local` mode stores a session in `localStorage['edu:session']` —
  fine for testing, **never** for real credentials. Switch `CONFIG.backend`
  to `'supabase'` when ready; the schema + wiring are documented at the end
  of the setup messages.
## Files at a glance
    versions.log          progression log (last "0.0.N" line = current version shown in footers)
    road-plan.txt         how to add / modify / delete (apps, years, modules, lessons); shared vs own
    docs/TODO.md          status and next steps; docs/SUPABASE.md backend plan
    netlify.toml          headers, CSP (Report-Only), build checks
    apps.json             THE list of apps: launcher cards, service worker, tools (data_apps.js was removed in 0.0.39)
    pages.css             styles of contact.html and the legal pages (replaces contact.css + legal.css, 0.0.40)
    shared/ui.css         dialog, avatar, lesson toolbar + print, search box (replaces 4 css files, 0.0.40)
    index.html            launcher (not installable); offline.html fallback
    register-sw.js        registration for every page
    sw.js                 single root-scoped service worker (SHELL list + VERSION)
    shared/               cross-app modules: config, data, store, auth(+modal), i18n, include, ui,
                          install, pwa-status, net, palette, dom, search, lesson-tools, version, debug.html
    tools/                add-app.mjs, check-links.mjs, resolve-og.mjs, lesson-generator.html, templates/
    <app>/                per app: index, manifest, header/footer, assets, data_curriculum.js, modules
    <app>/<...>/<module>/ per module: module.css, module.js, lesson pages
Current apps: `arabic`, `philo`. The tree below is the original v0.0.7 layout (kept for orientation).
```
repo/
├── versions.log
├── netlify.toml
├── apps.json
├── index.html
├── offline.html
├── register-sw.js
├── sw.js                     v3
├── README.md
├── docs/
│   └── SUPABASE.md
├── tools/
│   └── add-app.mjs
├── shared/
│   ├── config.js
│   ├── store.js
│   ├── auth.js
│   ├── install.js
│   ├── ui.js
│   ├── i18n.js
│   ├── include.js
│   └── debug.html
├── arabic/
│   ├── index.html
│   ├── manifest.webmanifest
│   ├── header.html
│   ├── footer.html
│   ├── assets/
│   │   ├── css/styles.css
│   │   ├── js/app.js
│   │   └── icons/{96,144,192,512}.png   ← you drop these
│   ├── assets/screenshots/{home,lesson}.png   ← optional
│   └── y7b/catLiterature/module1/
│       ├── header.html
│       ├── footer.html
│       ├── styles.css
│       ├── draw.js
│       ├── lesson1.html
│       └── lesson2.html
└── philo/
    ├── index.html
    ├── manifest.webmanifest
    ├── header.html
    ├── footer.html
    ├── assets/
    │   ├── css/styles.css
    │   ├── js/app.js
    │   └── icons/{96,144,192,512}.png   ← you drop these
    ├── assets/screenshots/{home,lesson}.png   ← optional
    └── term1/
        ├── header.html
        ├── footer.html
        ├── styles.css
        ├── writing.js
        └── lesson1.html
```