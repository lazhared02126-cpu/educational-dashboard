/**
 * MODULE SCRIPT  -  /arabic/y1s/catCommunication/module1
 * Exercise method for Communication lessons: "click the picture to zoom".
 * Markup in the lesson:  <button class="cm-image-frame" data-zoom><img src alt>…</button>
 *                        (+ an optional <figcaption> inside the same <figure>, used as caption)
 * The viewer is a native <dialog> built here (focus trap + Esc come for free).
 * Keys inside the viewer: + / - zoom, 0 reset, F full screen, Esc close. Drag to move, wheel to zoom.
 * Also: if the picture file is missing, the frame shows its text fallback instead of a broken icon.
 */
const T = {
  ar: { in: 'تكبير', out: 'تصغير', reset: 'إعادة', full: 'ملء الشّاشة', close: 'إغلاق', viewer: 'عارض الصورة' },
  fr: { in: 'Agrandir', out: 'Réduire', reset: 'Réinitialiser', full: 'Plein écran', close: 'Fermer', viewer: 'Visionneuse d’image' },
  en: { in: 'Zoom in', out: 'Zoom out', reset: 'Reset', full: 'Full screen', close: 'Close', viewer: 'Image viewer' }
};
const tr = () => T[document.documentElement.lang] || T.ar;
const MIN = 0.5, MAX = 4, STEP = 0.25;

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

function buildViewer() {
  const dlg = el('dialog', 'cm-viewer');
  const inner = el('div', 'cm-viewer__inner');
  const close = el('button', 'cm-viewer__btn cm-viewer__close', '✕');
  close.type = 'button';
  const stage = el('div', 'cm-viewer__stage');
  const img = el('img', 'cm-viewer__img');
  img.draggable = false;
  stage.append(img);
  const cap = el('p', 'cm-viewer__cap');
  const bar = el('div', 'cm-viewer__bar');
  const btn = (label) => { const b = el('button', 'cm-viewer__btn', label); b.type = 'button'; return b; };
  const bOut = btn('➖'), level = el('span', 'cm-viewer__btn', '100%'), bIn = btn('➕'), bReset = btn('🔄'), bFull = btn('⛶');
  level.setAttribute('aria-live', 'polite');
  bar.append(bOut, level, bIn, bReset, bFull);
  inner.append(close, stage, cap, bar);
  dlg.append(inner);
  document.body.append(dlg);

  let s = 1, x = 0, y = 0, drag = null;
  const labels = () => {
    const t = tr();
    dlg.setAttribute('aria-label', t.viewer);
    close.setAttribute('aria-label', t.close); close.title = t.close + ' (Esc)';
    bOut.setAttribute('aria-label', t.out);   bOut.title = t.out + ' (-)';
    bIn.setAttribute('aria-label', t.in);     bIn.title = t.in + ' (+)';
    bReset.setAttribute('aria-label', t.reset); bReset.title = t.reset + ' (0)';
    bFull.setAttribute('aria-label', t.full); bFull.title = t.full + ' (F)';
  };
  const paint = () => {
    img.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
    level.textContent = Math.round(s * 100) + '%';
  };
  const zoom = (d) => { s = Math.min(MAX, Math.max(MIN, s + d)); if (s <= 1) { x = 0; y = 0; } paint(); };
  const reset = () => { s = 1; x = 0; y = 0; paint(); };
  const fullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else stage.requestFullscreen?.().catch(() => {});
  };

  bIn.addEventListener('click', () => zoom(STEP));
  bOut.addEventListener('click', () => zoom(-STEP));
  bReset.addEventListener('click', reset);
  bFull.addEventListener('click', fullscreen);
  close.addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); });
  stage.addEventListener('wheel', (e) => { e.preventDefault(); zoom(e.deltaY < 0 ? STEP : -STEP); }, { passive: false });
  stage.addEventListener('pointerdown', (e) => {
    drag = { px: e.clientX, py: e.clientY, x, y };
    stage.setPointerCapture(e.pointerId);
    stage.classList.add('is-dragging');
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag) return;
    x = drag.x + (e.clientX - drag.px);
    y = drag.y + (e.clientY - drag.py);
    paint();
  });
  const stop = () => { drag = null; stage.classList.remove('is-dragging'); };
  stage.addEventListener('pointerup', stop);
  stage.addEventListener('pointercancel', stop);
  dlg.addEventListener('keydown', (e) => {
    if (e.key === '+' || e.key === '=') zoom(STEP);
    else if (e.key === '-' || e.key === '_') zoom(-STEP);
    else if (e.key === '0') reset();
    else if (e.key === 'f' || e.key === 'F') fullscreen();
  });

  return {
    open(src, alt, caption) {
      labels();
      img.src = src; img.alt = alt || '';
      cap.textContent = caption || alt || '';
      reset();
      dlg.showModal();
      close.focus();
    },
    labels
  };
}

/** @param {{ lesson: string, module: string, root: HTMLElement }} ctx */
export function init(ctx) {
  const root = ctx.root || document.querySelector('main');
  if (!root) return;
  let viewer = null;

  root.querySelectorAll('.cm-image-frame').forEach((frame) => {
    const img = frame.querySelector('img');
    const fallback = frame.querySelector('.cm-image-missing');
    if (!img) return;
    const missing = () => {
      img.hidden = true;
      frame.querySelector('.cm-zoom-badge')?.setAttribute('hidden', '');
      frame.disabled = true;
      frame.style.cursor = 'default';
      if (fallback) fallback.hidden = false;
    };
    img.addEventListener('error', missing);
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) missing();
  });

  root.addEventListener('click', (e) => {
    const frame = e.target instanceof Element ? e.target.closest('[data-zoom]') : null;
    if (!frame || !root.contains(frame)) return;
    const img = frame.querySelector('img');
    if (!img || img.hidden) return;
    const cap = frame.closest('figure')?.querySelector('figcaption');
    viewer = viewer || buildViewer();
    viewer.open(img.currentSrc || img.src, img.alt, cap ? cap.textContent.trim() : '');
  });

  window.addEventListener('edu:lang-changed', () => viewer && viewer.labels());
}
