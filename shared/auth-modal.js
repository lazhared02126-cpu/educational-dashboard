// shared/auth-modal.js — sign in / sign up / sign out dialog.
//
// Public API
//   openAuthModal(mode = 'signIn')   open the dialog ('signIn' | 'signUp' | 'signOut' | custom)
//   closeAuthModal()                 close it and restore focus
//   isAuthModalOpen()                boolean
//   refreshAuthModal()               re-render in place (e.g. after a language change)
//   registerAuthMode(name, render)   add a new screen (e.g. 'resetPassword')
//
// A mode renderer receives a context object:
//   { bodyEl, titleEl, t, auth, close, setMode, showError, focusFirst }
//   and fills bodyEl / titleEl. See renderSignOut / renderForm below.
//
// Related files: auth-modal.css (look), auth-modal.i18n.js (texts), auth.js (backend).
import { prefs } from './store.js';
import { auth }  from './auth.js';
import { AUTH_STRINGS } from './auth-modal.i18n.js';
import { html, mount } from './dom.js';

// ── helpers ───────────────────────────────────────────────────
const currentLang = () => prefs.get().lang || document.documentElement.lang || 'en';
const t = (key) => AUTH_STRINGS[key]?.[currentLang()] ?? AUTH_STRINGS[key]?.en ?? key;

function ensureStyles() {
  if (document.getElementById('edu-auth-styles')) return;
  const link = document.createElement('link');
  link.id = 'edu-auth-styles';
  link.rel = 'stylesheet';
  link.href = new URL('./auth-modal.css', import.meta.url).href;
  document.head.appendChild(link);
}

// ── state ─────────────────────────────────────────────────────
let rootEl = null;
let mode = 'signIn';
let lastFocused = null;
const modes = new Map();

export function registerAuthMode(name, render) { modes.set(name, render); }
export function isAuthModalOpen() { return !!rootEl && !rootEl.hidden; }

// ── dialog shell (created once) ───────────────────────────────
function ensureModal() {
  ensureStyles();
  if (rootEl) return rootEl;
  const root = document.createElement('div');
  root.className = 'edu-auth-backdrop';
  root.hidden = true;
  mount(root, html`
    <div class="edu-auth-modal" role="dialog" aria-modal="true" aria-labelledby="eduAuthTitle">
      <header class="edu-auth-header">
        <h2 class="edu-auth-title" id="eduAuthTitle" data-auth-title></h2>
        <button type="button" class="edu-auth-close" data-auth-close aria-label="Close">✕</button>
      </header>
      <div class="edu-auth-body" data-auth-body></div>
    </div>
  `);
  document.body.appendChild(root);

  // Every way of closing goes through closeAuthModal().
  root.querySelector('[data-auth-close]').addEventListener('click', closeAuthModal);
  root.addEventListener('click', (e) => { if (e.target === root) closeAuthModal(); });  // backdrop
  document.addEventListener('keydown', (e) => {
    if (!isAuthModalOpen()) return;
    if (e.key === 'Escape') { e.preventDefault(); closeAuthModal(); return; }
    if (e.key === 'Tab') trapTab(e);
  });
  rootEl = root;
  return root;
}

function trapTab(e) {
  const f = [...rootEl.querySelectorAll('button, input, a[href]')]
    .filter((el) => !el.disabled && !el.closest('[hidden]'));
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

function focusFirst() {
  setTimeout(() => {
    const el = rootEl?.querySelector('input, button[data-auth-confirm]');
    if (el) el.focus();
  }, 30);
}

// ── open / close / render ─────────────────────────────────────
export function openAuthModal(nextMode = 'signIn') {
  mode = nextMode;
  lastFocused = document.activeElement;
  const root = ensureModal();
  render();
  root.hidden = false;
  focusFirst();
}

export function closeAuthModal() {
  if (rootEl) rootEl.hidden = true;
  if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  lastFocused = null;
}

export function refreshAuthModal() { if (isAuthModalOpen()) render(); }

function setMode(next) { mode = next; render(); focusFirst(); }

function showError(bodyEl, msg) {
  const el = bodyEl.querySelector('[data-auth-error]');
  if (el) { el.textContent = msg; el.hidden = false; }
}

function render() {
  const root = ensureModal();
  const ctx = {
    bodyEl:  root.querySelector('[data-auth-body]'),
    titleEl: root.querySelector('[data-auth-title]'),
    t, auth, close: closeAuthModal, setMode, showError, focusFirst
  };
  root.querySelector('[data-auth-close]').setAttribute('aria-label', t('close'));
  (modes.get(mode) || modes.get('signIn'))(ctx);
}

// ── built-in screens ──────────────────────────────────────────
function renderSignOut({ bodyEl, titleEl, t, auth, close, showError }) {
  titleEl.textContent = t('signOut');
  mount(bodyEl, html`
    <div class="edu-auth-signout">
      <p>${t('confirmOut')}</p>
      <p class="edu-auth-error" id="eduAuthError" role="alert" data-auth-error hidden></p>
      <div class="edu-auth-actions">
        <button type="button" class="edu-auth-btn edu-auth-btn--ghost" data-auth-cancel>${t('cancel')}</button>
        <button type="button" class="edu-auth-btn edu-auth-btn--primary" data-auth-confirm>${t('submitOut')}</button>
      </div>
    </div>
  `);
  bodyEl.querySelector('[data-auth-cancel]').onclick = close;
  bodyEl.querySelector('[data-auth-confirm]').onclick = async () => {
    const btn = bodyEl.querySelector('[data-auth-confirm]');
    btn.disabled = true;
    try {
      await auth.signOut();
      close();
    } catch (err) {
      showError(bodyEl, err.message || 'Sign out failed');
      btn.disabled = false;
    }
  };
}

function renderForm(ctx, isUp) {
  const { bodyEl, titleEl, t, auth, close, setMode } = ctx;
  titleEl.textContent = isUp ? t('signUp') : t('signIn');
  mount(bodyEl, html`
    <form data-auth-form novalidate>
      <label class="edu-auth-field" data-field="name" ${isUp ? '' : 'hidden'}>
        <span>${t('name')}</span>
        <input type="text" name="name" autocomplete="name">
      </label>
      <label class="edu-auth-field">
        <span>${t('email')}</span>
        <input type="email" name="email" autocomplete="email" required>
      </label>
      <label class="edu-auth-field">
        <span>${t('password')}</span>
        <input type="password" name="password" autocomplete="${isUp ? 'new-password' : 'current-password'}" required>
      </label>
      <p class="edu-auth-error" id="eduAuthError" role="alert" data-auth-error hidden></p>
      <div class="edu-auth-actions">
        <button type="button" class="edu-auth-btn edu-auth-btn--ghost" data-auth-cancel>${t('cancel')}</button>
        <button type="submit" class="edu-auth-btn edu-auth-btn--primary" data-auth-submit>
          ${isUp ? t('submitUp') : t('submitIn')}
        </button>
      </div>
    </form>
    <p class="edu-auth-switch">
      ${isUp ? t('switchIn') : t('switchUp')}
      <button type="button" data-auth-switch>${isUp ? t('linkIn') : t('linkUp')}</button>
    </p>
  `);

  const form = bodyEl.querySelector('[data-auth-form]');
  const errorEl = bodyEl.querySelector('[data-auth-error]');
  form.querySelectorAll('input').forEach((i) => i.setAttribute('aria-describedby', 'eduAuthError'));
  bodyEl.querySelector('[data-auth-cancel]').onclick = close;
  bodyEl.querySelector('[data-auth-switch]').onclick = () => setMode(isUp ? 'signIn' : 'signUp');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.hidden = true;
    form.querySelectorAll('input').forEach((i) => i.removeAttribute('aria-invalid'));
    const email = form.email.value.trim();
    const password = form.password.value;
    const name = form.name ? form.name.value.trim() : '';
    if (!email || !password) {
      errorEl.textContent = t('required');
      errorEl.hidden = false;
      if (!email) form.email.setAttribute('aria-invalid', 'true');
      if (!password) form.password.setAttribute('aria-invalid', 'true');
      (!email ? form.email : form.password).focus();
      return;
    }
    const submitBtn = form.querySelector('[data-auth-submit]');
    submitBtn.disabled = true;
    try {
      if (isUp) await auth.signUp(email, password, name || undefined);
      else      await auth.signIn(email, password);
      close();
    } catch (err) {
      errorEl.textContent = err.message || 'Authentication failed';
      errorEl.hidden = false;
      form.email.setAttribute('aria-invalid', 'true');
      form.password.setAttribute('aria-invalid', 'true');
      submitBtn.disabled = false;
    }
  });
}

registerAuthMode('signIn',  (ctx) => renderForm(ctx, false));
registerAuthMode('signUp',  (ctx) => renderForm(ctx, true));
registerAuthMode('signOut', renderSignOut);
