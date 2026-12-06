// shared/config.js — single source of truth for build-time choices.
export const CONFIG = {
  siteUrl: 'https://educ-dash.netlify.app',   // used for share/preview (og:) tags
  requireOfficialToPrint: true,   // PDF button needs session.official_registered === true
  backend: 'local',               // 'local' | 'supabase'
  supabaseUrl: '',                // fill only when backend === 'supabase'
  supabaseAnonKey: '',
  defaultLang: 'en'               // fallback when page lang + stored pref are missing
};

// The list of apps lives ONLY in /apps.json (id, name, path, colours, launcher card text, "curriculum": true when the
// app has a data_curriculum.js). Read it with loadApps(); it is fetched once and cached.
let appsPromise = null;
/** Promise of the apps array from /apps.json ([] when it cannot be read). Also sets window.APPS for applyCardPalettes() below. */
export function loadApps() {
  if (!appsPromise) {
    appsPromise = fetch('/apps.json')
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then((j) => { const list = Array.isArray(j && j.apps) ? j.apps : []; window.APPS = list; return list; })
      .catch(() => { appsPromise = null; return []; });   // offline and not cached: try again next time
  }
  return appsPromise;
}
/** One app entry by id, or null. */
export async function getApp(id) { return (await loadApps()).find((a) => a.id === id) || null; }

// ─── Card palettes (was shared/palette.js) ──────────────────────
// Per-card colours and shadows derived from an accent colour. One implementation for every launcher.
// One implementation for every launcher (hub, and any future card grid).
// Cards: <el class="app-card" data-card-id="…">; items: { id, lightModePalette:{accent,iconBg}, darkModePalette:{…} }.
export function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '');
  const full = clean.length === 3 ? clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2] : clean;
  const m = /^([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(full);
  if (!m) return { r: 60, g: 50, b: 40 };
  return { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) };
}
export function getLuminance(r, g, b) {
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
export function getHue(r, g, b) {
  const rf = r / 255, gf = g / 255, bf = b / 255;
  const max = Math.max(rf, gf, bf), min = Math.min(rf, gf, bf), d = max - min;
  if (d === 0) return 0;
  let h = max === rf ? ((gf - bf) / d) % 6 : max === gf ? (bf - rf) / d + 2 : (rf - gf) / d + 4;
  h = Math.round(h * 60);
  return h < 0 ? h + 360 : h;
}
/** Colour tokens for one accent (pure: easy to test). */
export function cardTokens(accent, isDark) {
  const { r, g, b } = hexToRgb(accent);
  const lum = getLuminance(r, g, b), hue = getHue(r, g, b);
  const baseOp = 0.06 + (1 - lum) * 0.12, mul = isDark ? 1.45 : 1;
  let offsetX = 0;
  if (hue <= 50) offsetX = 2; else if (hue <= 100) offsetX = 1;
  else if (hue >= 200 && hue <= 280) offsetX = -2; else if (hue > 280 && hue <= 330) offsetX = -1;
  let blur = 10, blurHover = 30;
  if (hue <= 100) { blur = 12; blurHover = 34; } else if (hue >= 200 && hue <= 300) { blur = 8; blurHover = 26; }
  return {
    r, g, b, offsetX, blur, blurHover,
    opacity: Math.min(baseOp * mul, 0.22),
    opacityHover: Math.min(baseOp * 2.1 * mul, 0.40)
  };
}
export function applyCardPalettes(theme, { root = document, items = window.APPS || [], selector = '.app-card', idAttr = 'data-card-id' } = {}) {
  const isDark = theme === 'dark';
  root.querySelectorAll(selector).forEach((el) => {
    const app = items.find((c) => c.id === el.getAttribute(idAttr));
    if (!app) return;
    const pal = (isDark ? app.darkModePalette : app.lightModePalette) || {};
    const accent = pal.accent || '#4a7fd9';
    const k = cardTokens(accent, isDark);
    const set = (n, v) => el.style.setProperty(n, v);
    set('--card-accent', accent);
    if (pal.iconBg) set('--card-icon-bg', pal.iconBg); else el.style.removeProperty('--card-icon-bg');
    set('--card-accent-r', k.r); set('--card-accent-g', k.g); set('--card-accent-b', k.b);
    set('--card-shadow-opacity', k.opacity.toFixed(3));
    set('--card-shadow-opacity-hover', k.opacityHover.toFixed(3));
    set('--card-shadow-blur', k.blur + 'px'); set('--card-shadow-blur-hover', k.blurHover + 'px');
    set('--card-shadow-offset-x', k.offsetX + 'px'); set('--card-shadow-offset-y', '3px');
    set('--card-shadow-offset-y-hover', (6 + Math.abs(k.offsetX)) + 'px');
  });
}
