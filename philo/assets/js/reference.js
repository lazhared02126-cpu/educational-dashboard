// philo/assets/js/reference.js — renders the encyclopedia pages from window.REFERENCE.
// <body data-ref-type="authors|schools|concepts|library|encyclopedia">
// Cards are native <button>/<a> elements, so keyboard and screen readers work without ARIA tricks.
import { prefs } from '/shared/store.js';
import { initHeader, externalAppLink } from '/shared/ui.js';
import { initInstallButton } from '/shared/install.js';
import { applyI18n } from '/shared/i18n.js';
import { mount, raw } from '/shared/dom.js';

const TYPE = document.body.dataset.refType;
const REF = window.REFERENCE || {};
const PAGES = ['encyclopedia', 'authors', 'schools', 'concepts', 'library'];
const lang = () => prefs.get().lang || document.documentElement.lang || 'fr';
const tr = (o) => (o && (o[lang()] ?? o.fr ?? o.en)) || '';
const i18nT = (k) => { const e = (window.I18N || {})[k]; return e ? (e[lang()] ?? e.en) : k; };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const put = (el, s) => mount(el, raw(s));   // s is built only from esc() output

const find = (id) => {
  for (const [type, list] of [['authors', REF.authors], ['schools', REF.schools], ['concepts', REF.concepts]]) {
    const hit = (list || []).find((x) => x.id === id);
    if (hit) return { type, hit };
  }
  return null;
};
const related = (ids) => (ids || []).map((id) => {
  const f = find(id);
  return f ? `<a class="ref-chip" href="/philo/${f.type}.html#${esc(id)}">${esc(tr(f.hit.name))}</a>` : `<span class="ref-chip">${esc(id)}</span>`;
}).join('');

function nav() {
  const el = document.getElementById('refNav');
  if (!el) return;
  put(el, PAGES.map((p) =>
    `<a href="/philo/${p}.html"${p === TYPE ? ' aria-current="page"' : ''}>${esc(i18nT('page.' + p))}</a>`).join(''));
}

function card(item) {
  const links = related(item.keyAuthors || item.tags);
  const id = `ref-${item.id}`;
  return `<article class="reference-card" id="${esc(item.id)}">
    <h2 class="reference-card__title">${esc(tr(item.name || item.title))}</h2>
    <p class="reference-card__meta">${esc(tr(item.meta))}</p>
    <p class="reference-card__summary">${esc(tr(item.summary))}</p>
    <button type="button" class="reference-card__toggle" aria-expanded="false" aria-controls="${id}">${esc(i18nT('page.more'))}</button>
    <div class="reference-card__detail" id="${id}" hidden>
      <p>${esc(tr(item.detail))}</p>
      ${links ? `<p class="reference-card__related"><span>${esc(i18nT('page.related'))}:</span> ${links}</p>` : ''}
    </div>
  </article>`;
}

function renderList() {
  const grid = document.getElementById('refGrid');
  if (!grid) return;
  const open = new Set([...grid.querySelectorAll('.reference-card__toggle[aria-expanded="true"]')].map((b) => b.getAttribute('aria-controls')));
  put(grid, (REF[TYPE] || []).map(card).join(''));
  grid.querySelectorAll('.reference-card__toggle').forEach((b) => {
    const panel = document.getElementById(b.getAttribute('aria-controls'));
    const set = (on) => {
      b.setAttribute('aria-expanded', String(on));
      panel.hidden = !on;
      b.textContent = i18nT(on ? 'page.less' : 'page.more');
    };
    b.addEventListener('click', () => set(b.getAttribute('aria-expanded') !== 'true'));
    if (open.has(panel.id)) set(true);
  });
  // deep link: authors.html#kant opens that card
  const target = location.hash ? grid.querySelector('#' + CSS.escape(location.hash.slice(1))) : null;
  if (target) { target.querySelector('.reference-card__toggle').click(); target.classList.add('is-target'); }
}

function renderHub() {
  const grid = document.getElementById('refGrid');
  if (!grid) return;
  const icons = { authors: '✍️', schools: '🏛️', concepts: '💡', library: '📚' };
  put(grid, ['authors', 'schools', 'concepts', 'library'].map((p) =>
    `<a class="reference-card reference-card--link" href="/philo/${p}.html">
      <span class="reference-card__icon" aria-hidden="true">${icons[p]}</span>
      <h2 class="reference-card__title">${esc(i18nT('page.' + p))}</h2>
      <p class="reference-card__meta">${(REF[p] || []).length} ${esc(i18nT('page.entries'))}</p>
      <p class="reference-card__summary">${esc(i18nT('page.' + p + 'Subtitle'))}</p>
    </a>`).join(''));
}

function render() { nav(); (TYPE === 'encyclopedia' ? renderHub : renderList)(); }

initHeader();
initInstallButton();
externalAppLink('arabic');
render();
window.addEventListener('edu:lang-changed', () => { applyI18n(); render(); });
