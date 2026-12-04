// contact.js — builds /contact.html from window.CONTACT (data_contact.js).
// Text reaches the page only through shared/dom.js (everything is escaped); no innerHTML, no inline handlers.
import { html, mount } from '/shared/dom.js';
import { prefs } from '/shared/store.js';

const lang = () => {
  const l = (prefs.get().lang || document.documentElement.lang || 'en').slice(0, 2);
  return ['en', 'fr', 'ar'].includes(l) ? l : 'en';
};
const t = (key) => {
  const e = (window.I18N || {})[key];
  return e ? (e[lang()] ?? e.en ?? key) : key;
};
// Accept only http(s), mailto, tel and site paths. Anything else (javascript:, data:, ...) is dropped.
const safeUrl = (u) => (typeof u === 'string' && /^(https?:\/\/|mailto:|tel:|\/(?![\/\\]))/i.test(u.trim()) ? u.trim() : '');
const isExternal = (u) => /^https?:/i.test(u);

let photoFailed = false;
const imgFailed = new Set();   // social ids whose image did not load: they fall back to the emoji

function profileView(C, L) {
  const email = C.email ? safeUrl('mailto:' + C.email) : '';
  const phone = C.phone ? safeUrl('tel:' + String(C.phone).replace(/[^\d+]/g, '')) : '';
  const photo = !photoFailed ? safeUrl(C.photo) : '';
  return html`
    <div class="contact-profile__photo">
      ${photo
        ? html`<img class="contact-profile__img" src="${photo}" alt="${t('contact.photoAlt')}" width="130" height="130">`
        : html`<span class="contact-profile__initials" aria-hidden="true">${C.initials || (L.name || '?').charAt(0)}</span>`}
    </div>
    <div class="contact-profile__info">
      <h2 class="contact-profile__name">${L.name}</h2>
      <p class="contact-profile__title">${L.title}</p>
      <p class="contact-profile__bio">${L.bio}</p>
      <ul class="contact-profile__details">
        ${L.location ? html`<li><span aria-hidden="true">📍</span> <span class="sr-only">${t('contact.location')}: </span>${L.location}</li>` : ''}
        ${email ? html`<li><span aria-hidden="true">✉️</span> <span class="sr-only">${t('contact.email')}: </span><a href="${email}" dir="ltr">${C.email}</a></li>` : ''}
        ${phone ? html`<li><span aria-hidden="true">📱</span> <span class="sr-only">${t('contact.phone')}: </span><a href="${phone}" dir="ltr">${C.phone}</a></li>` : ''}
      </ul>
    </div>`;
}

function iconView(S) {
  const src = imgFailed.has(S.id) ? '' : safeUrl(S.image);
  return src
    ? html`<img class="contact-social__img" src="${src}" data-social="${S.id}" alt="" width="28" height="28" loading="lazy">`
    : html`<span class="contact-social__icon" aria-hidden="true">${S.icon || '🔗'}</span>`;
}

function socialView(S, l) {
  const name = (S[l] && S[l].name) || (S.en && S.en.name) || S.id;
  const link = safeUrl(S.link);
  if (!link) {
    return html`<li><span class="contact-social__card is-disabled" title="${t('contact.noLink')}">
      ${iconView(S)}<span>${name}</span>
      <span class="sr-only">${t('contact.noLink')}</span></span></li>`;
  }
  return html`<li><a class="contact-social__card" href="${link}"
      ${isExternal(link) ? html`target="_blank" rel="noopener noreferrer"` : ''}>
      ${iconView(S)}<span>${name}</span>
      ${isExternal(link) ? html`<span class="sr-only"> ${t('contact.newTab')}</span>` : ''}</a></li>`;
}

function render() {
  const C = window.CONTACT || {};
  const l = lang();
  const L = (C.profile && (C.profile[l] || C.profile.en)) || {};
  mount(document.getElementById('profile'), profileView(C, L));
  const img = document.querySelector('.contact-profile__img');
  if (img) img.addEventListener('error', () => { photoFailed = true; render(); }, { once: true });

  const socials = (C.socials || []).filter((s) => C.showUnset || safeUrl(s.link));
  document.getElementById('socialSection').hidden = socials.length === 0;
  mount(document.getElementById('socialGrid'), html`${socials.map((s) => socialView(s, l))}`);

  document.querySelectorAll('.contact-social__img').forEach((im) => {
    im.addEventListener('error', () => { imgFailed.add(im.dataset.social); render(); }, { once: true });
  });

  const name = L.name ? ` — ${L.name}` : '';
  document.title = `${t('footer.contact')}${name} · ${t('app.title')}`;
}

export function initContact() {
  render();
  window.addEventListener('edu:lang-changed', render);
  prefs.onChange((c) => { if (c.lang) render(); });
}
