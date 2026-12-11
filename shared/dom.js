// shared/dom.js — the ONE place that turns strings into page content.
//
//   html`<p>${userText}</p>`   every ${value} is escaped automatically (HTML-special characters become text).
//                              Values that are already html`` results are kept as they are; arrays are joined.
//   raw(str)                   marks a string you built yourself and already escaped (use rarely, review it).
//   mount(el, content)        replaces el's children. content = html`` / raw() result, or a plain string (shown as TEXT).
//   clear(el)                  removes all children.
//
// Rule for the whole code base: no `.innerHTML =` anywhere. Since 0.0.58 shared/include.js also parses its partials
// with DOMParser (it was the only exception). The Batch 4 self-test checks this.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]);

class Safe {
  constructor(s) { this.s = s; }
  toString() { return this.s; }
}
export const raw = (s) => new Safe(String(s == null ? '' : s));

function part(v) {
  if (v instanceof Safe) return v.s;
  if (Array.isArray(v)) return v.map(part).join('');
  if (v === null || v === undefined || v === false) return '';
  return esc(v);
}

export function html(strings, ...vals) {
  let out = strings[0];
  for (let i = 0; i < vals.length; i++) out += part(vals[i]) + strings[i + 1];
  return new Safe(out);
}

export function mount(el, content) {
  const s = content instanceof Safe ? content.s : esc(content);
  // DOMParser builds an inert document: nothing runs while parsing; scripts never execute.
  const doc = new DOMParser().parseFromString('<!doctype html><body>' + s, 'text/html');
  el.replaceChildren(...doc.body.childNodes);
}

export const clear = (el) => el.replaceChildren();

// ── shared stylesheet ─────────────────────────────────────────────
// /shared/ui.css holds the dialog, avatar, lesson-toolbar and search styles. Home pages and generated lessons link it
// in their <head>; every other page gets it from here. Safe to call many times: it adds the link only when missing.
export function ensureUiCss() {
  if (document.querySelector('link[rel="stylesheet"][href$="/shared/ui.css"], link[data-edu-ui]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet'; link.dataset.eduUi = '';
  link.href = new URL('./ui.css', import.meta.url).href;
  document.head.appendChild(link);
}
