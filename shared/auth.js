// shared/auth.js — same interface for local (testing) and supabase (later).
import { CONFIG } from './config.js';
import { prefs } from './store.js';
import { getUserInfo, replaceUserInfo, createUser, hasAccount, getCred, setCred } from './data.js';
import { cleanProfile } from './avatar.js';

// official_registered: true  → may use the "Download PDF" button (see lesson-tools.js).
//   For now every local account gets it; later set it only for verified/official members.
//
// Errors are thrown as Error(code). The dialogs translate the code (authError() in auth-modal.js):
//   REQUIRED · PW_SHORT · ACCOUNT_EXISTS · NO_ACCOUNT · BAD_PASSWORD · NOT_SIGNED_IN · SAVE_FAILED
//
// LOCAL (TEST) MODE: accounts live only in this browser (edu:data). A salted password check is stored with the
// account (PBKDF2-SHA256; a weaker fallback where crypto.subtle is missing, i.e. plain http). It stops a second
// sign-up with the same e-mail and a wrong-password sign-in on this device. It is NOT real security: Supabase is.

const SESSION_KEY = 'edu:session';   // testing only; Supabase mode replaces with SDK session
const ID_RE = /^local-[0-9a-f]{16}$/;  // current id format (64-bit hash of the normalised email)
const MIN_PW = 8;
const MAX_NAME = 60;
const SUBTLE = !!(globalThis.crypto && crypto.subtle);

const fail = (code) => new Error(code);
const enc = (s) => new TextEncoder().encode(s);
const toHex = (u8) => [...u8].map((b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (h) => new Uint8Array((h.match(/../g) || []).map((x) => parseInt(x, 16)));

const fnv = (s, seed) => {
  let h = seed >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h.toString(16).padStart(8, '0');
};

// Stable, collision-resistant id from the e-mail (SHA-256, first 8 bytes).
// Falls back to two FNV-1a hashes where crypto.subtle is unavailable (plain http).
async function localId(email) {
  const norm = String(email).trim().toLowerCase();
  try {
    if (SUBTLE) {
      const buf = await crypto.subtle.digest('SHA-256', enc(norm));
      return 'local-' + toHex(new Uint8Array(buf).slice(0, 8));
    }
  } catch { /* fall through */ }
  return 'local-' + fnv(norm, 2166136261) + fnv(norm.split('').reverse().join(''), (2166136261 ^ 0x9e3779b9) >>> 0);
}

// ── password check (local mode) ─────────────────────────────────
async function hashPw(pw, salt, alg) {
  if (alg === 'pbkdf2') {
    const key = await crypto.subtle.importKey('raw', enc(pw), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(salt), iterations: 100000 }, key, 256);
    return toHex(new Uint8Array(bits));
  }
  return fnv(salt + pw, 2166136261) + fnv(pw + salt, 84696351);
}
async function makeCred(pw) {
  const salt = new Uint8Array(16);
  if (globalThis.crypto && crypto.getRandomValues) crypto.getRandomValues(salt);
  else for (let i = 0; i < 16; i++) salt[i] = Math.floor(Math.random() * 256);
  const alg = SUBTLE ? 'pbkdf2' : 'fnv';
  return { alg, salt: toHex(salt), hash: await hashPw(pw, toHex(salt), alg) };
}
async function checkPw(pw, cred) {
  if (!cred || !cred.salt || !cred.hash) return false;
  if (cred.alg === 'pbkdf2' && !SUBTLE) return false;     // made on https, opened on http: cannot verify
  return (await hashPw(pw, cred.salt, cred.alg)) === cred.hash;
}

// ── session ─────────────────────────────────────────────────────
function writeSession(id, email, name) {
  const user = { id, email, name, official_registered: true };
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  return user;
}
const nameFrom = (name, email) => String(name || '').trim().slice(0, MAX_NAME) || String(email).split('@')[0];

const localAuth = {
  /** true when an account with this e-mail already exists on this device */
  async exists(email) {
    if (!email) return false;
    return hasAccount(await localId(email));
  },
  async signIn(email, password) {
    if (!email || !password) throw fail('REQUIRED');
    const id = await localId(email);
    if (!hasAccount(id)) throw fail('NO_ACCOUNT');
    const cred = getCred(id);
    if (cred) {
      if (!(await checkPw(password, cred))) throw fail('BAD_PASSWORD');
    } else {
      // Account made before passwords were checked (0.0.37 and older): this password becomes its password.
      setCred(id, await makeCred(password));
    }
    const info = getUserInfo(id);
    const mail = info.email || String(email).trim();
    const user = writeSession(id, mail, nameFrom(info.name, mail));   // keep the name chosen at sign-up
    await prefs.setProfile({ name: user.name });
    notify();
    return user;
  },
  // extra = { avatar, role, level, source, birthday } from the sign-up questions (all optional, checked by cleanProfile).
  async signUp(email, password, name, extra) {
    if (!email || !password) throw fail('REQUIRED');
    if (String(password).length < MIN_PW) throw fail('PW_SHORT');
    const id = await localId(email);
    if (hasAccount(id)) throw fail('ACCOUNT_EXISTS');          // no second account, no overwrite
    const mail = String(email).trim();
    const user = { id, email: mail, name: nameFrom(name, mail) };
    if (!createUser(id, { email: mail, name: user.name, ...cleanProfile(extra) }, await makeCred(password))) throw fail('SAVE_FAILED');
    writeSession(id, mail, user.name);
    await prefs.setProfile({ name: user.name });
    notify();
    return { ...user, official_registered: true };
  },
  // patch = { name, avatar, role, level, source, birthday }. The profile is REPLACED: a field left out is removed.
  // The e-mail cannot change here (the account id is made from it).
  async updateProfile(patch) {
    const cur = localAuth.getUser();
    if (!cur) throw fail('NOT_SIGNED_IN');
    const prev = getUserInfo(cur.id);
    const mail = prev.email || cur.email;
    const name = nameFrom(patch && patch.name !== undefined ? patch.name : prev.name, mail);
    if (!replaceUserInfo(cur.id, { email: mail, name, ...cleanProfile(patch) })) throw fail('SAVE_FAILED');
    const user = writeSession(cur.id, mail, name);
    await prefs.setProfile({ name });
    notify();
    return user;
  },
  async changePassword(oldPassword, newPassword) {
    const cur = localAuth.getUser();
    if (!cur) throw fail('NOT_SIGNED_IN');
    const cred = getCred(cur.id);
    if (cred && !(await checkPw(oldPassword || '', cred))) throw fail('BAD_PASSWORD');
    if (String(newPassword || '').length < MIN_PW) throw fail('PW_SHORT');
    if (!setCred(cur.id, await makeCred(newPassword))) throw fail('SAVE_FAILED');
  },
  async signOut() {
    localStorage.removeItem(SESSION_KEY);
    await prefs.setProfile(null);
    notify();
  },
  getUser() {
    try {
      const u = JSON.parse(localStorage.getItem(SESSION_KEY));
      if (!u) return null;
      // Sessions created before 0.0.23 used a short, guessable id: drop them (dev phase, no migration).
      if (!ID_RE.test(String(u.id))) { localStorage.removeItem(SESSION_KEY); return null; }
      return u;
    } catch { return null; }
  }
};

const notWired = async () => { throw new Error('supabase auth not wired yet'); };
const supabaseAuth = {
  exists: notWired, signIn: notWired, signUp: notWired, updateProfile: notWired, changePassword: notWired, signOut: notWired,
  getUser() { throw new Error('supabase auth not wired yet'); }
};

const impl = CONFIG.backend === 'supabase' ? supabaseAuth : localAuth;
const listeners = new Set();
function notify() { listeners.forEach((cb) => { try { cb(impl.getUser()); } catch {} }); }

// Cross-tab: another tab signed in/out → refresh chip.
window.addEventListener('storage', (e) => { if (e.key === SESSION_KEY) notify(); });

export const auth = {
  exists:  (e)          => impl.exists(e),
  signIn:  (e, p)       => impl.signIn(e, p),
  signUp:  (e, p, n, x) => impl.signUp(e, p, n, x),
  updateProfile:  (patch)   => impl.updateProfile(patch),
  changePassword: (o, n)    => impl.changePassword(o, n),
  signOut: ()           => impl.signOut(),
  getUser: ()           => impl.getUser(),
  onChange(cb) { listeners.add(cb); cb(impl.getUser()); return () => listeners.delete(cb); }
};
