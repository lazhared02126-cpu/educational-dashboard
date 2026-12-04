// shared/ui.js — header controls. The sign in/up/out dialog is in auth-modal.js.
import { prefs } from './store.js';
import { auth }  from './auth.js';
import { applyI18n } from './i18n.js';
import { openAuthModal, isAuthModalOpen, refreshAuthModal } from './auth-modal.js';
import './auth-signup.js';                 // side effect: two-step sign-up (questions + avatar)
import { initWelcome } from './welcome.js';

function currentLang() { return prefs.get().lang || document.documentElement.lang || 'en'; }

const inited = new WeakSet();

// ─── Accessibility helpers ────────────────────────────────────
const A = {
  skip:    { en: 'Skip to main content', fr: 'Aller au contenu principal', ar: 'تخطي إلى المحتوى الرئيسي' },
  newTab:  { en: '(opens in a new tab)', fr: '(s’ouvre dans un nouvel onglet)', ar: '(يفتح في تبويب جديد)' },
  online:  { en: 'Online',  fr: 'En ligne',     ar: 'متصل' },
  offline: { en: 'Offline', fr: 'Hors ligne',   ar: 'غير متصل' },
  langSet: { en: 'Language changed to', fr: 'Langue changée en', ar: 'تم تغيير اللغة إلى' }
};
const at = (key) => A[key]?.[currentLang()] ?? A[key]?.en ?? key;

// One shared polite live region for status messages (WCAG 4.1.3).
let _live = null;
export function announce(msg) {
  if (!_live) {
    _live = document.createElement('div');
    _live.className = 'sr-only';
    _live.setAttribute('role', 'status');
    _live.setAttribute('aria-live', 'polite');
    document.body.appendChild(_live);
  }
  _live.textContent = '';
  setTimeout(() => { _live.textContent = msg; }, 50);
}

// Skip link (2.4.1) and a single <h1> per page (1.3.1).
export function initPageA11y() {
  const main = document.querySelector('main');
  if (main && !main.id) main.id = 'main-content';
  let skip = document.querySelector('.skip-link');
  if (main && !skip) {
    skip = document.createElement('a');
    skip.className = 'skip-link';
    skip.href = '#' + main.id;
    skip.addEventListener('click', () => { main.setAttribute('tabindex', '-1'); main.focus(); });
    document.body.insertBefore(skip, document.body.firstChild);
    window.addEventListener('edu:lang-changed', () => { skip.textContent = at('skip'); });
  }
  if (skip) skip.textContent = at('skip');
  // The header partial carries an <h1> app title; if the page has its own
  // <h1> in <main>, the header title becomes plain text.
  const hdrTitle = document.querySelector('.app-header__title');
  if (hdrTitle && document.querySelector('main h1')) hdrTitle.setAttribute('role', 'presentation');
}

// ─── Theme ────────────────────────────────────────────────────
export function initTheme() {
  const btn = document.getElementById('theme-btn');
  if (!btn || inited.has(btn)) return;
  inited.add(btn);
  const sync = (mode) => {
    document.documentElement.dataset.mode = mode;
    btn.setAttribute('aria-pressed', mode === 'dark' ? 'true' : 'false');
  };
  sync(prefs.get().mode);
  btn.addEventListener('click', async () => {
    const next = prefs.get().mode === 'dark' ? 'light' : 'dark';
    sync(next);
    await prefs.setMode(next);
  });
  window.addEventListener('edu:mode-changed', (e) => sync(e.detail.mode));
  prefs.onChange((c) => { if (c.mode) sync(prefs.get().mode); });
}

// ─── Language ─────────────────────────────────────────────────
export function initLang(selectEl) {
  const sel = selectEl || document.getElementById('lang-sel');
  if (!sel || inited.has(sel)) return;
  inited.add(sel);
  const apply = (lang) => {
    const l = lang || document.documentElement.lang || 'en';
    sel.value = l;
    document.documentElement.lang = l;
    document.documentElement.dir  = l === 'ar' ? 'rtl' : 'ltr';
  };
  apply(prefs.get().lang);
  sel.addEventListener('change', async () => {
    apply(sel.value);
    await prefs.setLang(sel.value);
    announce(`${at('langSet')} ${sel.options[sel.selectedIndex].text}`);
  });
  window.addEventListener('edu:lang-changed', (e) => apply(e.detail.lang));
  prefs.onChange((c) => { if (c.lang) apply(prefs.get().lang); });
}

// ─── Auth modal lives in ./auth-modal.js (+ .css, .i18n.js) ───

// ─── User chip ────────────────────────────────────────────────
const PROFILE = { en: 'Profile', fr: 'Profil', ar: 'الملف الشخصي' };

export function initUserChip() {
  const chip = document.getElementById('user-chip');
  if (!chip || inited.has(chip)) return;
  inited.add(chip);

  // "Profile" link (opens /profile.html), shown only while signed in. Created here so every page and app gets it.
  let plink = null;
  const syncProfileLink = (user) => {
    if (!user) { if (plink) { plink.remove(); plink = null; } return; }
    if (!plink) {
      plink = document.createElement('a');
      plink.id = 'profile-link';
      plink.className = 'header-btn';
      plink.href = '/profile.html';
      chip.before(plink);
    }
    plink.textContent = PROFILE[currentLang()] || PROFILE.en;
    if (location.pathname === '/profile.html') plink.setAttribute('aria-current', 'page');
  };

  auth.onChange((user) => {
    syncProfileLink(user);
    if (user) {
      chip.textContent = user.name || user.email || 'You';
      chip.removeAttribute('data-i18n');
    } else {
      chip.setAttribute('data-i18n', 'nav.signin');
      applyI18n(chip);
    }
    chip.title = user?.email || '';
    chip.dataset.signedin = user ? '1' : '0';
  });

  chip.addEventListener('click', () => {
    if (auth.getUser()) openAuthModal('signOut');
    else                openAuthModal('signIn');
  });

  window.addEventListener('edu:lang-changed', () => {
    if (!auth.getUser()) applyI18n(chip);
    syncProfileLink(auth.getUser());
    if (isAuthModalOpen()) refreshAuthModal();
  });
}

// ─── Connection status dot ────────────────────────────────────
export function initConnectionStatus() {
  const dot = document.querySelector('.status-dot');
  if (!dot) return;
  // Text equivalent for the colour-only dot (1.4.1) in a status region (4.1.3).
  const parent = dot.parentElement;
  let label = parent && parent.querySelector('.status-text');
  if (parent && !label) {
    label = document.createElement('span');
    label.className = 'status-text sr-only';
    label.setAttribute('role', 'status');
    parent.appendChild(label);
  }
  dot.setAttribute('aria-hidden', 'true');
  const sync = () => {
    dot.classList.toggle('offline', !navigator.onLine);
    const txt = at(navigator.onLine ? 'online' : 'offline');
    if (parent) parent.setAttribute('title', txt);
    if (label) label.textContent = txt;
  };
  sync();
  window.addEventListener('online',  sync);
  window.addEventListener('offline', sync);
}

// ─── Cross-app links ──────────────────────────────────────────
export function externalAppLink(appId) {
  const a = document.querySelector(`[data-app-link="${appId}"]`);
  if (!a) return;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  if (!a.querySelector('.sr-only')) {          // warn about the new tab (3.2.5)
    const hint = document.createElement('span');
    hint.className = 'sr-only';
    hint.textContent = ' ' + at('newTab');
    a.appendChild(hint);
  }
}

// ─── One-shot init ────────────────────────────────────────────
export function initHeader() {
  const go = () => {
    initTheme();
    initLang();
    initUserChip();
    initWelcome();
    initConnectionStatus();
    initPageA11y();
  };
  if (window.__partialsLoaded) { go(); return; }
  (window.partialsReady || Promise.resolve()).then(go);
}