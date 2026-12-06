#!/usr/bin/env node
// tools/check-links.mjs — consistency checks for Edu Dash. No dependencies. Run from the repo root.
//   node tools/check-links.mjs              exit 1 when a real problem is found
//   node tools/check-links.mjs --warn-only  always exit 0 (used by the Netlify build)
//   node tools/check-links.mjs --strict     also fail on missing lessons flagged placeholder:true
//   node tools/check-links.mjs --list       print every missing link, not only the first 15
//
// Checks
//   1. every `link` in each app's data_curriculum.js points to a real file (exact letter case)
//   2. apps.json (the only list of apps) is complete: card text en/fr/ar, palettes, entry page, manifest, icons exist
//   3. manifest start_url / shortcuts / icons exist
//   4. every file in the sw.js SHELL list exists
//   5. no leftover "year7" string inside the app folders (the folder is y7b)
//   6. versions.log has entries, and lesson-tools.js FALLBACK_VERSION matches the latest one
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const ARGS = new Set(process.argv.slice(2));
const STRICT = ARGS.has('--strict');
const WARN_ONLY = ARGS.has('--warn-only');
const LIST = ARGS.has('--list');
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

console.log('\ncheck-links');
info.forEach((x) => console.log(`  • ${x}`));
if (warnings.length) { console.log(`\n  ${warnings.length} warning(s)`); warnings.forEach((x) => console.log(`  ! ${x}`)); }
if (errors.length) { console.log(`\n  ${errors.length} problem(s)`); errors.forEach((x) => console.log(`  ✗ ${x}`)); }
else console.log('\n  no problems found');
process.exit(errors.length && !WARN_ONLY ? 1 : 0);
