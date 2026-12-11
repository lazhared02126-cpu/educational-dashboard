// shared/pwa.js — everything register-sw.js loads on every page, in ONE file (since 0.0.42).
// It replaces pwa-status.js, net.js and version.js (same code, three sections):
//   1. Offline guard  : requests to the configured backend (Supabase) fail at once when the device is offline.
//   2. Footer version : the version shown in footers comes from versions.log (last "0.0.N" entry).
//                       Static pages, including generated lesson pages that still carry an old "Version 0.0.x"
//                       string, show the current version without being regenerated. Exports getVersion().
//   3. Banners        : "You are offline" and "A new version is available" [Reload] [Later].
//                       Accessible: role="status" live regions, real buttons, visible focus, no animation,
//                       colours with >= 4.5:1 contrast. Text in en / fr / ar.
import { CONFIG } from './config.js';

// ═══ 1. Offline guard ═══════════════════════════════════════════════
// Same-origin requests are untouched: the service worker serves those.
let backendHost = '';
try { backendHost = new URL(CONFIG.supabaseUrl).host; } catch { /* backend: 'local' */ }

function isBackend(input) {
  try {
    const raw = typeof input === 'string' ? input : (input && input.url) || String(input);
    const h = new URL(raw, location.href).host;
    return h !== location.host && ((backendHost && h === backendHost) || /\.supabase\.(?:co|in)$/.test(h));
  } catch { return false; }
}

if (!window.__eduFetchGuard) {
  window.__eduFetchGuard = true;
  const original = window.fetch.bind(window);
  window.fetch = (input, init) => {
    if (!navigator.onLine && isBackend(input)) {
      return Promise.reject(new TypeError('Offline: request to the backend was skipped'));
    }
    return original(input, init);
  };
}

// ═══ 2. Footer version ══════════════════════════════════════════════
const KEY = 'footer.version';
const WORD = { en: 'Version', fr: 'Version', ar: 'الإصدار' };
let current = '';

function apply() {
  if (!current) return;
  const I = (window.I18N = window.I18N || {});
  I[KEY] = { en: `${WORD.en} ${current}`, fr: `${WORD.fr} ${current}`, ar: `${WORD.ar} ${current}` };
  const l = (document.documentElement.lang || 'en').slice(0, 2);
  document.querySelectorAll('[data-i18n="footer.version"]').forEach((n) => { n.textContent = I[KEY][l] || I[KEY].en; });
}

export async function getVersion() {
  if (current) return current;
  try {
    const r = await fetch('/versions.log');
    if (!r.ok) return '';
    const all = [...(await r.text()).matchAll(/^(\d+\.\d+\.\d+)\s/gm)];
    if (all.length) current = all[all.length - 1][1];
  } catch { /* offline and not cached: keep the static text */ }
  return current;
}

window.__eduVersion = '';
getVersion().then((v) => { window.__eduVersion = v; apply(); });
document.addEventListener('partials:ready', apply);
window.addEventListener('edu:lang-changed', () => setTimeout(apply, 0));

// ═══ 3. Offline and update banners ══════════════════════════════════
const T = {
  offline: { en: 'You are offline. Pages you already opened still work.',
             fr: 'Vous êtes hors ligne. Les pages déjà ouvertes restent disponibles.',
             ar: 'أنت غير متصل. الصفحات التي فتحتها سابقًا ما زالت تعمل.' },
  online:  { en: 'Back online.', fr: 'De nouveau en ligne.', ar: 'عدت إلى الاتصال.' },
  update:  { en: 'A new version is available.', fr: 'Une nouvelle version est disponible.', ar: 'يتوفر إصدار جديد.' },
  reload:  { en: 'Reload', fr: 'Actualiser', ar: 'إعادة التحميل' },
  later:   { en: 'Later', fr: 'Plus tard', ar: 'لاحقًا' },
  // Save-failure notice (0.0.57)
  saveFail: { en: 'Your progress could not be saved on this device. Storage may be full or blocked (private browsing). Free some space or leave private mode, then try again.',
              fr: "Votre progression n'a pas pu être enregistrée sur cet appareil. Le stockage est peut-être plein ou bloqué (navigation privée). Libérez de l'espace ou quittez la navigation privée, puis réessayez.",
              ar: 'تعذّر حفظ تقدّمك على هذا الجهاز. قد تكون مساحة التخزين ممتلئة أو محظورة (التصفح الخاص). حرّر بعض المساحة أو اخرج من الوضع الخاص، ثم حاول مرة أخرى.' },
  saveOk:   { en: 'Got it', fr: 'Compris', ar: 'فهمت' }
};
let lang = (document.documentElement.lang || 'en').slice(0, 2);
const tr = (k) => (T[k] && (T[k][lang] || T[k].en)) || k;

const CSS = `
.pwa-banners{position:fixed;inset-inline:0;bottom:0;z-index:2147483000;display:flex;flex-direction:column;gap:.5rem;
  padding:.5rem .75rem calc(.5rem + env(safe-area-inset-bottom));pointer-events:none}
.pwa-banner{pointer-events:auto;margin-inline:auto;max-width:42rem;width:100%;box-sizing:border-box;display:flex;flex-wrap:wrap;
  align-items:center;gap:.5rem .75rem;padding:.65rem .9rem;border-radius:12px;background:#1b1f24;color:#fff;
  font:500 .9rem/1.4 system-ui,-apple-system,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.35)}
.pwa-banner__msg{flex:1 1 12rem;margin:0}
.pwa-banner button{font:inherit;font-weight:600;cursor:pointer;border-radius:8px;padding:.4rem .9rem;min-height:2.25rem;border:2px solid #fff}
.pwa-banner__go{background:#fff;color:#1b1f24}
.pwa-banner__no{background:transparent;color:#fff}
.pwa-banner button:focus-visible{outline:3px solid #8ab4ff;outline-offset:2px}
`;

let wrap = null;
function root() {
  if (wrap) return wrap;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  wrap = document.createElement('div'); wrap.className = 'pwa-banners';
  document.body.appendChild(wrap);
  return wrap;
}
function mk(id) {
  const el = document.createElement('div');
  el.className = 'pwa-banner'; el.id = id; el.setAttribute('role', 'status');
  root().appendChild(el);
  return el;
}

// ── Offline ──
let offEl = null, offTimer = 0;
function showOffline() {
  clearTimeout(offTimer);
  if (!offEl) { offEl = mk('pwa-offline'); }
  offEl.replaceChildren();
  const p = document.createElement('p'); p.className = 'pwa-banner__msg'; p.textContent = tr('offline');
  offEl.appendChild(p);
}
function showOnline() {
  if (!offEl) return;
  offEl.replaceChildren();
  const p = document.createElement('p'); p.className = 'pwa-banner__msg'; p.textContent = tr('online');
  offEl.appendChild(p);
  offTimer = setTimeout(() => { offEl && offEl.remove(); offEl = null; }, 3000);
}

// ── Update ──
let upEl = null;
function showUpdate() {
  if (!upEl) upEl = mk('pwa-update');
  upEl.replaceChildren();
  const p = document.createElement('p'); p.className = 'pwa-banner__msg'; p.textContent = tr('update');
  const go = document.createElement('button'); go.type = 'button'; go.className = 'pwa-banner__go'; go.textContent = tr('reload');
  go.addEventListener('click', () => location.reload());
  const no = document.createElement('button'); no.type = 'button'; no.className = 'pwa-banner__no'; no.textContent = tr('later');
  no.addEventListener('click', () => { upEl.remove(); upEl = null; });
  upEl.append(p, go, no);
}

// ── Save failed (store.js could not write to localStorage) ──
let sfEl = null;
function showSaveFail() {
  if (!sfEl) { sfEl = mk('pwa-savefail'); sfEl.setAttribute('role', 'alert'); }
  sfEl.replaceChildren();
  const p = document.createElement('p'); p.className = 'pwa-banner__msg'; p.textContent = tr('saveFail');
  const no = document.createElement('button'); no.type = 'button'; no.className = 'pwa-banner__go'; no.textContent = tr('saveOk');
  no.addEventListener('click', () => { sfEl.remove(); sfEl = null; });
  sfEl.append(p, no);
}

function init() {
  if (!navigator.onLine) showOffline();
  addEventListener('edu:save-failed', showSaveFail);
  if (window.__eduSaveFailed) showSaveFail();        // failure happened before this module loaded
  addEventListener('offline', showOffline);
  addEventListener('online', showOnline);
  addEventListener('edu:sw-updated', showUpdate);
  if (window.__eduSwUpdated) showUpdate();           // event fired before this module loaded
  addEventListener('edu:lang-changed', (e) => {
    lang = ((e.detail && e.detail.lang) || document.documentElement.lang || 'en').slice(0, 2);
    if (offEl) (navigator.onLine ? showOnline : showOffline)();
    if (upEl) showUpdate();
    if (sfEl) showSaveFail();
  });
}
if (document.body) init(); else addEventListener('DOMContentLoaded', init);
