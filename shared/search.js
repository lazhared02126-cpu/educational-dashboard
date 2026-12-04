// shared/search.js — "Search lessons" box for the Arabic and Philo home pages.
//
//   initSearch({ curriculum: window.CURRICULUM, grid: document.getElementById('yearGrid') })
//
// It reads the curriculum data you already have (no extra file, works offline), finds lessons and texts
// whose name (in ANY of the three languages) or whose year / section / module / subsection name contains
// every word typed, and lists them with a direct link. Lessons that have no page yet are not listed;
// the box only says how many more are coming. Accents, Arabic diacritics and alef/ya/ta-marbuta variants are ignored.
import { html, mount } from './dom.js';
import { prefs } from './store.js';

const T = {
  en: { label: 'Search lessons', ph: 'Search a lesson or a text…', clear: 'Clear search', short: 'Type at least 2 letters.',
        none: 'No lesson found.', one: 'result', many: 'results', soon: 'more matching lessons are coming soon', more: 'Showing the first {n}. Type more words to narrow down.' },
  fr: { label: 'Rechercher une leçon', ph: 'Rechercher une leçon ou un texte…', clear: 'Effacer la recherche', short: 'Saisissez au moins 2 lettres.',
        none: 'Aucune leçon trouvée.', one: 'résultat', many: 'résultats', soon: 'autres leçons correspondantes arrivent bientôt', more: 'Les {n} premiers résultats sont affichés. Ajoutez des mots pour affiner.' },
  ar: { label: 'ابحث عن درس', ph: 'ابحث عن درس أو نص…', clear: 'مسح البحث', short: 'اكتب حرفين على الأقل.',
        none: 'لم يتم العثور على أي درس.', one: 'نتيجة', many: 'نتائج', soon: 'دروس أخرى مطابقة ستتوفر قريباً', more: 'تم عرض أول {n} نتيجة. أضف كلمات لتضييق البحث.' }
};
const MAX = 60;

// ── text normalisation ──────────────────────────────────────────
export const norm = (s) => String(s == null ? '' : s)
  .toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '')   // accents, Arabic diacritics, tatweel
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[’‘`]/g, "'").replace(/œ/g, 'oe');

const strings = (n) => (n == null ? [] : typeof n === 'string' ? [n] : Object.values(n).filter((v) => typeof v === 'string'));

// ── flatten the curriculum into a list of lessons / texts ───────
export function collect(cur) {
  const out = [];
  const add = (kind, node, trail) => {
    const link = typeof node.link === 'string' ? node.link : null;
    out.push({
      kind, name: node.name, link, available: !!link && node.placeholder !== true, trail,
      nameHay: norm(strings(node.name).join(' ')),
      hay: norm([...strings(node.name), ...trail.flatMap(strings)].join(' '))
    });
  };
  const walk = (node, trail, year) => {
    if (Array.isArray(node)) { node.forEach((n) => walk(n, trail, year)); return; }
    if (!node || typeof node !== 'object') return;
    if ('link' in node && node.name) {                         // a lesson
      add('lesson', node, trail);
      (node.texts || []).forEach((x) => { if (x && x.name) add('text', x, [...trail, node.name]); });
      return;
    }
    const here = node.name ? [...trail, node.name] : trail;
    const yr = Array.isArray(node.sections) ? node : year;
    for (const [k, v] of Object.entries(node)) {
      if (k === 'sections' || k === 'name' || /Palette$/.test(k)) continue;
      if (/BySection$/.test(k) && v && typeof v === 'object') {   // modulesBySection / categoriesBySection
        for (const [sid, inner] of Object.entries(v)) {
          const sec = ((yr && yr.sections) || []).find((s) => s.id === sid);
          walk(inner, sec ? [...here, sec.name] : here, yr);
        }
      } else walk(v, here, yr);
    }
  };
  walk((cur && cur.years) || [], [], null);
  return out;
}

export function search(entries, query) {
  const tokens = norm(query).split(/\s+/).filter(Boolean);
  if (!tokens.length || norm(query).replace(/\s/g, '').length < 2) return { tokens, hits: [], soon: 0, total: 0, short: true };
  const m = entries.filter((e) => tokens.every((tk) => e.hay.includes(tk)));
  const avail = m.filter((e) => e.available);
  const score = (e) => tokens.filter((tk) => e.nameHay.includes(tk)).length;
  const hits = avail.map((e, i) => [e, i]).sort((a, b) => score(b[0]) - score(a[0]) || a[1] - b[1]).map((x) => x[0]);
  return { tokens, hits, soon: m.length - avail.length, total: hits.length, short: false };
}

// ── the box ─────────────────────────────────────────────────────
export function initSearch({ curriculum, grid }) {
  if (!grid || document.getElementById('siteSearch')) return null;
  const entries = collect(curriculum);
  const root = document.createElement('div');
  root.id = 'siteSearch'; root.className = 'site-search'; root.setAttribute('role', 'search');
  grid.before(root);
  let q = '';
  let timer = 0;
  const lang = () => { const l = prefs.get().lang || document.documentElement.lang || 'en'; return T[l] ? l : 'en'; };
  const tx = (k) => T[lang()][k];
  const name = (n) => (typeof n === 'string' ? n : (n && (n[lang()] || n.en || n.fr || n.ar)) || '');
  const $ = (sel) => root.querySelector(sel);

  function shell() {
    mount(root, html`
      <label class="site-search__label" for="siteSearchInput">${tx('label')}</label>
      <div class="site-search__row">
        <input id="siteSearchInput" class="site-search__input" type="search" autocomplete="off" spellcheck="false"
               placeholder="${tx('ph')}" value="${q}">
        <button type="button" class="site-search__clear" aria-label="${tx('clear')}" ${q ? '' : 'hidden'}>✕</button>
      </div>
      <p class="site-search__status" role="status" aria-live="polite"></p>
      <ul class="site-search__list"></ul>`);
    const input = $('input');
    input.addEventListener('input', () => { q = input.value; clearTimeout(timer); timer = setTimeout(update, 120); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Escape') reset(); });
    $('.site-search__clear').addEventListener('click', () => { reset(); input.focus(); });
    update();
  }
  function reset() { q = ''; $('input').value = ''; update(); }

  function update() {
    const r = search(entries, q);
    const active = q.trim().length > 0;
    grid.hidden = active;
    $('.site-search__clear').hidden = !active;
    const status = $('.site-search__status'), list = $('.site-search__list');
    if (!active) { status.textContent = ''; mount(list, ''); return; }
    if (r.short) { status.textContent = tx('short'); mount(list, ''); return; }
    const shown = r.hits.slice(0, MAX);
    let s = r.total ? `${r.total} ${r.total === 1 ? tx('one') : tx('many')}` : tx('none');
    if (r.soon) s += ` · ${r.soon} ${tx('soon')}`;
    if (r.total > MAX) s += ` · ${tx('more').replace('{n}', MAX)}`;
    status.textContent = s;
    mount(list, html`${shown.map((e) => html`
      <li class="site-search__item"><a href="${e.link}">
        <span class="site-search__name">${name(e.name)}</span>
        <span class="site-search__trail">${e.trail.map(name).filter(Boolean).join(' › ')}</span>
      </a></li>`)}`);
  }

  shell();
  window.addEventListener('edu:lang-changed', shell);
  return { search: (v) => { q = v; $('input').value = v; update(); }, reset };
}
