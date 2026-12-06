// shared/ui.js — header controls. The sign in/up/out dialog and the welcome bar are in account.js.
import { prefs } from './store.js';
import { auth }  from './auth.js';
import { applyI18n } from './i18n.js';
import { openAuthModal, isAuthModalOpen, refreshAuthModal, initWelcome } from './account.js';   // sign-in dialog, sign-up screen, welcome bar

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

// ─── Auth modal lives in ./account.js (look: ui.css) ───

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

// ─── "Back" link of contact / privacy / terms / profile ───────
// The link goes back to the page the person came from (a lesson, an app, the launcher), not always to the launcher.
// The page they came from is remembered for this tab, so hopping contact → privacy → back still returns to the origin.
// Opened with no known origin (new tab, bookmark): it keeps going to the launcher "/".
const STANDALONE = /^\/(contact|privacyPolicy|termsOfUse|profile|offline)(\.html)?\/?$/;
export function initBackLink() {
  const links = document.querySelectorAll('a[data-back]');
  if (!links.length) return;
  const KEY = 'edu:return';
  let target = '';
  try {
    if (document.referrer) {
      const u = new URL(document.referrer);
      if (u.origin === location.origin && !STANDALONE.test(u.pathname) && u.pathname !== location.pathname) target = u.pathname + u.search + u.hash;
    }
  } catch { /* odd referrer: ignore */ }
  try { if (target) sessionStorage.setItem(KEY, target); else target = sessionStorage.getItem(KEY) || ''; } catch { /* storage blocked */ }
  if (!target || !target.startsWith('/') || target.startsWith('//')) return;   // keep href="/"
  links.forEach((a) => {
    a.setAttribute('href', target);
    if (target !== '/' && target !== '/index.html') { a.setAttribute('data-i18n', 'back.prev'); applyI18n(a); }   // "← Back" instead of "← Back to Edu Dash"
  });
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
    initBackLink();
  };
  if (window.__partialsLoaded) { go(); return; }
  (window.partialsReady || Promise.resolve()).then(go);
}

// ─── Install prompt (was shared/install.js) ───────────────────
// One install prompt per app, plus manual iOS hint.
const installIsIos  = /iphone|ipad|ipod/i.test(navigator.userAgent);
const installInited = new WeakSet();
let installPrompt = null;

// Localised iOS install hint (was hard-coded English).
const IOS_HINT = {
  en: 'Tap the Share button, then "Add to Home Screen".',
  fr: 'Appuyez sur le bouton Partager, puis sur « Sur l\u2019écran d\u2019accueil ».',
  ar: 'اضغط على زر المشاركة، ثم اختر «إضافة إلى الشاشة الرئيسية».'
};

// Window-level listeners are registered immediately — beforeinstallprompt
// can fire before the header partial has been injected into the DOM.
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e;
  showIfWired('nav.install');
});
addEventListener('appinstalled', () => {
  installPrompt = null;
  const btn = document.getElementById('install-btn');
  if (btn) btn.hidden = true;
});

function showIfWired(i18nKey) {
  const btn = document.getElementById('install-btn');
  if (!btn || !installInited.has(btn)) return;     // not injected / not yet wired
  btn.hidden = false;
  btn.dataset.i18n = i18nKey;
  document.dispatchEvent(new CustomEvent('partials:ready'));
}

export function initInstallButton() {
  // Lesson pages have no <link rel="manifest"> and Chrome only offers installation to pages with one: add the app's manifest.
  if (document.body?.dataset.lesson && !document.querySelector('link[rel="manifest"]')) { const app = location.pathname.split('/')[1]; if (app) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = `/${app}/manifest.webmanifest`; document.head.appendChild(l); } }
  const run = () => {
    const btn = document.getElementById('install-btn');
    if (!btn || installInited.has(btn)) return;
    installInited.add(btn);

    const standalone =
      matchMedia('(display-mode: standalone)').matches ||
      matchMedia('(display-mode: minimal-ui)').matches  ||
      navigator.standalone === true;
    if (standalone) { btn.hidden = true; return; }

    if (installPrompt)  showIfWired('nav.install');
    else if (installIsIos)      showIfWired('nav.addHome');

    btn.addEventListener('click', async () => {
      if (installIsIos) {
        alert(IOS_HINT[document.documentElement.lang] || IOS_HINT.en);
        return;
      }
      if (!installPrompt) return;
      installPrompt.prompt();
      try { await installPrompt.userChoice; } catch {}
      installPrompt = null;
      btn.hidden = true;
    });
  };

  if (window.__partialsLoaded) { run(); return; }
  (window.partialsReady || Promise.resolve()).then(run);
}
