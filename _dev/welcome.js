// shared/welcome.js — "Welcome, <name>!" bar with the avatar, right under the header, on every page while signed in.
// Started by initHeader() in shared/ui.js. The person can hide it; it comes back in a new tab/visit (sessionStorage).
import { auth } from './auth.js';
import { prefs } from './store.js';
import { getUserInfo } from './data.js';
import { html, mount, ensureUiCss } from './dom.js';
import { avatarView } from './avatar.js';

const T = {
  welcome: { en: 'Welcome, {name}!', fr: 'Bienvenue, {name} !', ar: 'مرحبًا {name}!' },
  hide:    { en: 'Hide the welcome message', fr: 'Masquer le message de bienvenue', ar: 'إخفاء رسالة الترحيب' }
};
const HIDE_KEY = 'edu:welcome-hidden';   // sessionStorage: id of the user who closed the bar in this tab
const lang = () => prefs.get().lang || document.documentElement.lang || 'en';
const tr = (k) => (T[k] && (T[k][lang()] || T[k].en)) || k;

let bar = null;
let started = false;

function hiddenForUser(id) {
  try { return sessionStorage.getItem(HIDE_KEY) === id; } catch { return false; }
}
function remove() { if (bar) { bar.remove(); bar = null; } }

function place(el) {
  const header = document.querySelector('.app-header');
  if (header) { header.insertAdjacentElement('afterend', el); return; }
  const main = document.querySelector('main');
  if (main && main.parentNode) main.parentNode.insertBefore(el, main);
}

function render(user) {
  if (!user || hiddenForUser(user.id)) { remove(); return; }
  ensureUiCss();
  const info = getUserInfo(user.id);
  const name = info.name || user.name || String(user.email || '').split('@')[0] || '';
  if (!bar) {
    bar = document.createElement('section');
    bar.className = 'edu-welcome';
    bar.setAttribute('role', 'status');
    place(bar);
  }
  mount(bar, html`
    ${avatarView(info.avatar, name)}
    <p class="edu-welcome__text">${tr('welcome').replace('{name}', name)}</p>
    <button type="button" class="edu-welcome__close" aria-label="${tr('hide')}" title="${tr('hide')}">✕</button>
  `);
  bar.querySelector('.edu-welcome__close').addEventListener('click', () => {
    try { sessionStorage.setItem(HIDE_KEY, user.id); } catch { /* ignore */ }
    remove();
  });
}

export function initWelcome() {
  if (started) return;
  started = true;
  auth.onChange(render);                                           // runs now and after every sign-in / sign-out
  window.addEventListener('edu:lang-changed', () => render(auth.getUser()));
}
