/**
 * MODULE SCRIPT  -  /arabic/y1s/catLanguage/module1
 * Exercise method for Language lessons: the pupil types in the fields, then a button shows / hides the answer under the exercise.
 * Markup:  <button class="ln-answer-btn" aria-expanded="false" aria-controls="ans-1">…</button>
 *          <div id="ans-1" class="ln-answer" hidden>…</div>
 * Works for every lesson page of this folder (and of any other catLanguage module that gets a copy).
 */
const LABELS = {
  ar: { show: 'إظهار الإجابة', hide: 'إخفاء الإجابة' },
  fr: { show: 'Afficher la réponse', hide: 'Masquer la réponse' },
  en: { show: 'Show answer', hide: 'Hide answer' }
};

const lang = () => {
  const l = document.documentElement.lang;
  return LABELS[l] ? l : 'ar';
};

function paint(btn) {
  const open = btn.getAttribute('aria-expanded') === 'true';
  btn.textContent = LABELS[lang()][open ? 'hide' : 'show'];
}

/** @param {{ lesson: string, module: string, root: HTMLElement }} ctx */
export function init(ctx) {
  const root = ctx.root || document.querySelector('main');
  if (!root) return;

  root.addEventListener('click', (e) => {
    const btn = e.target instanceof Element ? e.target.closest('.ln-answer-btn') : null;
    if (!btn || !root.contains(btn)) return;
    const box = document.getElementById(btn.getAttribute('aria-controls') || '');
    if (!box) return;
    const open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    box.hidden = !open;
    paint(btn);
  });

  const repaint = () => root.querySelectorAll('.ln-answer-btn').forEach(paint);
  window.addEventListener('edu:lang-changed', repaint);
  document.addEventListener('edu:lang', repaint);
  repaint();
}
