/**
 * MODULE SCRIPT  -  /arabic/y3s/letters/catTransliteration/module1
 * Loaded (dynamic import) by every lesson page of this folder.
 * Purpose: behaviour shared by the lessons of THIS module only
 * (a helper, an image gallery, a common exercise type).
 *
 * DO
 *   - Export one function: init(ctx). The page calls it once after load.
 *   - Query elements only inside ctx.root (the <main> of the page).
 *   - Make every control keyboard-operable, with a visible label, and announce
 *     results in a role="status" element (not only by colour).
 *   - Read the language with document.documentElement.lang; keep texts in
 *     en / fr / ar.
 *
 * DO NOT
 *   - Create globals (window.x = ...) or touch header, footer, sign-in dialog.
 *   - Use innerHTML with user input (XSS); use textContent.
 *   - Call external servers or CDNs (offline PWA).
 *   - Duplicate code that exists in /shared/ (include, i18n, ui).
 *
 * @typedef {Object} LessonContext
 * @property {string} lesson  Lesson id, e.g. "AH_1SY_language_module6_lesson2"
 * @property {string} module  Scope of this module, e.g. "catTransliteration/module1"
 * @property {HTMLElement} root  The <main> element of the page
 */

/**
 * @param {LessonContext} ctx
 * @returns {void}
 */
export function init(ctx) {
  // nothing yet
}
