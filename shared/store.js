// shared/store.js — storage, in ONE file (since 0.0.48). It replaces data.js and store.js (same code, two sections):
//   1. DATA LAYER   (was data.js)   synchronous: one JSON object "edu:data" in localStorage, per user. Click counters
//                                   must finish before the browser navigates, so these functions are not async.
//   2. FACADE       (was store.js)  prefs / appData / activity: async from day one so Supabase is a drop-in swap.
// The circular import data.js <-> store.js is gone. Page scripts use the facade; counters.js uses readCount/bumpCount.
import { CONFIG } from './config.js';

// ════════════════ 1. DATA LAYER (was shared/data.js) ════════════════
// shared/data.js — ONE JSON object for the whole origin, kept in localStorage under "edu:data".
// Synchronous on purpose: click counters must finish before the browser navigates.
// Everything else goes through shared/store.js (async facade, Supabase-ready).
//
// Shape (version 1):
// {
//   v: 1,
//   prefs: { mode, lang, profile },                 // device-wide look and language
//   users: {
//     "<userId>": {                                 // "guest" when nobody is signed in
//       info:     { email, name, avatar, role, level, source, birthday }, // sign-up answers, editable on /profile.html (avatar: emoji or small photo; birthday: YYYY-MM-DD)
//       cred:     { alg, salt, hash },                // password check (test mode, this device only; never the password itself)
//       apps:     { "<appId>": { "<key>": value } },// counters, progress, drafts (same keys as before)
//       activity: { firstSeen, lastSeen, total,     // timestamps in ms
//                   byApp: { "<appId>": { visit, navOpen, lessonOpen, textOpen, progress } },
//                   days:  { "YYYY-MM-DD": n } }     // last 90 days
//     }
//   }
// }
// Kept OUT of this object on purpose: "edu:session" (sign-in) and "__edu_errors__" (error log).

export const DATA_KEY = 'edu:data';
const SESSION_KEY = 'edu:session';
const VERSION = 1;
const LEGACY_PREFS = { mode: 'edu:mode', lang: 'edu:lang', profile: 'edu:profile' };
const LEGACY_APP_RE = /^(arabic|philo):(.+)$/;
const KEEP_DAYS = 90;

const blank = () => ({ v: VERSION, prefs: {}, users: {} });
const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o);

/** Current user id: the signed-in user's id, else "guest". */
export function currentUserId() {
  try { const u = JSON.parse(localStorage.getItem(SESSION_KEY)); return u && u.id ? String(u.id) : 'guest'; }
  catch { return 'guest'; }
}

/** Pure: turn old separate keys ({key: rawString}) into the new object. Used for migration and tested in debug.html. */
export function buildFromLegacy(entries, uid = 'guest') {
  const d = blank();
  const parse = (s) => { try { return JSON.parse(s); } catch { return s; } };
  for (const [k, raw] of Object.entries(entries || {})) {
    const pk = Object.keys(LEGACY_PREFS).find((p) => LEGACY_PREFS[p] === k);
    if (pk) { d.prefs[pk] = parse(raw); continue; }
    const m = LEGACY_APP_RE.exec(k);
    if (m) {
      const u = ensureUser(d, uid);
      (u.apps[m[1]] = u.apps[m[1]] || {})[m[2]] = parse(raw);
    }
  }
  return d;
}

function ensureUser(d, uid) {
  const u = (d.users[uid] = isObj(d.users[uid]) ? d.users[uid] : {});
  if (!isObj(u.info)) u.info = {};
  if (!isObj(u.apps)) u.apps = {};
  if (!isObj(u.activity)) u.activity = {};
  return u;
}

/** Read the whole object. Migrates old keys the first time; a corrupt value is backed up, never silently lost. */
export function load() {
  let raw = null;
  try { raw = localStorage.getItem(DATA_KEY); } catch { return blank(); }
  if (raw != null) {
    try {
      const o = JSON.parse(raw);
      if (isObj(o) && o.v === VERSION && isObj(o.users)) { if (!isObj(o.prefs)) o.prefs = {}; return o; }
    } catch { /* fall through to backup */ }
    // Keep the FIRST backup untouched; a second corruption goes to ":corrupt:2" so one is never overwritten by the next.
    try { localStorage.setItem(localStorage.getItem(DATA_KEY + ':corrupt') == null ? DATA_KEY + ':corrupt' : DATA_KEY + ':corrupt:2', raw); } catch { /* ignore */ }
  }
  // First run (or corrupt): import the old separate keys, then remove them.
  const legacy = {}, toRemove = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (Object.values(LEGACY_PREFS).includes(k) || LEGACY_APP_RE.test(k)) { legacy[k] = localStorage.getItem(k); toRemove.push(k); }
    }
  } catch { /* ignore */ }
  const d = buildFromLegacy(legacy, currentUserId());
  if (save(d)) toRemove.forEach((k) => { try { localStorage.removeItem(k); } catch { /* ignore */ } });
  return d;
}

// A failed write (storage full, private mode, blocked) used to be invisible. Now: save() still returns false, and the first
// failure also sets saveFailed(), writes one line to the local error log and fires "edu:save-failed" (a page may show a notice).
let lastSaveFailed = false;
/** True when the last write to localStorage failed (progress or counters may not be saved). */
export function saveFailed() { return lastSaveFailed; }
function logSaveFailure() {
  try {
    const K = '__edu_errors__', list = JSON.parse(localStorage.getItem(K) || '[]');
    list.push({ t: new Date().toISOString(), type: 'storage', page: location.pathname, msg: 'edu:data could not be saved (storage full or blocked)' });
    localStorage.setItem(K, JSON.stringify(list.slice(-50)));
  } catch { /* storage is full or blocked: nothing more we can do */ }
}
export function save(d) {
  try { localStorage.setItem(DATA_KEY, JSON.stringify(d)); lastSaveFailed = false; window.__eduSaveFailed = false; return true; }
  catch {
    if (!lastSaveFailed) { lastSaveFailed = true; window.__eduSaveFailed = true; logSaveFailure(); try { window.dispatchEvent(new CustomEvent('edu:save-failed')); } catch { /* ignore */ } }
    return false;
  }
}

// ── prefs (device-wide) ─────────────────────────────────────────
export function prefGet(name, def = null) { const v = load().prefs[name]; return v === undefined ? def : v; }
export function prefSet(name, val) { const d = load(); d.prefs[name] = val; return save(d); }

// ── per-user app data ───────────────────────────────────────────
export function appGet(app, key, def = null, uid = currentUserId()) {
  const u = load().users[uid]; const v = u && u.apps && u.apps[app] ? u.apps[app][key] : undefined;
  return v === undefined ? def : v;
}
export function appSet(app, key, val, uid = currentUserId()) {
  const d = load(); const u = ensureUser(d, uid); (u.apps[app] = u.apps[app] || {})[key] = val; return save(d);
}
export function appRemove(app, key, uid = currentUserId()) {
  const d = load(); const u = d.users[uid]; if (!u || !u.apps || !u.apps[app]) return true; delete u.apps[app][key]; return save(d);
}
export function appClear(app, uid = currentUserId()) {
  const d = load(); const u = d.users[uid]; if (!u || !u.apps) return true; delete u.apps[app]; return save(d);
}

// ── counters (sync) ─────────────────────────────────────────────
export function readCount(app, key, uid = currentUserId()) {
  const v = appGet(app, key, 0, uid); return typeof v === 'number' && isFinite(v) ? v : 0;
}
/** +1 on a counter and, in the same write, +1 on an activity event (e.g. "lessonOpen"). Returns the new count. */
export function bumpCount(app, key, event = null, uid = currentUserId()) {
  const d = load(); const u = ensureUser(d, uid); const a = (u.apps[app] = u.apps[app] || {});
  const n = (typeof a[key] === 'number' && isFinite(a[key]) ? a[key] : 0) + 1;
  a[key] = n;
  if (event) mark(u, app, event);
  save(d);
  return n;
}

// ── activity ────────────────────────────────────────────────────
function mark(u, app, event) {
  const a = u.activity, now = Date.now(), dt = new Date(now), p2 = (n) => String(n).padStart(2, '0');
  const day = `${dt.getFullYear()}-${p2(dt.getMonth() + 1)}-${p2(dt.getDate())}`;   // LOCAL date (UTC would flip the day at 01:00 in Morocco)
  a.firstSeen = a.firstSeen || now; a.lastSeen = now; a.total = (a.total || 0) + 1;
  if (!isObj(a.byApp)) a.byApp = {};
  if (!isObj(a.byApp[app])) a.byApp[app] = {};
  a.byApp[app][event] = (a.byApp[app][event] || 0) + 1;
  if (!isObj(a.days)) a.days = {};
  a.days[day] = (a.days[day] || 0) + 1;
  const keep = Object.keys(a.days).sort().slice(-KEEP_DAYS);
  Object.keys(a.days).forEach((k) => { if (!keep.includes(k)) delete a.days[k]; });
}
export function track(app, event, uid = currentUserId()) {
  const d = load(); mark(ensureUser(d, uid), app, event); return save(d);
}
export function setUserInfo(uid, info) {
  const d = load(); const u = ensureUser(d, uid); u.info = { ...u.info, ...info }; return save(d);
}
/** Profile of a user: { email, name, avatar, role, level, source, birthday } (only what was filled in). */
export function getUserInfo(uid = currentUserId()) {
  const u = load().users[uid]; return (u && isObj(u.info)) ? u.info : {};
}

/** True when an account (a profile with an e-mail) already exists on this device. */
export function hasAccount(uid) { const u = load().users[uid]; return !!(u && isObj(u.info) && u.info.email); }
/** Create an account in ONE write (profile + password check) so it is never half saved. */
export function createUser(uid, info, cred) {
  const d = load(); const u = ensureUser(d, uid); u.info = info; u.cred = cred; return save(d);
}
/** Replace the whole profile (used by the profile page: a field left out is removed). */
export function replaceUserInfo(uid, info) { const d = load(); ensureUser(d, uid).info = info; return save(d); }
export function getCred(uid) { const u = load().users[uid]; return (u && isObj(u.cred)) ? u.cred : null; }
export function setCred(uid, cred) { const d = load(); ensureUser(d, uid).cred = cred; return save(d); }
/** Activity of a user: { firstSeen, lastSeen, total, byApp, days } (empty object when nothing yet). */
export function getActivity(uid = currentUserId()) {
  const u = load().users[uid]; return (u && isObj(u.activity)) ? u.activity : {};
}

// ── reading everything (admin / debug) ──────────────────────────
export function summary() {
  const d = load();
  return Object.keys(d.users).map((id) => {
    const u = d.users[id], a = u.activity || {};
    return { id, name: (u.info && (u.info.name || u.info.email)) || '', total: a.total || 0, firstSeen: a.firstSeen || null, lastSeen: a.lastSeen || null, byApp: a.byApp || {} };
  });
}
export function removeUser(uid) { const d = load(); delete d.users[uid]; return save(d); }
export function exportJson() { return JSON.stringify(load(), null, 2); }
export function resetAll() { try { localStorage.removeItem(DATA_KEY); localStorage.removeItem(DATA_KEY + ':corrupt'); localStorage.removeItem(DATA_KEY + ':corrupt:2'); return true; } catch { return false; } }

/** Cross-tab: call cb({mode, lang}) only when the device preferences changed in another tab. */
const prefListeners = [];   // ONE storage listener for all callers (before: one more listener on every call)
export function onPrefsChanged(cb) {
  prefListeners.push(cb);
  if (prefListeners.length > 1) return;
  window.addEventListener('storage', (e) => {
    if (e.key !== DATA_KEY) return;
    const p = (s) => { try { return (JSON.parse(s) || {}).prefs || {}; } catch { return {}; } };
    const o = p(e.oldValue), n = p(e.newValue);
    const mode = o.mode !== n.mode, lang = o.lang !== n.lang;
    if (mode || lang) prefListeners.forEach((f) => { try { f({ mode, lang }); } catch { /* one bad callback must not stop the others */ } });
  });
}

// ════════════════ 2. FACADE (was shared/store.js): storage facade, Supabase-ready ════════════════
const local = {
  async pushPrefs() {},
  async pullPrefs() { return null; },
  async getApp(appId, key) { return appGet(appId, key, null); },
  async setApp(appId, key, val) { appSet(appId, key, val); },
  async removeApp(appId, key) { appRemove(appId, key); },
  async clearApp(appId) { appClear(appId); },
  async setProfile(p) { prefSet('profile', p); }
};

const supabase = {
  async pushPrefs() {},
  async pullPrefs() { return null; },
  async getApp()     { throw new Error('supabase backend not wired yet'); },
  async setApp()     { throw new Error('supabase backend not wired yet'); },
  async removeApp()  { throw new Error('supabase backend not wired yet'); },
  async clearApp()   { throw new Error('supabase backend not wired yet'); },
  async setProfile(p) { prefSet('profile', p); }
};

const backend = CONFIG.backend === 'supabase' ? supabase : local;

export const prefs = {
  /** Sync read of the local copy. Used pre-paint to avoid flash. */
  get() {
    return {
      mode:    prefGet('mode', 'light'),
      lang:    prefGet('lang', null),
      profile: prefGet('profile', null)
    };
  },
  async setMode(mode) {
    prefSet('mode', mode);
    window.dispatchEvent(new CustomEvent('edu:mode-changed', { detail: { mode } }));
    await backend.pushPrefs();
  },
  async setLang(lang) {
    prefSet('lang', lang);
    window.dispatchEvent(new CustomEvent('edu:lang-changed', { detail: { lang } }));
    await backend.pushPrefs();
  },
  async setProfile(profile) {
    prefSet('profile', profile);
    await backend.setProfile(profile);
  },
  /** Another tab changed mode and/or language: cb({ mode: bool, lang: bool }). */
  onChange(cb) { onPrefsChanged(cb); },
  async sync() {
    const remote = await backend.pullPrefs();
    if (!remote) return;
    if (remote.mode)    prefSet('mode', remote.mode);
    if (remote.lang)    prefSet('lang', remote.lang);
    if (remote.profile) prefSet('profile', remote.profile);
  }
};

/** Per-user app data (progress, drafts, counters). */
export const appData = {
  async get(appId, key, def = null) {
    if (CONFIG.backend === 'local') return appGet(appId, key, def);
    const cached = appGet(appId, key, undefined);
    if (cached !== undefined) return cached;
    try {
      const v = await backend.getApp(appId, key);
      if (v !== null) appSet(appId, key, v);
      return v ?? def;
    } catch { return def; }
  },
  async set(appId, key, val) {
    appSet(appId, key, val);
    await backend.setApp(appId, key, val);
  },
  async remove(appId, key) {
    appRemove(appId, key);
    await backend.removeApp(appId, key);
  },
  async clear(appId) {
    appClear(appId);
    await backend.clearApp(appId);
  }
};

/** Per-user activity counts: activity.track('arabic', 'visit'). Read with activity.summary(). */
export const activity = {
  track: (appId, event) => track(appId, event),
  summary: () => summary(),
  exportJson: () => exportJson()
};
