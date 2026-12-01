// shared/version.js — the version shown in footers comes from versions.log (last "0.0.N" entry).
// Loaded by register-sw.js on every page, so static pages (including generated lesson pages that
// still carry an old "Version 0.0.x" string) show the current version without being regenerated.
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
