#!/usr/bin/env node
// tools/build.mjs — the deploy-time checks and repairs of Edu Dash in ONE script (replaces resolve-og.mjs and check-links.mjs).
// Netlify runs it for you (see [build] command in netlify.toml): node tools/build.mjs --warn-only
// You do not need Node.js on your computer for that. Run it by hand only if you have Node:
//
//   node tools/build.mjs                    both steps, in this order: og, then links
//   node tools/build.mjs og [--dry]         only the preview images + lesson-page repairs   (was resolve-og.mjs)
//   node tools/build.mjs links [flags]      only the consistency checks                     (was check-links.mjs)
//       --warn-only   report problems but always finish with success (what Netlify uses)
//       --strict      also fail on missing lessons flagged placeholder:true
//       --list        print every missing link, not only the first 15
//
// STEP og (was resolve-og.mjs) — picks the best preview image for every lesson page at deploy time.
//   Each generated lesson page has:  <meta name="og-asset-key" content="1SY/literature/module1/section1/lesson3">
//   The script looks for an image, most specific first, and writes it into og:image / twitter:image:
//     arabic/assets/1SY/literature/module1/section1/lesson3.png   (lesson)
//     arabic/assets/1SY/literature/module1/section1.png           (sub-module / section)
//     arabic/assets/1SY/literature/module1.png                    (module)
//     arabic/assets/1SY/literature.png                            (category)
//     arabic/assets/1SY.png                                       (year)
//     arabic/assets/arabic.png                                    (app)   -> last resort: icons/icon-512x512.png
//   With a section of secondary education the key is  3SY/secLit/language/module3/lesson1 .
//   Extensions tried: png, jpg, jpeg, webp. Recommended size 1200x630.
//   It also repairs, in EVERY lesson page (with or without og-asset-key), two things the older generator wrote:
//     - a pre-paint script that read only the removed "edu:mode" / "edu:lang" keys (now reads edu:data prefs first);
//     - the old preview host (https://educational-dashboard-general.netlify.app) -> siteUrl from shared/config.js.
//   Both repairs are idempotent. The apps are read from apps.json.
//
// STEP links (was check-links.mjs) — consistency checks, no dependencies:
//   1. every `link` in each app's data_curriculum.js points to a real file (exact letter case)
//   2. apps.json (the only list of apps) is complete: card text en/fr/ar, palettes, entry page, manifest, icons exist
//   3. manifest start_url / shortcuts / icons exist
//   4. every file in the sw.js SHELL list exists
//   5. no leftover "year7" string inside the app folders (the folder is y7b)
//   6. versions.log has entries, and lesson-tools.js FALLBACK_VERSION matches the latest one
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ARGV = process.argv.slice(2);
const FLAGS = new Set(ARGV.filter((a) => a.startsWith('--')));
const STEPS = ARGV.filter((a) => !a.startsWith('--'));

if (FLAGS.has('--help') || FLAGS.has('-h')) {
  console.log('Usage: node tools/build.mjs [og|links] [--dry] [--warn-only] [--strict] [--list]');
  process.exit(0);
}
for (const s of STEPS) {
  if (s !== 'og' && s !== 'links') { console.error(`build: unknown step "${s}". Use: og, links (or nothing for both).`); process.exit(1); }
}

// ══════════════ step og ══════════════
function stepOg(DRY) {
  const cfg = fs.readFileSync('shared/config.js', 'utf8');
  const SITE = ((cfg.match(/siteUrl:\s*'([^']+)'/) || [])[1] || '').replace(/\/$/, '');
  if (!SITE) { console.warn('build og: siteUrl missing in shared/config.js - skipping og:image resolution (pages keep their current tags).'); return; }
  const EXT = ['png', 'jpg', 'jpeg', 'webp'];
  // Which folders hold lesson pages: every app in apps.json (nothing hardcoded).
  let APP_IDS = [];
  try { APP_IDS = (JSON.parse(fs.readFileSync('apps.json', 'utf8')).apps || []).map((a) => a.id); } catch (e) { console.warn('build og: apps.json cannot be read (' + e.message + ') - no lesson pages checked.'); }
  const has = (rel) => fs.existsSync(rel) && fs.statSync(rel).isFile();

  function walk(dir, out = []) {
    if (!fs.existsSync(dir)) return out;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p, out); else if (e.name.endsWith('.html')) out.push(p);
    }
    return out;
  }
  function resolveImage(app, key) {
    const parts = key.split('/');
    for (let n = parts.length; n >= 1; n--) {
      const base = `${app}/assets/${parts.slice(0, n).join('/')}`;
      for (const x of EXT) if (has(`${base}.${x}`)) return `${base}.${x}`;
    }
    for (const x of EXT) if (has(`${app}/assets/${app}.${x}`)) return `${app}/assets/${app}.${x}`;
    return `${app}/assets/icons/icon-512x512.png`;
  }
  const OLD_HOSTS = ['https://educational-dashboard-general.netlify.app'];
  const PREPAINT = "const p = (JSON.parse(localStorage.getItem('edu:data') || 'null') || {}).prefs || {};";
  // Old pre-paint script: "const m = JSON.parse(localStorage.getItem('edu:mode')..." (no edu:data). New form reads prefs first.
  function fixPrepaint(html) {
    if (!/const m = JSON\.parse\(localStorage\.getItem\('edu:mode'\)/.test(html)) return html;
    return html
      .replace(/([ \t]*)const m = JSON\.parse\(localStorage\.getItem\('edu:mode'\)/, `$1${PREPAINT}\n$1const m = p.mode || JSON.parse(localStorage.getItem('edu:mode')`)
      .replace(/const l = JSON\.parse\(localStorage\.getItem\('edu:lang'\)/, "const l = p.lang || JSON.parse(localStorage.getItem('edu:lang')");
  }
  let changed = 0, seen = 0;
  for (const app of APP_IDS) {
    for (const file of walk(app)) {
      const original = fs.readFileSync(file, 'utf8');
      let html = fixPrepaint(original);
      for (const h of OLD_HOSTS) html = html.split(h).join(SITE);
      const m = html.match(/<meta name="og-asset-key" content="([^"]+)"/);
      if (!m) {
        if (html !== original) { changed++; if (!DRY) fs.writeFileSync(file, html); if (DRY) console.log(`${file}  ->  repaired (no og-asset-key)`); }
        continue;
      }
      seen++;
      const url = `${SITE}/${resolveImage(app, m[1])}`;
      const pageUrl = `${SITE}/${file.split(path.sep).join('/')}`;
      const next = html
        .replace(/(<meta property="og:image" content=")[^"]*(")/, `$1${url}$2`)
        .replace(/(<meta name="twitter:image" content=")[^"]*(")/, `$1${url}$2`)
        .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${pageUrl}$2`)
        .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${pageUrl}$2`);
      if (next !== original) { changed++; if (!DRY) fs.writeFileSync(file, next); }
      if (DRY) console.log(`${file}  ->  ${url}`);
    }
  }
  console.log(`build og: ${seen} lesson pages checked, ${changed} updated${DRY ? ' (dry run, nothing written)' : ''}.`);
}

// ══════════════ step links ══════════════
// returns the number of problems found
function stepLinks(STRICT, WARN_ONLY, LIST) {
  const ROOT = process.cwd();
  // The apps come from apps.json (nothing hardcoded). CURRICULUM_DIRS = the apps marked "curriculum": true.
  let APPS_LIST = [];
  try { APPS_LIST = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps.json'), 'utf8')).apps || []; } catch { /* reported by checkRegistry */ }
  const APP_DIRS = APPS_LIST.map((a) => a.id);
  const CURRICULUM_DIRS = APPS_LIST.filter((a) => a.curriculum).map((a) => a.id);

  const errors = [];
  const warnings = [];
  const info = [];
  const err = (m) => errors.push(m);
  const warn = (m) => warnings.push(m);

  // ── helpers ──────────────────────────────────────────────────────
  const dirCache = new Map();
  function namesIn(dir) {
    if (!dirCache.has(dir)) {
      let list = [];
      try { list = fs.readdirSync(dir); } catch { /* missing folder */ }
      dirCache.set(dir, new Set(list));
    }
    return dirCache.get(dir);
  }

  // True when the URL path is a real file. Compares each segment case-sensitively,
  // so it behaves like Netlify (Linux) even when you run it on Windows or macOS.
  function fileExists(urlPath) {
    const clean = String(urlPath).split('#')[0].split('?')[0];
    let parts = clean.split('/').filter(Boolean);
    if (clean.endsWith('/') || parts.length === 0) parts = [...parts, 'index.html'];
    let dir = ROOT;
    for (const raw of parts) {
      let seg = raw;
      try { seg = decodeURIComponent(raw); } catch { /* keep raw */ }
      if (!namesIn(dir).has(seg)) return false;
      dir = path.join(dir, seg);
    }
    try { return fs.statSync(dir).isFile(); } catch { return false; }
  }

  const readText = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

  // Runs a browser-style script (window.X = ...) in a sandbox and returns the sandbox.
  function runScript(file, rewriteExport) {
    let code = readText(file);
    if (rewriteExport) code = code.replace(/export\s+const\s+CONFIG\s*=/, 'window.CONFIG =');
    const sandbox = { console };
    sandbox.window = sandbox;
    sandbox.self = sandbox;
    vm.createContext(sandbox);
    vm.runInContext(code, sandbox, { filename: file });
    return sandbox;
  }

  function show(label, list) {
    const cut = LIST ? list : list.slice(0, 15);
    cut.forEach((x) => console.log(`    ${label} ${x}`));
    if (list.length > cut.length) console.log(`    … ${list.length - cut.length} more (use --list)`);
  }

  // ── 1. curriculum links ──────────────────────────────────────────
  function collectLinks(node, out, seen) {
    if (!node || typeof node !== 'object' || seen.has(node)) return;
    seen.add(node);
    if (Array.isArray(node)) { node.forEach((n) => collectLinks(n, out, seen)); return; }
    if (typeof node.link === 'string') out.push({ link: node.link, placeholder: node.placeholder === true });
    Object.values(node).forEach((v) => collectLinks(v, out, seen));
  }

  function checkCurriculum(app) {
    const file = `${app}/data_curriculum.js`;
    if (!fileExists(file)) { warn(`${file}: not found, skipped`); return; }
    let cur;
    try { cur = runScript(file).CURRICULUM; } catch (e) { err(`${file}: cannot be evaluated (${e.message})`); return; }
    if (!cur) { err(`${file}: window.CURRICULUM is not defined`); return; }

    const items = [];
    collectLinks(cur, items, new Set());
    const seenLinks = new Set();
    let ok = 0;
    const missingReal = [];
    const missingPlaceholder = [];
    for (const it of items) {
      if (/^https?:/i.test(it.link)) continue;
      if (!it.link.startsWith('/')) { warn(`${file}: relative link "${it.link}" (use absolute paths)`); continue; }
      if (seenLinks.has(it.link)) { warn(`${file}: duplicate link ${it.link}`); continue; }
      seenLinks.add(it.link);
      if (fileExists(it.link)) ok++;
      else (it.placeholder ? missingPlaceholder : missingReal).push(it.link);
    }
    info.push(`${file}: ${seenLinks.size} links, ${ok} found, ${missingReal.length} missing, ${missingPlaceholder.length} missing but flagged placeholder`);
    if (missingReal.length) {
      err(`${file}: ${missingReal.length} link(s) point to files that do not exist (run the lesson generator or fix the link)`);
      show('missing', missingReal);
    }
    if (missingPlaceholder.length) {
      if (STRICT) {
        err(`${file}: ${missingPlaceholder.length} placeholder lesson(s) have no page yet`);
        show('placeholder', missingPlaceholder);
      }
    }
  }

  // ── 2. app registry ──────────────────────────────────────────────
  function checkRegistry() {
    let list;
    try { list = JSON.parse(readText('apps.json')).apps || []; } catch (e) { err(`apps.json: ${e.message}`); return; }
    if (!list.length) err('apps.json: no apps listed');
    const seen = new Set();
    for (const a of list) {
      const w = `apps.json [${a.id}]`;
      if (seen.has(a.id)) err(`${w}: id appears twice`);
      seen.add(a.id);
      if (a.path !== `/${a.id}/`) err(`${w}: path ${a.path} should be /${a.id}/`);
      for (const l of ['en', 'fr', 'ar']) {
        if (!a[l] || !a[l].name || !a[l].description) err(`${w}: launcher card text missing for "${l}" (name + description)`);
      }
      for (const k of ['lightModePalette', 'darkModePalette']) {
        if (!a[k] || !a[k].accent || !a[k].iconBg) err(`${w}: ${k} needs accent and iconBg`);
      }
      if (!fileExists(a.path)) err(`${w}: entry page ${a.path} not found`);
      if (!fileExists(`/${a.id}/manifest.webmanifest`)) err(`${w}: /${a.id}/manifest.webmanifest not found`);
      if (a.icon && !fileExists(a.icon)) err(`${w}: icon ${a.icon} not found`);
      if (a.curriculum && !fileExists(`/${a.id}/data_curriculum.js`)) err(`${w}: marked "curriculum": true but /${a.id}/data_curriculum.js not found`);
    }
    if (fileExists('/data_apps.js')) warn('data_apps.js still exists: apps.json replaced it, delete the file');
    if (/\bapps\s*:\s*\{/.test(readText('shared/config.js'))) warn('shared/config.js still has an apps map: apps.json is the only list now');
    info.push(`registry: ${list.length} app(s) in apps.json (${CURRICULUM_DIRS.length} with a curriculum)`);
  }

  // ── 3. manifests ─────────────────────────────────────────────────
  function checkManifest(app) {
    const file = `${app}/manifest.webmanifest`;
    if (!fileExists(file)) return;
    let m;
    try { m = JSON.parse(readText(file)); } catch (e) { err(`${file}: invalid JSON (${e.message})`); return; }
    const refs = [];
    if (m.start_url) refs.push(['start_url', m.start_url, true]);
    (m.icons || []).forEach((x, i) => x.src && refs.push([`icons[${i}]`, x.src, true]));
    (m.shortcuts || []).forEach((s, i) => {
      if (s.url) refs.push([`shortcuts[${i}] "${s.name || ''}"`, s.url, true]);
      (s.icons || []).forEach((x) => x.src && refs.push([`shortcuts[${i}] icon`, x.src, true]));
    });
    (m.screenshots || []).forEach((x, i) => x.src && refs.push([`screenshots[${i}]`, x.src, false]));
    for (const [name, url, required] of refs) {
      if (/^(https?:|data:)/i.test(url)) continue;
      const abs = url.startsWith('/') ? url : `/${app}/${url.replace(/^\.\//, '')}`;
      if (!fileExists(abs)) (required ? err : warn)(`${file}: ${name} -> ${abs} not found`);
    }
  }

  // ── 4. service worker shell ──────────────────────────────────────
  function checkServiceWorker() {
    if (!fileExists('/sw.js')) { err('sw.js not found'); return; }
    const src = readText('sw.js');
    const m = src.match(/const SHELL = \[([\s\S]*?)\];/);
    if (!m) { warn('sw.js: SHELL list not found, skipped'); return; }
    const list = [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
    let bad = 0;
    for (const p of list) if (!fileExists(p)) { err(`sw.js SHELL: ${p} does not exist`); bad++; }
    const v = src.match(/const VERSION = '([^']+)'/);
    info.push(`sw.js ${v ? v[1] : '?'}: ${list.length} shell files, ${bad} missing`);
  }

  // ── 5. legacy "year7" strings ────────────────────────────────────
  function walk(dir, out) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name.startsWith('.') || e.name === 'node_modules') continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p, out);
      else if (/\.(html|js|mjs|css|json|webmanifest)$/i.test(e.name)) out.push(p);
    }
    return out;
  }
  function checkLegacy() {
    let files = 0;
    for (const app of APP_DIRS) {
      const dir = path.join(ROOT, app);
      if (!fs.existsSync(dir)) continue;
      for (const f of walk(dir, [])) {
        files++;
        const text = fs.readFileSync(f, 'utf8');
        const at = text.search(/\byear7\b/);
        if (at >= 0) err(`${path.relative(ROOT, f)}:${text.slice(0, at).split('\n').length}: legacy "year7" (the folder and keys are y7b)`);
      }
    }
    info.push(`legacy scan: ${files} text files in ${APP_DIRS.join(', ')}`);
  }

  // ── 6. versions.log ──────────────────────────────────────────────
  function checkVersion() {
    if (!fileExists('/versions.log')) { err('versions.log not found'); return; }
    const lines = readText('versions.log').split(/\r?\n/);
    let last = '';
    let first = -1;
    lines.forEach((l, i) => {
      const m = l.match(/^(\d+\.\d+\.\d+)\s/);
      if (m) { last = m[1]; if (first < 0) first = i; }
    });
    if (!last) { err('versions.log: no version entries'); return; }
    const stray = lines.findIndex((l, i) => i > first && /^# ─/.test(l));
    if (stray >= 0) warn(`versions.log:${stray + 1}: a note block sits between entries (move it to docs/TODO.md)`);
    const lt = fileExists('/shared/lesson-tools.js') && readText('shared/lesson-tools.js').match(/FALLBACK_VERSION = '([^']+)'/);
    if (lt && lt[1] !== last) warn(`shared/lesson-tools.js FALLBACK_VERSION ${lt[1]} differs from the latest log entry ${last}`);
    info.push(`versions.log: latest entry ${last}`);
  }

  // ── run ──────────────────────────────────────────────────────────
  function guard(name, fn) {
    try { fn(); } catch (e) { err(`internal error in ${name}: ${e && e.message ? e.message : e}`); }
  }
  CURRICULUM_DIRS.forEach((a) => guard(`curriculum ${a}`, () => checkCurriculum(a)));
  guard('registry', checkRegistry);
  APP_DIRS.forEach((a) => guard(`manifest ${a}`, () => checkManifest(a)));
  guard('service worker', checkServiceWorker);
  guard('legacy scan', checkLegacy);
  guard('versions.log', checkVersion);

  console.log('\nbuild: links');
  info.forEach((x) => console.log(`  • ${x}`));
  if (warnings.length) { console.log(`\n  ${warnings.length} warning(s)`); warnings.forEach((x) => console.log(`  ! ${x}`)); }
  if (errors.length) { console.log(`\n  ${errors.length} problem(s)`); errors.forEach((x) => console.log(`  ✗ ${x}`)); }
  else console.log('\n  no problems found');
  return errors.length;
}

// ══════════════ run ══════════════
const runOg = STEPS.length === 0 || STEPS.includes('og');
const runLinks = STEPS.length === 0 || STEPS.includes('links');
const WARN = FLAGS.has('--warn-only');
if (runOg) stepOg(FLAGS.has('--dry') || FLAGS.has('--dry-run'));
let problems = 0;
if (runLinks) problems = stepLinks(FLAGS.has('--strict'), WARN, FLAGS.has('--list'));
process.exit(problems && !WARN ? 1 : 0);
