#!/usr/bin/env node
// tools/add-app.mjs — create a new app and plug it into the shared site.
//
// Usage (run from the repo root, the folder that contains apps.json):
//   node tools/add-app.mjs <id> "<Name>" [lang] [dir] [theme] [--dry-run]
//   node tools/add-app.mjs math "Math Edu" en ltr "#c0392b"
//   node tools/add-app.mjs math "Math Edu" en ltr "#c0392b" --dry-run     (shows what would happen, writes nothing)
//
//   <id>     lowercase letters, digits, hyphens. Becomes the folder, the URL (/math/) and the storage key.
//   <Name>   name shown in the header, the launcher card and the install prompt.
//   lang     en | fr | ar (default en)      dir  ltr | rtl (default ltr)      theme  6-digit hex colour
//
// What it does (v0.0.29):
//   1. Creates <id>/ : index.html, header.html, footer.html, manifest.webmanifest,
//      assets/css/styles.css (copy of the Arabic app look, with your colour), assets/js/app.js,
//      assets/icons/ (empty), sample-module/ (header, footer, styles, draw.js, lesson1.html).
//   2. Registers the app in apps.json, the ONE list of apps (id, colours, launcher card text en/fr/ar). Nothing else lists apps:
//      the launcher, shared/config.js loadApps(), the service worker and the tools all read apps.json.
//   3. Patches the files that still name apps (each one is skipped if already done):
//        shared/i18n.js            footer.<id> string
//        <other app>/footer.html   "Visit also" link to the new app
//        sw.js                     SHELL files of the new app + VERSION raised
//   4. Prints what is left for you (icons, texts, versions.log ...).
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const DEVELOPER = 'Mejri Ziad';          // footer credit, same text as the other apps (shared/lesson-tools.js has the same constant)
const argv = process.argv.slice(2);
const DRY = argv.includes('--dry-run');
if (argv.includes('--help') || argv.includes('-h')) {
  console.log('Usage: node tools/add-app.mjs <id> "<Name>" [lang] [dir] [theme] [--dry-run]\nExample: node tools/add-app.mjs math "Math Edu" en ltr "#c0392b"');
  process.exit(0);
}
const [id, name, lang = 'en', dir = 'ltr', theme = '#334155'] = argv.filter((a) => !a.startsWith('--'));
const die = (m) => { console.error('\n✗ ' + m + '\n'); process.exit(1); };
if (!id || !name) die('Usage: node tools/add-app.mjs <id> "<Name>" [lang] [dir] [theme] [--dry-run]\n  Example: node tools/add-app.mjs math "Math Edu" en ltr "#c0392b"');
if (!/^[a-z0-9-]+$/.test(id)) die('The id must be lowercase letters, digits and hyphens only (example: math).');
if (['shared', 'tools', 'docs', 'assets', 'node_modules', 'offline', 'index'].includes(id)) die(`"${id}" is reserved, choose another id.`);
if (!['en', 'fr', 'ar'].includes(lang)) die('lang must be en, fr or ar.');
if (!['ltr', 'rtl'].includes(dir)) die('dir must be ltr or rtl.');
if (!/^#[0-9a-fA-F]{6}$/.test(theme)) die('theme must be a 6-digit hex colour such as "#334155" (keep the quotes in PowerShell).');

const root = process.cwd();
const appDir = path.join(root, id);
if (existsSync(appDir)) die(`The folder ${id}/ already exists.`);
for (const f of ['apps.json']) {
  if (!existsSync(path.join(root, f))) die(`${f} not found. Open the terminal IN the project folder (the one that contains apps.json).`);
}
const readAppsJson = async () => JSON.parse(await readFile(path.join(root, 'apps.json'), 'utf8'));
const existingApps = (await readAppsJson()).apps || [];
if (existingApps.some((a) => a.id === id)) die(`apps.json already has an app with id ${id}.`);
// ── helpers ───────────────────────────────────────────────
const q = (s) => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
const eolOf = (s) => (s.includes('\r\n') ? '\r\n' : '\n');
const withEol = (s, e) => s.replace(/\r?\n/g, e);
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(v * (1 - t) + hex(b)[i] * t).toString(16).padStart(2, '0')).join('');
const short = name.replace(/\s+Dashboard$/i, '');
const done = [];
const todo = [];
const rel = (p) => path.relative(root, p).split(path.sep).join('/');
async function put(p, content) {
  if (!DRY) { await mkdir(path.dirname(p), { recursive: true }); await writeFile(p, content); }
}
// Edit an existing file. fn(source) returns the new source, the same source (nothing to do) or null (place not found).
async function patch(file, label, fn) {
  const p = path.join(root, file);
  if (!existsSync(p)) { todo.push(`${file}: not found, ${label} by hand`); return; }
  const src = await readFile(p, 'utf8');
  const out = fn(src, eolOf(src));
  if (out === null) { todo.push(`${file}: could not find the place to ${label}: do it by hand (road-plan.txt, C1)`); return; }
  if (out === src) { done.push(`${file}: already up to date`); return; }
  await put(p, out);
  done.push(`${file}: ${label}`);
}

// ── page pieces (same conventions as arabic/ and philo/) ───────────────
const PREPAINT = `<script>
    try {
      const p = (JSON.parse(localStorage.getItem('edu:data') || 'null') || {}).prefs || {};
      const m = p.mode || JSON.parse(localStorage.getItem('edu:mode') || '"light"');
      const l = p.lang || JSON.parse(localStorage.getItem('edu:lang') || '"${lang}"');
      document.documentElement.dataset.mode = m;
      document.documentElement.lang = l;
      document.documentElement.dir  = l === 'ar' ? 'rtl' : 'ltr';
    } catch {}
  </script>`;
const COMMON_I18N = `'app.title':         { en: ${q(short)}, fr: ${q(short)}, ar: ${q(short)} },
      'nav.signin':        { en: 'Sign in',              fr: 'Connexion',                 ar: 'تسجيل الدخول' },
      'nav.install':       { en: 'Install',              fr: 'Installer',                 ar: 'تثبيت' },
      'nav.addHome':       { en: 'Add to Home',          fr: 'Ajouter à l\u2019accueil',  ar: 'أضف للشاشة' },
      'nav.lang':          { en: 'Language',             fr: 'Langue',                    ar: 'اللغة' },
      'nav.theme':         { en: 'Toggle theme',         fr: 'Changer de thème',          ar: 'تبديل المظهر' },
      'nav.statusOnline':  { en: 'Online',               fr: 'En ligne',                  ar: 'متصل' },
      'nav.statusOffline': { en: 'Offline',              fr: 'Hors ligne',                ar: 'غير متصل' },
      'footer.version':         { en: 'Version',                  fr: 'Version',                  ar: 'الإصدار' },
      'footer.copy':            { en: ${q(short)}, fr: ${q(short)}, ar: ${q(short)} },
      'footer.confidentiality': { en: 'Confidentiality Policy',   fr: 'Politique de confidentialité', ar: 'سياسة الخصوصية' },
      'footer.terms':           { en: 'Terms of Use',             fr: 'Conditions d\u2019utilisation', ar: 'شروط الاستخدام' },
      'footer.contact':         { en: 'Contact',                  fr: 'Contact',                  ar: 'اتصل بنا' },
      'footer.developer':       { en: ${q('Developed by: ' + DEVELOPER)}, fr: ${q('Développé par : ' + DEVELOPER)}, ar: ${q('طُوِّر بواسطة: ' + DEVELOPER)} },
      'footer.hosted':          { en: 'Hosted on GitHub and Netlify', fr: 'Hébergé sur GitHub et Netlify', ar: 'مستضاف على GitHub وNetlify' }`;
const headHtml = (title, extraLinks, i18nExtra) => `<!doctype html>
<html lang="${lang}" dir="${dir}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${title}</title>
  <meta name="theme-color" content="${theme}">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-title" content="${short}">
  <link rel="manifest" href="/${id}/manifest.webmanifest">
  <link rel="icon" href="/${id}/assets/icons/icon-96x96.png" sizes="96x96" type="image/png">
  <link rel="apple-touch-icon" href="/${id}/assets/icons/icon-192x192.png">
  <link rel="stylesheet" href="/${id}/assets/css/styles.css">${extraLinks}

  ${PREPAINT}

  <script>
    window.I18N = {
      ${COMMON_I18N},
${i18nExtra}
    };
  </script>
</head>`;
const indexHtml = `${headHtml(name, '', `
      'app.welcome': { en: 'Welcome', fr: 'Bienvenue', ar: 'مرحباً' },
      'app.sample':  { en: 'Open the sample module', fr: 'Ouvrir le module d\\u2019exemple', ar: 'افتح الوحدة التجريبية' }`)}
<body>
  <div data-include="/${id}/header.html"></div>

  <main>
    <h1 data-i18n="app.welcome">Welcome</h1>
    <p><a href="/${id}/sample-module/lesson1.html" data-i18n="app.sample">Open the sample module</a></p>
  </main>

  <div data-include="/${id}/footer.html"></div>

  <script src="/shared/include.js"></script>
  <script src="/register-sw.js" defer></script>
  <script type="module">
    import { initHeader }        from '/shared/ui.js';
    import { initInstallButton } from '/shared/install.js';
    import '/shared/i18n.js';
    import { trackVisit }        from '/${id}/assets/js/app.js';
    initHeader(); initInstallButton(); trackVisit();
  </script>
</body>
</html>
`;
const langOpts = [lang, ...['ar', 'fr', 'en'].filter((l) => l !== lang)]
  .map((l) => `        <option value="${l}" lang="${l}">${{ ar: 'العربية', fr: 'Français', en: 'English' }[l]}</option>`).join('\n');
const headerHtml = `<header class="app-header">
  <div class="app-header__inner">
    <h1 class="app-header__title">
      <img src="/${id}/assets/icons/icon-96x96.png"
           alt="" width="26" height="26"
           class="app-header__icon">
      <span data-i18n="app.title">${short}</span>
    </h1>

    <div class="app-header__controls">
      <span class="app-header__status" title="Online">
        <span class="status-dot"></span>
      </span>

      <button id="install-btn" type="button" hidden
              class="header-btn"
              data-i18n="nav.install">Install</button>

      <select id="lang-sel" class="lang-select"
              aria-label="Language"
              data-i18n-attr="aria-label:nav.lang">
${langOpts}
      </select>

      <button id="theme-btn" type="button"
              class="theme-toggle"
              aria-label="Toggle theme"
              data-i18n-attr="aria-label:nav.theme">
        <span class="icon-sun"  aria-hidden="true">☀</span>
        <span class="icon-moon" aria-hidden="true">☽</span>
      </button>

      <button id="user-chip" type="button"
              class="header-btn"
              data-i18n="nav.signin">Sign in</button>
    </div>
  </div>
</header>
`;
const visitLink = (appId, appName) => `    <a data-app-link="${appId}" href="/${appId}/" target="_blank" rel="noopener noreferrer"
       data-i18n="footer.${appId}">${appName} ↗</a>`;
const footerHtml = `<footer class="app-footer">
  <nav class="app-visit" aria-labelledby="visit-also-label">
    <span id="visit-also-label" data-i18n="footer.visitAlso">Visit also:</span>
${existingApps.map((a) => visitLink(a.id, a.short_name || a.name)).join('\n')}
  </nav>
  <div class="app-footer__grid">
    <div class="app-footer__col">
      <span data-i18n="footer.version">Version</span>
      <span data-i18n="footer.copy">${short}</span>
    </div>

    <div class="app-footer__col app-footer__col--links">
      <a href="/privacyPolicy.html" data-i18n="footer.confidentiality">Confidentiality Policy</a>
      <a href="/termsOfUse.html"    data-i18n="footer.terms">Terms of Use</a>
      <a href="/contact.html"       data-i18n="footer.contact">Contact</a>
    </div>

    <div class="app-footer__col app-footer__col--dev">
      <span data-i18n="footer.developer">Developed by: ${DEVELOPER}</span>
      <span data-i18n="footer.hosted">Hosted on GitHub and Netlify</span>
    </div>
  </div>
</footer>
`;
const manifest = {
  id: `/${id}/`, name, short_name: short, lang, dir,
  start_url: `/${id}/`, scope: `/${id}/`,
  display: 'standalone', orientation: 'any',
  launch_handler: { client_mode: 'navigate-existing' },
  theme_color: theme, background_color: '#f5f1eb',
  categories: ['education'],
  icons: [96, 144, 192, 512].map((s) => ({
    src: `/${id}/assets/icons/icon-${s}x${s}.png`,
    sizes: `${s}x${s}`, type: 'image/png', purpose: 'any'
  })),
  shortcuts: [
    { name: 'Sample module', short_name: 'Sample',
      url: `/${id}/sample-module/lesson1.html`,
      icons: [{ src: `/${id}/assets/icons/icon-96x96.png`, sizes: '96x96' }] }
  ]
};

// styles.css: a copy of the look of an existing app (header, footer, buttons, theme, focus, accessibility),
// with this app's colour. Falls back to a short built-in sheet when no app can be copied.
let appCss = null;
for (const src of ['arabic', ...existingApps.map((a) => a.id)]) {
  const f = path.join(root, src, 'assets/css/styles.css');
  if (existsSync(f)) {
    appCss = (await readFile(f, 'utf8'))
      .replace(/--brand:\s*#[0-9a-fA-F]{6};/, `--brand: ${theme};`)
      .replace(/--brand-rgb:\s*[\d,\s]+;/, `--brand-rgb: ${hex(theme).join(', ')};`)
      .replace(/^\/\*[^\n]*\*\//, `/* ${id} — app-level styles (copied from ${src}/, colour ${theme}). Module-level styles live in the module folder. */`);
    break;
  }
}
if (!appCss) {
  todo.push(`${id}/assets/css/styles.css: no existing app stylesheet to copy, only a minimal one was written. Copy arabic/assets/css/styles.css over it.`);
  appCss = `/* ${id} — minimal fallback. Needs the shared theme variables (see road-plan.txt, C1 step 3). */
:root { --brand: ${theme}; --brand-rgb: ${hex(theme).join(', ')}; --bg:#f5f1eb; --fg:#1e293b; --card:#fff; --line:#e2dcd4; --muted:#526479;
  --accent:#4a7fd9; --focus:#1d4ed8; --link:#2f63bf; --font-stack: system-ui, -apple-system, "Segoe UI", "Noto Sans Arabic", sans-serif; }
html[data-mode="dark"] { --bg:#171a20; --fg:#e2e4ea; --card:#23262f; --line:#32353e; --muted:#b0b5c2; --focus:#9cc2ff; --link:#7aafff; }
* { box-sizing: border-box; }
body { margin:0; min-height:100dvh; background:var(--bg); color:var(--fg); font-family:var(--font-stack); }
a { color: var(--link); }
:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
main { max-width: 720px; margin: 0 auto; padding: 1.25rem; }
`;
}
const appJs = `// ${id}/assets/js/app.js — app entry helpers.
// Storage goes only through shared/store.js. Never touch localStorage directly.
import { appData, activity } from '/shared/store.js';
const APP = '${id}';
/** Increment and return the per-device visit counter for this app. */
export async function trackVisit() {
  const n = ((await appData.get(APP, 'visits', 0)) || 0) + 1;
  await appData.set(APP, 'visits', n);
  activity.track(APP, 'visit');
  return n;
}
/** Read the progress object of a module (e.g. 'sample-module'). */
export async function getProgress(moduleId) {
  return (await appData.get(APP, \`progress:\${moduleId}\`, {})) || {};
}
/** Merge a patch into the module's progress object and save it. */
export async function setProgress(moduleId, patch) {
  const next = { ...(await getProgress(moduleId)), ...patch };
  await appData.set(APP, \`progress:\${moduleId}\`, next);
  activity.track(APP, 'progress');
  return next;
}
`;
const moduleHeader = `<nav class="mod-hdr">
  <a href="/${id}/">← <span data-i18n="mod.back">Back to ${short}</span></a>
</nav>
`;
const moduleFooter = `<div class="mod-ftr">
  <small data-i18n="mod.copy">${short} · sample module</small>
</div>
`;
const moduleCss = `/* Sample module styles. Scope everything to this module so other pages are not affected. */
[data-module="sample-module"] .mod-hdr { padding: .75rem 1.25rem; border-bottom: 1px solid var(--line); }
[data-module="sample-module"] .mod-hdr a { text-decoration: none; }
[data-module="sample-module"] .mod-ftr { margin-top: 1.5rem; padding-inline: 1.25rem; color: var(--muted); }
[data-module="sample-module"] canvas {
  display: block; width: 100%; height: 320px; max-width: 100%;
  background: var(--card); border: 1px solid var(--line); border-radius: 12px;
}
`;
const moduleJs = `// Sample module JS (canvas drawing). Import it only on pages that need it.
export function attachCanvas(canvas) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width  = Math.round(rect.width  * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.scale(dpr, dpr);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--fg').trim() || '#000';
  let drawing = false;
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  canvas.addEventListener('pointerdown', (e) => {
    drawing = true;
    ctx.beginPath();
    ctx.moveTo(...pos(e));
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    ctx.lineTo(...pos(e));
    ctx.stroke();
  });
  const end = () => { drawing = false; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
}
`;
const lessonHtml = `${headHtml('Lesson 1 — ' + name, `
  <link rel="stylesheet" href="/${id}/sample-module/styles.css">`, `
      'page.title':  { en: 'Lesson 1 — Drawing', fr: 'Leçon 1 — Dessin', ar: 'الدرس الأول — الرسم' },
      'lesson.hint': { en: 'Draw with the pointer.', fr: 'Dessinez avec le pointeur.', ar: 'ارسم بمؤشر الفأرة أو الإصبع.' },
      'lesson.clear':{ en: 'Clear', fr: 'Effacer', ar: 'مسح' },
      'mod.back':    { en: ${q('Back to ' + short)}, fr: ${q('Retour à ' + short)}, ar: ${q('العودة إلى ' + short)} },
      'mod.copy':    { en: ${q(short + ' · sample module')}, fr: ${q(short + ' · module exemple')}, ar: ${q(short + ' · وحدة تجريبية')} }`)}
<body data-lesson="sample-module-lesson1" data-module="sample-module">
  <div data-include="/${id}/header.html"></div>
  <div data-include="/${id}/sample-module/header.html"></div>

  <main>
    <h1 data-i18n="page.title">Lesson 1 — Drawing</h1>
    <p data-i18n="lesson.hint">Draw with the pointer.</p>
    <canvas id="board" aria-label="Drawing board"></canvas>
    <p><button id="clear" class="btn" data-i18n="lesson.clear" type="button">Clear</button></p>
  </main>

  <div data-include="/${id}/sample-module/footer.html"></div>
  <div data-include="/${id}/footer.html"></div>

  <script src="/shared/include.js"></script>
  <script src="/register-sw.js" defer></script>
  <script type="module">
    import { initHeader }        from '/shared/ui.js';
    import { initInstallButton } from '/shared/install.js';
    import '/shared/i18n.js';
    import { attachCanvas }      from '/${id}/sample-module/draw.js';
    initHeader(); initInstallButton();
    import('/shared/lesson-tools.js');          // PDF + Share buttons and print header/footer
    const canvas = document.getElementById('board');
    attachCanvas(canvas);
    document.getElementById('clear').addEventListener('click', () => {
      canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    });
  </script>
</body>
</html>
`;

// ── 1. write the app folder ────────────────────────────────
console.log(DRY ? `\nDRY RUN: nothing will be written.\n` : '');
const files = {
  'index.html': indexHtml, 'header.html': headerHtml, 'footer.html': footerHtml,
  'manifest.webmanifest': JSON.stringify(manifest, null, 2) + '\n',
  'assets/css/styles.css': appCss, 'assets/js/app.js': appJs,
  'sample-module/header.html': moduleHeader, 'sample-module/footer.html': moduleFooter,
  'sample-module/styles.css': moduleCss, 'sample-module/draw.js': moduleJs, 'sample-module/lesson1.html': lessonHtml
};
if (!DRY) await mkdir(path.join(appDir, 'assets/icons'), { recursive: true });
for (const [f, c] of Object.entries(files)) await put(path.join(appDir, f), c);
done.push(`${id}/ created (${Object.keys(files).length} files + empty assets/icons/)`);

// ── 2. registry: apps.json (the only list of apps) ──
{
  const appsPath = path.join(root, 'apps.json');
  const data = await readAppsJson();
  data.apps.push({
    id, name, short_name: short, path: `/${id}/`, lang, dir, theme_color: theme, icon: `/${id}/assets/icons/icon-192x192.png`,
    lightModePalette: { accent: theme, iconBg: mix(theme, '#ffffff', 0.9) },
    darkModePalette:  { accent: mix(theme, '#ffffff', 0.45), iconBg: mix(theme, '#0f1216', 0.85) },
    en: { name, description: 'Lessons and activities for ' + name + '.' },   // launcher card: write the real texts later
    fr: { name, description: 'Leçons et activités pour ' + name + '.' },
    ar: { name, description: 'دروس وأنشطة لـ ' + name + '.' }
  });
  data.apps.sort((a, b) => a.id.localeCompare(b.id));
  await put(appsPath, JSON.stringify(data, null, 2) + '\n');
  done.push('apps.json: app added');
}
// ── 3. files that still name the apps ───────────────────────
await patch('shared/i18n.js', `add the footer.${id} string`, (s, e) => {
  if (s.includes(`'footer.${id}'`)) return s;
  const a = s.indexOf('const SHARED_STRINGS');
  const open = a < 0 ? -1 : s.indexOf('{', a);
  if (open < 0) return null;
  const m = /\r?\n\};/.exec(s.slice(open));
  if (!m) return null;
  const body = s.slice(open, open + m.index).replace(/\s+$/, '');
  const t = short + ' ↗';
  return s.slice(0, open) + body + ',' + e + `  'footer.${id}': { en: ${q(t)}, fr: ${q(t)}, ar: ${q(t)} }` + s.slice(open + m.index);
});
for (const a of existingApps) {
  await patch(`${a.id}/footer.html`, `add the "Visit also" link to ${id}`, (s, e) => {
    if (s.includes(`data-app-link="${id}"`)) return s;
    const nav = s.indexOf('app-visit');
    const close = nav < 0 ? -1 : s.indexOf('</nav>', nav);
    if (close < 0) return null;
    const lineStart = s.lastIndexOf('\n', close) + 1;
    return s.slice(0, lineStart) + withEol(visitLink(id, short), e) + e + s.slice(lineStart);
  });
}
await patch('sw.js', 'add the shell files and raise VERSION', (s, e) => {
  const m = /const SHELL = \[([\s\S]*?)\r?\n\];/.exec(s);
  if (!m) return null;
  const want = [`/${id}/header.html`, `/${id}/footer.html`, `/${id}/assets/css/styles.css`, `/${id}/assets/js/app.js`];
  const add = want.filter((f) => !m[1].includes(`'${f}'`));
  if (!add.length) return s;
  const line = '  ' + add.map((f) => `'${f}'`).join(', ');
  let out = s.slice(0, m.index) + `const SHELL = [${m[1].replace(/\s+$/, '')},${e}${line}${e}];` + s.slice(m.index + m[0].length);
  const v = /const VERSION = 'v(\d+)([a-z]*)'/.exec(out);
  if (v) out = out.replace(v[0], `const VERSION = 'v${Number(v[1]) + 1}'`);
  else todo.push('sw.js: VERSION not recognised, raise it by hand');
  return out;
});
// ── report ─────────────────────────────────────────────────
console.log('Done:');
done.forEach((d) => console.log('  ✓ ' + d));
const left = [
  `Put 4 square PNG icons in ${id}/assets/icons/ : icon-96x96.png, icon-144x144.png, icon-192x192.png, icon-512x512.png`,
  `Edit the launcher card text (en/fr/ar) in apps.json and the footer.${id} strings in shared/i18n.js (they only repeat the name for now)`,
  `Add an entry to versions.log (append-only) and update docs/TODO.md`,
  `If the app gets a data_curriculum.js and generated lessons: add "curriculum": true to its entry in apps.json (the lesson generator, lesson-tools, check-links and debug.html then include it by themselves) and add its files to the sw.js SHELL list`,
  `Test: node tools/check-links.mjs, then open /shared/debug.html and press "Run all"`,
  ...todo
];
console.log('\nStill to do by hand:');
left.forEach((l, i) => console.log(`  ${i + 1}. ${l}`));
console.log(DRY ? '\nDry run finished: no file was changed.' : `\nOpen http://localhost:3000/${id}/ after "npx serve ." to see the new app.`);
