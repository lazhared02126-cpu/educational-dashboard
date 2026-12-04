// shared/lesson-tools.js — "Download PDF" + "Share" buttons for lesson pages.
// Related files: lesson-tools.css (screen + print look), auth.js (official_registered check),
//                tools/resolve-og.mjs (preview image chosen at deploy time).
//
// WHAT IT DOES
//   - Adds a toolbar under the lesson <h1>.
//   - PDF  = browser print dialog ("Save as PDF") with a print-only header/footer:
//       header: 1 logo + app name | 2 year › section › category › module › submodule | 3 lesson title
//       footer: © + developer + version (from /versions.log) ; the page number is a CSS @page box.
//     Only for signed-in users whose session has  official_registered === true.
//   - Share = system share sheet when available, otherwise Facebook / WhatsApp / X / Telegram / e-mail / copy link.
//     The preview image comes from the <meta property="og:image"> tags written by the generator.
//
// NOTE: the registered-user check is client-side (hides the feature, it is not security).
import { CONFIG, loadApps } from './config.js';
import { auth } from './auth.js';
import { openAuthModal } from './auth-modal.js';

const REQUIRED_KEY = 'official_registered';          // key in the session user object
const REQUIRE_OFFICIAL = CONFIG.requireOfficialToPrint !== false;
const DEVELOPER = 'Mejri Ziad';
const FALLBACK_VERSION = '0.0.40';

const T = {
  en: { pdf: 'Download PDF', share: 'Share', tools: 'Lesson tools', needLogin: 'PDF download is reserved for registered members. Please sign in.',
        printMsg: 'Printing is reserved for registered members. Please sign in and use the “Download PDF” button.',
        copy: 'Copy link', copied: 'Link copied', mail: 'E-mail', shareTitle: 'Share this lesson', developed: 'Developed by', version: 'Version', page: 'Page' },
  fr: { pdf: 'Télécharger en PDF', share: 'Partager', tools: 'Outils de la leçon', needLogin: 'Le téléchargement PDF est réservé aux membres inscrits. Veuillez vous connecter.',
        printMsg: 'L’impression est réservée aux membres inscrits. Connectez-vous et utilisez le bouton « Télécharger en PDF ».',
        copy: 'Copier le lien', copied: 'Lien copié', mail: 'E-mail', shareTitle: 'Partager cette leçon', developed: 'Développé par', version: 'Version', page: 'Page' },
  ar: { pdf: 'تنزيل PDF', share: 'مشاركة', tools: 'أدوات الدرس', needLogin: 'تنزيل PDF متاح للأعضاء المسجّلين فقط. يرجى تسجيل الدخول.',
        printMsg: 'الطباعة متاحة للأعضاء المسجّلين فقط. سجّل الدخول واستخدم زر «تنزيل PDF».',
        copy: 'نسخ الرابط', copied: 'تم نسخ الرابط', mail: 'بريد إلكتروني', shareTitle: 'شارك هذا الدرس', developed: 'تطوير', version: 'الإصدار', page: 'صفحة' }
};
const lang = () => { const l = (document.documentElement.lang || 'en').slice(0, 2); return T[l] ? l : 'en'; };
const t = (k) => T[lang()][k];
const pick = (n) => (n && (n[lang()] || n.en || n.fr || n.ar)) || '';

// ── who may print ───────────────────────────────────────────────
function canPrint() {
  if (!REQUIRE_OFFICIAL) return true;
  try { const u = auth.getUser(); return !!(u && u[REQUIRED_KEY] === true); } catch { return false; }
}
function syncGate() {
  const ok = canPrint();
  document.documentElement.dataset.printOk = ok ? 'true' : 'false';
  document.documentElement.style.setProperty('--lt-print-msg', JSON.stringify(t('printMsg')));
}

// ── where is this lesson in the curriculum ──────────────────────
async function loadCurriculum(app) {
  if (window.CURRICULUM) return window.CURRICULUM;
  const entry = (await loadApps()).find((a) => a.id === app);
  if (!entry || !entry.curriculum) return null;     // only apps marked "curriculum": true in apps.json have a data_curriculum.js
  await new Promise((res) => {
    const s = document.createElement('script');
    s.src = `/${app}/data_curriculum.js`; s.onload = res; s.onerror = res;
    document.head.appendChild(s);
  });
  return window.CURRICULUM || null;
}
function findTrail(cur, path) {
  const hit = (ls) => (ls || []).find((l) => l.link === path);
  // a text page: its lesson is part of the trail
  const hitText = (ls) => {
    for (const l of ls || []) { const x = (l.texts || []).find((t) => t.link === path); if (x) return { parent: l, text: x }; }
    return null;
  };
  const inLessons = (ls, parts) => {
    const l = hit(ls); if (l) return { parts, lesson: l };
    const t = hitText(ls); if (t) return { parts: [...parts, t.parent], lesson: t.text };
    return null;
  };
  for (const y of (cur && cur.years) || []) {
    const secs = y.sections || [];
    if (y.modulesBySection) {                       // Philo: year > section > module > [submodule] > lesson
      for (const [sid, mods] of Object.entries(y.modulesBySection)) {
        const sec = secs.find((s) => s.id === sid) || null;
        for (const mod of mods || []) {
          let r = inLessons(mod.lessons, [y, sec, mod]);
          if (r) return r;
          for (const sub of mod.subsections || []) {
            r = inLessons(sub.lessons, [y, sec, mod, sub]);
            if (r) return r;
          }
        }
      }
      continue;
    }
    const groups = y.categoriesBySection
      ? Object.entries(y.categoriesBySection).map(([sid, cats]) => ({ sec: secs.find((s) => s.id === sid) || null, cats }))
      : [{ sec: null, cats: y.categories }];
    for (const { sec, cats } of groups) {
      for (const cat of Object.values(cats || {})) {
        for (const mod of (cat && cat.modules) || []) {
          let l = hit(mod.lessons);
          if (l) return { parts: [y, sec, cat, mod], lesson: l };
          for (const sub of mod.subsections || []) {
            l = hit(sub.lessons);
            if (l) return { parts: [y, sec, cat, mod, sub], lesson: l };
          }
        }
      }
    }
  }
  return null;
}

// ── version from versions.log (last "0.0.N" heading) ────────────
let version = FALLBACK_VERSION;
fetch('/versions.log').then((r) => r.ok ? r.text() : '').then((txt) => {
  const all = [...txt.matchAll(/^(\d+\.\d+\.\d+)\s/gm)];
  if (all.length) version = all[all.length - 1][1];
}).catch(() => {});

// ── print-only header / footer ──────────────────────────────────
const state = { trail: [], title: '', app: 'arabic' };
let appsList = [];                                   // /apps.json (names, which apps have a curriculum)
loadApps().then((l) => { appsList = l; });
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
function appName() {
  const i = (window.I18N || {})['app.title'];
  return (i && (i[lang()] || i.en)) || (appsList.find((a) => a.id === state.app) || {}).short_name || 'Edu Dash';
}
function buildPrintBlocks() {
  document.querySelectorAll('.lt-print-header, .lt-print-footer').forEach((n) => n.remove());
  const head = el('div', 'lt-print-header'); head.setAttribute('aria-hidden', 'true');
  const l1 = el('div', 'lt-ph1');
  const logo = document.createElement('img');
  logo.src = `/${state.app}/assets/icons/icon-96x96.png`; logo.alt = ''; logo.width = 28; logo.height = 28;
  l1.append(logo, el('span', '', appName()));
  head.append(l1, el('div', 'lt-ph2', state.trail.filter(Boolean).join(' › ')), el('div', 'lt-ph3', state.title));
  const foot = el('div', 'lt-print-footer'); foot.setAttribute('aria-hidden', 'true');
  foot.textContent = `© ${new Date().getFullYear()} ${appName()}  ·  ${t('developed')}: ${DEVELOPER}  ·  ${t('version')} ${version}`;
  document.body.append(head, foot);
  document.documentElement.style.setProperty('--lt-page-label', JSON.stringify(t('page') + ' '));
}
let savedTitle = '';
window.addEventListener('beforeprint', () => {
  syncGate(); buildPrintBlocks();
  savedTitle = document.title;                       // browsers use the title as the PDF file name
  if (state.title) document.title = state.title;
});
window.addEventListener('afterprint', () => { if (savedTitle) document.title = savedTitle; });

// ── toolbar ─────────────────────────────────────────────────────
function shareData() {
  const url = location.origin + location.pathname;
  return { url, title: state.title || document.title, text: [appName(), ...state.trail].filter(Boolean).join(' › ') };
}
function buildToolbar() {
  if (document.querySelector('.lesson-tools')) return;
  const main = document.querySelector('main'); if (!main) return;
  const bar = el('div', 'lesson-tools'); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', t('tools'));
  const status = el('span', 'lt-status'); status.setAttribute('role', 'status');
  const say = (m) => { status.textContent = ''; setTimeout(() => { status.textContent = m; }, 30); };

  const pdf = el('button', 'lt-btn', t('pdf')); pdf.type = 'button';
  pdf.addEventListener('click', () => {
    syncGate();
    if (!canPrint()) { say(t('needLogin')); try { openAuthModal('signIn'); } catch {} return; }
    buildPrintBlocks(); window.print();
  });

  const share = el('button', 'lt-btn', t('share')); share.type = 'button';
  share.setAttribute('aria-expanded', 'false');
  const list = el('ul', 'lt-share-list'); list.hidden = true; list.setAttribute('aria-label', t('shareTitle'));
  const addLink = (label, href) => { const li = el('li'); const a = el('a', '', label); a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; li.append(a); list.append(li); };
  const fillList = () => {
    list.textContent = '';
    const { url, title, text } = shareData(), u = encodeURIComponent(url), tt = encodeURIComponent(title);
    addLink('Facebook', `https://www.facebook.com/sharer/sharer.php?u=${u}`);
    addLink('WhatsApp', `https://wa.me/?text=${tt}%20${u}`);
    addLink('X', `https://twitter.com/intent/tweet?url=${u}&text=${tt}`);
    addLink('Telegram', `https://t.me/share/url?url=${u}&text=${tt}`);
    addLink(t('mail'), `mailto:?subject=${tt}&body=${encodeURIComponent(text)}%0A${u}`);
    const li = el('li'); const b = el('button', 'lt-link', t('copy')); b.type = 'button';
    b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(url); say(t('copied')); } catch { window.prompt(t('copy'), url); } });
    li.append(b); list.append(li);
  };
  share.addEventListener('click', async () => {
    const d = shareData();
    if (navigator.share) { try { await navigator.share(d); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    fillList();
    list.hidden = !list.hidden; share.setAttribute('aria-expanded', String(!list.hidden));
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !list.hidden) { list.hidden = true; share.setAttribute('aria-expanded', 'false'); share.focus(); } });

  bar.append(pdf, share, status, list);
  const h1 = main.querySelector('h1');
  if (h1) h1.after(bar); else main.prepend(bar);
}

// ── init ────────────────────────────────────────────────────────
(async function init() {
  const css = document.createElement('link'); css.rel = 'stylesheet';
  css.href = new URL('./lesson-tools.css', import.meta.url).href; document.head.appendChild(css);
  state.app = location.pathname.split('/')[1] || 'arabic';
  const h1 = document.querySelector('main h1');
  state.title = h1 ? h1.textContent.trim() : document.title;
  try {
    const cur = await loadCurriculum(state.app);
    const f = cur && findTrail(cur, location.pathname);
    if (f) { state.trail = f.parts.map(pick); state.title = pick(f.lesson.name) || state.title; }
  } catch {}
  syncGate();
  auth.onChange(syncGate);
  buildToolbar();
  document.addEventListener('edu:lang', () => { const b = document.querySelector('.lesson-tools'); if (b) { b.remove(); buildToolbar(); } });
})();
