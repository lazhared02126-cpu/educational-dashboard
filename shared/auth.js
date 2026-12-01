// shared/auth.js — same interface for local (testing) and supabase (later).
import { CONFIG } from './config.js';
import { prefs } from './store.js';
import { setUserInfo } from './data.js';

// official_registered: true  → may use the "Download PDF" button (see lesson-tools.js).
//   For now every local account gets it; later set it only for verified/official members.

const SESSION_KEY = 'edu:session';   // testing only; Supabase mode replaces with SDK session
const ID_RE = /^local-[0-9a-f]{16}$/;  // current id format (64-bit hash of the normalised email)

// Stable, collision-resistant id from the e-mail (SHA-256, first 8 bytes).
// Falls back to two FNV-1a hashes where crypto.subtle is unavailable (plain http).
async function localId(email) {
  const norm = String(email).trim().toLowerCase();
  try {
    if (globalThis.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(norm));
      return 'local-' + [...new Uint8Array(buf)].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch { /* fall through */ }
  const fnv = (s, seed) => {
    let h = seed >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h.toString(16).padStart(8, '0');
  };
  return 'local-' + fnv(norm, 2166136261) + fnv(norm.split('').reverse().join(''), (2166136261 ^ 0x9e3779b9) >>> 0);
}

async function makeUser(email, name) {
  const mail = String(email).trim();
  return {
    id: await localId(mail),
    email: mail,
    name: name || mail.split('@')[0],
    official_registered: true
  };
}

const localAuth = {
  async signIn(email, password) {
    if (!email || !password) throw new Error('Email and password required');
    const user = await makeUser(email);
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    setUserInfo(user.id, { email: user.email, name: user.name });
    await prefs.setProfile({ name: user.name });
    notify();
    return user;
  },
  async signUp(email, password, name) {
    if (!email || !password) throw new Error('Email and password required');
    const user = await makeUser(email, name);
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    setUserInfo(user.id, { email: user.email, name: user.name });
    await prefs.setProfile({ name: user.name });
    notify();
    return user;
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

const supabaseAuth = {
  async signIn() { throw new Error('supabase auth not wired yet'); },
  async signUp() { throw new Error('supabase auth not wired yet'); },
  async signOut() { throw new Error('supabase auth not wired yet'); },
  getUser()      { throw new Error('supabase auth not wired yet'); }
};

const impl = CONFIG.backend === 'supabase' ? supabaseAuth : localAuth;
const listeners = new Set();
function notify() { listeners.forEach((cb) => { try { cb(impl.getUser()); } catch {} }); }

// Cross-tab: another tab signed in/out → refresh chip.
window.addEventListener('storage', (e) => { if (e.key === SESSION_KEY) notify(); });

export const auth = {
  signIn:  (e, p)    => impl.signIn(e, p),
  signUp:  (e, p, n) => impl.signUp(e, p, n),
  signOut: ()        => impl.signOut(),
  getUser: ()        => impl.getUser(),
  onChange(cb) { listeners.add(cb); cb(impl.getUser()); return () => listeners.delete(cb); }
};
