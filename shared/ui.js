// shared/ui.js — everything the page header needs, in ONE file (since 0.0.49). It replaces account.js and the old ui.js:
//   1. SIGN-IN (was account.js): texts of the dialog (AUTH_STRINGS), sign in / sign up / sign out dialog (openAuthModal, closeAuthModal,
//      isAuthModalOpen, refreshAuthModal, registerAuthMode, authError), the two-step "Create account" screen (registered when this
//      file loads) and the "Welcome, <name>!" bar (initWelcome, started by initHeader).
//   2. HEADER CONTROLS (was ui.js): theme, language, user chip, back link, initHeader, install button.
//   3. TRANSLATION ENGINE (was i18n.js, since 0.0.51): applyI18n, SHARED_STRINGS (footer texts), re-translates on language change.
// Look: ui.css. Backend: auth.js. Text changes of the dialog: section 1.
import { CONFIG } from './config.js';
import { prefs, getUserInfo } from './store.js';
import { html, mount, ensureUiCss } from './dom.js';
import { auth, AVATARS, ROLES, LEVELS, SOURCES, PHOTO_ACCEPT, avatarName, avatarView, fileToAvatar, todayISO, cleanBirthday } from './auth.js';

// ════════════════ 1. SIGN-IN (was shared/account.js) ════════════════
// ═══ 1. Dialog texts ════════════════════════════════════════════════
// Every user-visible string of the auth dialog. Add a key here (en / fr / ar) and use it with t('key') in section 2.
export const AUTH_STRINGS = {
  signIn:     { en: 'Sign in',           fr: 'Connexion',            ar: 'تسجيل الدخول' },
  signUp:     { en: 'Create account',    fr: 'Créer un compte',      ar: 'إنشاء حساب' },
  signOut:    { en: 'Sign out',          fr: 'Déconnexion',          ar: 'تسجيل الخروج' },
  email:      { en: 'Email',             fr: 'Courriel',             ar: 'البريد الإلكتروني' },
  password:   { en: 'Password',          fr: 'Mot de passe',         ar: 'كلمة المرور' },
  name:       { en: 'Name (optional)',   fr: 'Nom (facultatif)',     ar: 'الاسم (اختياري)' },
  submitIn:   { en: 'Sign in',           fr: 'Se connecter',         ar: 'دخول' },
  submitUp:   { en: 'Create account',    fr: 'Créer le compte',      ar: 'إنشاء الحساب' },
  submitOut:  { en: 'Sign out',          fr: 'Se déconnecter',       ar: 'خروج' },
  cancel:     { en: 'Cancel',            fr: 'Annuler',              ar: 'إلغاء' },
  close:      { en: 'Close',             fr: 'Fermer',               ar: 'إغلاق' },
  switchUp:   { en: "Don't have an account?",  fr: 'Pas encore de compte ?', ar: 'ليس لديك حساب؟' },
  switchIn:   { en: 'Already have an account?', fr: 'Déjà un compte ?',      ar: 'لديك حساب بالفعل؟' },
  linkUp:     { en: 'Sign up',           fr: 'S’inscrire',           ar: 'إنشاء حساب' },
  linkIn:     { en: 'Sign in',           fr: 'Se connecter',         ar: 'دخول' },
  confirmOut: { en: 'Sign out of this app on this device?',
                fr: 'Se déconnecter de cette app sur cet appareil ?',
                ar: 'تسجيل الخروج من هذا التطبيق على هذا الجهاز؟' },
  required:   { en: 'Please fill in all fields.',
                fr: 'Veuillez remplir tous les champs.',
                ar: 'يرجى ملء جميع الحقول.' },
  next: { en: 'Next',
    fr: 'Suivant',
    ar: 'التالي' },
  back: { en: 'Back',
    fr: 'Retour',
    ar: 'رجوع' },
  showPw: { en: 'Show password',
    fr: 'Afficher le mot de passe',
    ar: 'إظهار كلمة المرور' },
  pwMin: { en: 'Password must have at least 8 characters.',
    fr: 'Le mot de passe doit contenir au moins 8 caractères.',
    ar: 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.' },
  emailBad: { en: 'Please enter a valid e-mail address.',
    fr: 'Veuillez saisir une adresse e-mail valide.',
    ar: 'يرجى إدخال بريد إلكتروني صالح.' },
  nameReq: { en: 'Name',
    fr: 'Nom',
    ar: 'الاسم' },
  step1: { en: 'Step 1 of 2: your account',
    fr: 'Étape 1 sur 2 : votre compte',
    ar: 'الخطوة 1 من 2: حسابك' },
  step2: { en: 'Step 2 of 2: about you',
    fr: 'Étape 2 sur 2 : à propos de vous',
    ar: 'الخطوة 2 من 2: نبذة عنك' },
  aboutNote: { en: 'All these questions are optional.',
    fr: 'Toutes ces questions sont facultatives.',
    ar: 'جميع هذه الأسئلة اختيارية.' },
  avatarLegend: { en: 'Choose an avatar',
    fr: 'Choisissez un avatar',
    ar: 'اختر صورة رمزية' },
  uploadPhoto: { en: 'Upload a photo',
    fr: 'Téléverser une photo',
    ar: 'رفع صورة' },
  removeAvatar: { en: 'Remove my choice',
    fr: 'Retirer mon choix',
    ar: 'إزالة اختياري' },
  photoHint: { en: 'Your photo stays on this device. Any image format is fine; it is cropped to a small square.',
    fr: 'Votre photo reste sur cet appareil. Tous les formats d’image conviennent ; elle est recadrée en petit carré.',
    ar: 'تبقى صورتك على هذا الجهاز. أي صيغة صورة مقبولة؛ ويتم اقتصاصها إلى مربع صغير.' },
  photoChosen: { en: 'Photo selected.',
    fr: 'Photo sélectionnée.',
    ar: 'تم اختيار الصورة.' },
  photoType: { en: 'Please choose an image file (JPG, PNG, WebP, GIF, BMP, AVIF…).',
    fr: 'Veuillez choisir un fichier image (JPG, PNG, WebP, GIF, BMP, AVIF…).',
    ar: 'يرجى اختيار ملف صورة (JPG أو PNG أو WebP أو GIF أو BMP أو AVIF…).' },
  photoSize: { en: 'This image is too large (20 MB maximum).',
    fr: 'Cette image est trop volumineuse (20 Mo maximum).',
    ar: 'هذه الصورة كبيرة جدًا (الحد الأقصى 20 ميغابايت).' },
  photoRead: { en: 'This image could not be read. Your browser may not support this format (for example HEIC): try a JPG or PNG.',
    fr: 'Cette image n’a pas pu être lue. Votre navigateur ne prend peut-être pas ce format en charge (par exemple HEIC) : essayez un JPG ou un PNG.',
    ar: 'تعذّرت قراءة هذه الصورة. قد لا يدعم متصفحك هذه الصيغة (مثل HEIC): جرّب JPG أو PNG.' },
  role: { en: 'I am…',
    fr: 'Je suis…',
    ar: 'أنا…' },
  noAnswer: { en: 'Prefer not to say',
    fr: 'Je préfère ne pas répondre',
    ar: 'أفضّل عدم الإجابة' },
  'role.student': { en: 'A student',
    fr: 'Élève ou étudiant',
    ar: 'تلميذ أو طالب' },
  'role.teacher': { en: 'A teacher',
    fr: 'Enseignant',
    ar: 'معلّم' },
  'role.parent': { en: 'A parent',
    fr: 'Parent',
    ar: 'وليّ أمر' },
  'role.other': { en: 'Other',
    fr: 'Autre',
    ar: 'آخر' },
  level: { en: 'School level',
    fr: 'Niveau scolaire',
    ar: 'المستوى الدراسي' },
  'level.primary': { en: 'Primary',
    fr: 'Primaire',
    ar: 'ابتدائي' },
  'level.middle': { en: 'Middle school',
    fr: 'Collège',
    ar: 'إعدادي' },
  'level.secondary': { en: 'Secondary',
    fr: 'Lycée',
    ar: 'ثانوي' },
  'level.university': { en: 'University',
    fr: 'Université',
    ar: 'جامعي' },
  'level.other': { en: 'Other',
    fr: 'Autre',
    ar: 'آخر' },
  prefLang: { en: 'Preferred language',
    fr: 'Langue préférée',
    ar: 'اللغة المفضلة' },
  prefMode: { en: 'Display mode',
    fr: 'Mode d’affichage',
    ar: 'وضع العرض' },
  modeLight: { en: 'Light',
    fr: 'Clair',
    ar: 'فاتح' },
  modeDark: { en: 'Dark',
    fr: 'Sombre',
    ar: 'داكن' },
  source: { en: 'How did you hear about Edu Dash?',
    fr: 'Comment avez-vous connu Edu Dash ?',
    ar: 'كيف عرفت إديو داش؟' },
  'source.friend': { en: 'A friend or family member',
    fr: 'Un ami ou un proche',
    ar: 'صديق أو قريب' },
  'source.school': { en: 'My teacher or school',
    fr: 'Mon enseignant ou mon école',
    ar: 'معلّمي أو مدرستي' },
  'source.social': { en: 'Social media',
    fr: 'Réseaux sociaux',
    ar: 'وسائل التواصل الاجتماعي' },
  'source.search': { en: 'A search engine',
    fr: 'Un moteur de recherche',
    ar: 'محرك بحث' },
  'source.other': { en: 'Other',
    fr: 'Autre',
    ar: 'آخر' },
  localNote: { en: 'Test mode: your account and answers are saved only in this browser.',
    fr: 'Mode test : votre compte et vos réponses sont enregistrés uniquement dans ce navigateur.',
    ar: 'وضع تجريبي: يُحفظ حسابك وإجاباتك في هذا المتصفح فقط.' },
  birthday: { en: 'Birthday (optional)',
    fr: 'Date de naissance (facultatif)',
    ar: 'تاريخ الميلاد (اختياري)' },
  birthdayBad: { en: 'Please pick a real date in the past.',
    fr: 'Veuillez choisir une vraie date passée.',
    ar: 'يرجى اختيار تاريخ حقيقي في الماضي.' },
  'err.ACCOUNT_EXISTS': { en: 'An account with this e-mail already exists. Use “Sign in” below.',
    fr: 'Un compte avec cette adresse e-mail existe déjà. Utilisez « Se connecter » ci-dessous.',
    ar: 'يوجد حساب بهذا البريد الإلكتروني بالفعل. استخدم «دخول» أدناه.' },
  'err.NO_ACCOUNT': { en: 'No account with this e-mail on this device. Use “Sign up” to create one.',
    fr: 'Aucun compte avec cette adresse e-mail sur cet appareil. Utilisez « S’inscrire » pour en créer un.',
    ar: 'لا يوجد حساب بهذا البريد الإلكتروني على هذا الجهاز. استخدم «إنشاء حساب».' },
  'err.BAD_PASSWORD': { en: 'Wrong password.',
    fr: 'Mot de passe incorrect.',
    ar: 'كلمة المرور غير صحيحة.' },
  'err.PW_SHORT': { en: 'Password must have at least 8 characters.',
    fr: 'Le mot de passe doit contenir au moins 8 caractères.',
    ar: 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.' },
  'err.REQUIRED': { en: 'Please fill in all fields.',
    fr: 'Veuillez remplir tous les champs.',
    ar: 'يرجى ملء جميع الحقول.' },
  'err.NOT_SIGNED_IN': { en: 'Please sign in first.',
    fr: 'Veuillez d’abord vous connecter.',
    ar: 'يرجى تسجيل الدخول أولًا.' },
  'err.SAVE_FAILED': { en: 'Could not save on this device (storage full or blocked).',
    fr: 'Enregistrement impossible sur cet appareil (stockage plein ou bloqué).',
    ar: 'تعذّر الحفظ على هذا الجهاز (التخزين ممتلئ أو محظور).' },
  'err.generic': { en: 'Something went wrong. Please try again.',
    fr: 'Une erreur est survenue. Veuillez réessayer.',
    ar: 'حدث خطأ ما. يرجى المحاولة مرة أخرى.' }
};

// ═══ 2. Sign in / sign up / sign out dialog ═════════════════════════
// Sign in / sign up / sign out dialog (was shared/auth-modal.js).
//
// Public API
//   openAuthModal(mode = 'signIn')   open the dialog ('signIn' | 'signUp' | 'signOut' | custom)
//   closeAuthModal()                 close it and restore focus
//   isAuthModalOpen()                boolean
//   refreshAuthModal()               re-render in place (e.g. after a language change)
//   registerAuthMode(name, render)   add a new screen (e.g. 'resetPassword')
//
// A mode renderer receives a context object:
//   { bodyEl, titleEl, t, auth, close, setMode, showError, focusFirst }
//   and fills bodyEl / titleEl. See renderSignOut / renderForm below.
//
// Related: ui.css (look), AUTH_STRINGS above (texts), auth.js (backend).

// ── helpers ───────────────────────────────────────────────────
// currentLang() is the function defined in section 2 (ui.js part).
const t = (key) => AUTH_STRINGS[key]?.[currentLang()] ?? AUTH_STRINGS[key]?.en ?? key;

// ── state ─────────────────────────────────────────────────────
let rootEl = null;
let mode = 'signIn';
let lastFocused = null;
const modes = new Map();

export function registerAuthMode(name, render) { modes.set(name, render); }
/** Text for an error thrown by auth.js (its message is a code such as ACCOUNT_EXISTS), in the current language. */
export function authError(err) {
  const k = 'err.' + (err && err.message);
  return AUTH_STRINGS[k] ? t(k) : t('err.generic');
}
export function isAuthModalOpen() { return !!rootEl && !rootEl.hidden; }

// ── dialog shell (created once) ───────────────────────────────
function ensureModal() {
  ensureUiCss();
  if (rootEl) return rootEl;
  const root = document.createElement('div');
  root.className = 'edu-auth-backdrop';
  root.hidden = true;
  mount(root, html`
    <div class="edu-auth-modal" role="dialog" aria-modal="true" aria-labelledby="eduAuthTitle">
      <header class="edu-auth-header">
        <h2 class="edu-auth-title" id="eduAuthTitle" data-auth-title></h2>
        <button type="button" class="edu-auth-close" data-auth-close aria-label="Close">✕</button>
      </header>
      <div class="edu-auth-body" data-auth-body></div>
    </div>
  `);
  document.body.appendChild(root);

  // Every way of closing goes through closeAuthModal().
  root.querySelector('[data-auth-close]').addEventListener('click', closeAuthModal);
  root.addEventListener('click', (e) => { if (e.target === root) closeAuthModal(); });  // backdrop
  document.addEventListener('keydown', (e) => {
    if (!isAuthModalOpen()) return;
    if (e.key === 'Escape') { e.preventDefault(); closeAuthModal(); return; }
    if (e.key === 'Tab') trapTab(e);
  });
  rootEl = root;
  return root;
}

function trapTab(e) {
  const f = [...rootEl.querySelectorAll('button, input, select, a[href]')]
    .filter((el) => !el.disabled && !el.closest('[hidden]'));
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

function focusFirst() {
  setTimeout(() => {
    const el = rootEl?.querySelector('input, button[data-auth-confirm]');
    if (el) el.focus();
  }, 30);
}

// ── open / close / render ─────────────────────────────────────
export function openAuthModal(nextMode = 'signIn') {
  mode = nextMode;
  lastFocused = document.activeElement;
  const root = ensureModal();
  render();
  root.hidden = false;
  focusFirst();
}

export function closeAuthModal() {
  if (rootEl) rootEl.hidden = true;
  if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  lastFocused = null;
}

export function refreshAuthModal() { if (isAuthModalOpen()) render(); }

function setMode(next) { mode = next; render(); focusFirst(); }

function showError(bodyEl, msg) {
  const el = bodyEl.querySelector('[data-auth-error]');
  if (el) { el.textContent = msg; el.hidden = false; }
}

function render() {
  const root = ensureModal();
  const ctx = {
    bodyEl:  root.querySelector('[data-auth-body]'),
    titleEl: root.querySelector('[data-auth-title]'),
    t, auth, close: closeAuthModal, setMode, showError, focusFirst
  };
  root.querySelector('[data-auth-close]').setAttribute('aria-label', t('close'));
  (modes.get(mode) || modes.get('signIn'))(ctx);
}

// ── built-in screens ──────────────────────────────────────────
function renderSignOut({ bodyEl, titleEl, t, auth, close, showError }) {
  titleEl.textContent = t('signOut');
  mount(bodyEl, html`
    <div class="edu-auth-signout">
      <p>${t('confirmOut')}</p>
      <p class="edu-auth-error" id="eduAuthError" role="alert" data-auth-error hidden></p>
      <div class="edu-auth-actions">
        <button type="button" class="edu-auth-btn edu-auth-btn--ghost" data-auth-cancel>${t('cancel')}</button>
        <button type="button" class="edu-auth-btn edu-auth-btn--primary" data-auth-confirm>${t('submitOut')}</button>
      </div>
    </div>
  `);
  bodyEl.querySelector('[data-auth-cancel]').onclick = close;
  bodyEl.querySelector('[data-auth-confirm]').onclick = async () => {
    const btn = bodyEl.querySelector('[data-auth-confirm]');
    btn.disabled = true;
    try {
      await auth.signOut();
      close();
    } catch (err) {
      showError(bodyEl, authError(err));
      btn.disabled = false;
    }
  };
}

function renderForm(ctx, isUp) {
  const { bodyEl, titleEl, t, auth, close, setMode } = ctx;
  titleEl.textContent = isUp ? t('signUp') : t('signIn');
  mount(bodyEl, html`
    <form data-auth-form novalidate>
      <label class="edu-auth-field" data-field="name" ${isUp ? '' : 'hidden'}>
        <span>${t('name')}</span>
        <input type="text" name="name" autocomplete="name">
      </label>
      <label class="edu-auth-field">
        <span>${t('email')}</span>
        <input type="email" name="email" autocomplete="email" required>
      </label>
      <label class="edu-auth-field">
        <span>${t('password')}</span>
        <input type="password" name="password" autocomplete="${isUp ? 'new-password' : 'current-password'}" required>
      </label>
      <p class="edu-auth-error" id="eduAuthError" role="alert" data-auth-error hidden></p>
      <div class="edu-auth-actions">
        <button type="button" class="edu-auth-btn edu-auth-btn--ghost" data-auth-cancel>${t('cancel')}</button>
        <button type="submit" class="edu-auth-btn edu-auth-btn--primary" data-auth-submit>
          ${isUp ? t('submitUp') : t('submitIn')}
        </button>
      </div>
    </form>
    <p class="edu-auth-switch">
      ${isUp ? t('switchIn') : t('switchUp')}
      <button type="button" data-auth-switch>${isUp ? t('linkIn') : t('linkUp')}</button>
    </p>
  `);

  const form = bodyEl.querySelector('[data-auth-form]');
  const errorEl = bodyEl.querySelector('[data-auth-error]');
  form.querySelectorAll('input').forEach((i) => i.setAttribute('aria-describedby', 'eduAuthError'));
  bodyEl.querySelector('[data-auth-cancel]').onclick = close;
  bodyEl.querySelector('[data-auth-switch]').onclick = () => setMode(isUp ? 'signIn' : 'signUp');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.hidden = true;
    form.querySelectorAll('input').forEach((i) => i.removeAttribute('aria-invalid'));
    const email = form.email.value.trim();
    const password = form.password.value;
    const name = form.name ? form.name.value.trim() : '';
    if (!email || !password) {
      errorEl.textContent = t('required');
      errorEl.hidden = false;
      if (!email) form.email.setAttribute('aria-invalid', 'true');
      if (!password) form.password.setAttribute('aria-invalid', 'true');
      (!email ? form.email : form.password).focus();
      return;
    }
    const submitBtn = form.querySelector('[data-auth-submit]');
    submitBtn.disabled = true;
    try {
      if (isUp) await auth.signUp(email, password, name || undefined);
      else      await auth.signIn(email, password);
      close();
    } catch (err) {
      errorEl.textContent = authError(err);
      errorEl.hidden = false;
      form.email.setAttribute('aria-invalid', 'true');
      form.password.setAttribute('aria-invalid', 'true');
      submitBtn.disabled = false;
    }
  });
}

registerAuthMode('signIn',  (ctx) => renderForm(ctx, false));
registerAuthMode('signUp',  (ctx) => renderForm(ctx, true));
registerAuthMode('signOut', renderSignOut);

// ═══ 3. Two-step "Create account" screen ════════════════════════════
// Its own block: it has private names (render, lang, step, draft…) that must not clash with the sections above and below.
// The answers are saved with the account (auth.signUp(…, extra)) and the welcome bar (section 4) shows the avatar.
{
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const lang = () => prefs.get().lang || document.documentElement.lang || 'en';

  // What the person typed so far. Kept in memory so a language switch (which redraws the dialog) loses nothing.
  // Cleared when the dialog closes, on Cancel and after success.
  const blank = () => ({ name: '', email: '', avatar: null, role: '', level: '', source: '', birthday: '', lang: '', mode: '' });
  let draft = blank();
  let secret = '';        // the password, only between step 1 and the final button
  let step = 1;
  let watching = false;

  function reset() { draft = blank(); secret = ''; step = 1; }

  function watchClose(bodyEl) {
    if (watching) return;
    const root = bodyEl.closest('.edu-auth-backdrop');
    if (!root) return;
    watching = true;
    new MutationObserver(() => { if (root.hidden) reset(); }).observe(root, { attributes: true, attributeFilter: ['hidden'] });
  }

  const opts = (list, prefix, t, chosen) => html`${list.map((v) => html`<option value="${v}" ${chosen === v ? 'selected' : ''}>${t(prefix + '.' + v)}</option>`)}`;

  // ── step 1 ─────────────────────────────────────────────────────
  function stepOne(ctx) {
    const { bodyEl, titleEl, t, close, setMode, showError } = ctx;
    titleEl.textContent = t('signUp');
    mount(bodyEl, html`
      <p class="edu-auth-step">${t('step1')}</p>
      <form data-auth-form novalidate>
        <label class="edu-auth-field"><span>${t('name')}</span>
          <input type="text" name="name" autocomplete="name" value="${draft.name}"></label>
        <label class="edu-auth-field"><span>${t('email')}</span>
          <input type="email" name="email" autocomplete="email" required value="${draft.email}"></label>
        <label class="edu-auth-field"><span>${t('password')}</span>
          <input type="password" name="password" autocomplete="new-password" required value="${secret}"></label>
        <label class="edu-auth-check"><input type="checkbox" data-pw-toggle> <span>${t('showPw')}</span></label>
        <p class="edu-auth-error" id="eduAuthError" role="alert" data-auth-error hidden></p>
        <div class="edu-auth-actions">
          <button type="button" class="edu-auth-btn edu-auth-btn--ghost" data-auth-cancel>${t('cancel')}</button>
          <button type="submit" class="edu-auth-btn edu-auth-btn--primary">${t('next')}</button>
        </div>
      </form>
      <p class="edu-auth-switch">${t('switchIn')} <button type="button" data-auth-switch>${t('linkIn')}</button></p>
    `);
    const form = bodyEl.querySelector('[data-auth-form]');
    form.querySelectorAll('input[type=text],input[type=email],input[type=password]').forEach((i) => i.setAttribute('aria-describedby', 'eduAuthError'));
    form.addEventListener('input', () => { draft.name = form.name.value.trim(); draft.email = form.email.value.trim(); secret = form.password.value; });
    bodyEl.querySelector('[data-pw-toggle]').addEventListener('change', (e) => { form.password.type = e.target.checked ? 'text' : 'password'; });
    bodyEl.querySelector('[data-auth-cancel]').onclick = () => { reset(); close(); };
    bodyEl.querySelector('[data-auth-switch]').onclick = () => { reset(); setMode('signIn'); };
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = form.email.value.trim(), pw = form.password.value;
      form.querySelectorAll('input').forEach((i) => i.removeAttribute('aria-invalid'));
      let bad = null, msg = '';
      if (!email) { bad = form.email; msg = t('required'); }
      else if (!EMAIL_RE.test(email)) { bad = form.email; msg = t('emailBad'); }
      else if (pw.length < 8) { bad = form.password; msg = t('pwMin'); }
      if (!bad) {
        try { if (await auth.exists(email)) { bad = form.email; msg = t('err.ACCOUNT_EXISTS'); } }
        catch { /* backend not reachable: the final button checks again */ }
      }
      if (bad) { bad.setAttribute('aria-invalid', 'true'); showError(bodyEl, msg); bad.focus(); return; }
      draft.name = form.name.value.trim(); draft.email = email; secret = pw;
      step = 2; render(ctx); ctx.focusFirst();
    });
  }

  // ── step 2 ─────────────────────────────────────────────────────
  function stepTwo(ctx) {
    const { bodyEl, titleEl, t, close } = ctx;
    const L = lang();
    titleEl.textContent = t('signUp');
    const curLang = draft.lang || (['en', 'fr', 'ar'].includes(L) ? L : 'en');
    const curMode = draft.mode || prefs.get().mode || 'light';
    mount(bodyEl, html`
      <p class="edu-auth-step">${t('step2')}</p>
      <p class="edu-auth-note">${t('aboutNote')}</p>
      <form data-auth-form novalidate>
        <fieldset class="edu-auth-group">
          <legend>${t('avatarLegend')}</legend>
          <div class="edu-avatar-grid">
            ${AVATARS.map((a) => html`
              <label class="edu-avatar-opt">
                <input type="radio" name="avatar" value="${a.id}" class="sr-only" ${draft.avatar && draft.avatar.type === 'emoji' && draft.avatar.value === a.id ? 'checked' : ''}>
                <span class="edu-avatar-opt__face" aria-hidden="true">${a.id}</span>
                <span class="sr-only">${avatarName(a.id, L)}</span>
              </label>`)}
          </div>
          <div class="edu-avatar-tools">
            <span data-avatar-preview></span>
            <label class="edu-auth-btn edu-auth-btn--ghost edu-avatar-upload">
              <input type="file" accept="${PHOTO_ACCEPT}" class="sr-only" data-avatar-file>
              <span>📷 ${t('uploadPhoto')}</span>
            </label>
            <button type="button" class="edu-auth-btn edu-auth-btn--ghost" data-avatar-clear>${t('removeAvatar')}</button>
          </div>
          <p class="edu-avatar-hint">${t('photoHint')}</p>
          <p class="edu-auth-note" role="status" data-avatar-status></p>
        </fieldset>

        <label class="edu-auth-field"><span>${t('birthday')}</span>
          <input type="date" name="birthday" min="1900-01-01" max="${todayISO()}" value="${draft.birthday}"></label>
        <label class="edu-auth-field"><span>${t('role')}</span>
          <select name="role"><option value="">${t('noAnswer')}</option>${opts(ROLES, 'role', t, draft.role)}</select></label>
        <label class="edu-auth-field" data-level-field ${draft.role === 'student' ? '' : 'hidden'}><span>${t('level')}</span>
          <select name="level"><option value="">${t('noAnswer')}</option>${opts(LEVELS, 'level', t, draft.level)}</select></label>
        <label class="edu-auth-field"><span>${t('prefLang')}</span>
          <select name="lang">
            <option value="en" lang="en" ${curLang === 'en' ? 'selected' : ''}>English</option>
            <option value="fr" lang="fr" ${curLang === 'fr' ? 'selected' : ''}>Français</option>
            <option value="ar" lang="ar" ${curLang === 'ar' ? 'selected' : ''}>العربية</option>
          </select></label>
        <label class="edu-auth-field"><span>${t('prefMode')}</span>
          <select name="mode">
            <option value="light" ${curMode === 'light' ? 'selected' : ''}>${t('modeLight')}</option>
            <option value="dark" ${curMode === 'dark' ? 'selected' : ''}>${t('modeDark')}</option>
          </select></label>
        <label class="edu-auth-field"><span>${t('source')}</span>
          <select name="source"><option value="">${t('noAnswer')}</option>${opts(SOURCES, 'source', t, draft.source)}</select></label>

        ${CONFIG.backend === 'local' ? html`<p class="edu-auth-note">${t('localNote')}</p>` : ''}
        <p class="edu-auth-error" id="eduAuthError" role="alert" data-auth-error hidden></p>
        <div class="edu-auth-actions">
          <button type="button" class="edu-auth-btn edu-auth-btn--ghost" data-step-back>${t('back')}</button>
          <button type="submit" class="edu-auth-btn edu-auth-btn--primary" data-auth-submit>${t('submitUp')}</button>
        </div>
      </form>
    `);

    const form = bodyEl.querySelector('[data-auth-form]');
    const preview = bodyEl.querySelector('[data-avatar-preview]');
    const status = bodyEl.querySelector('[data-avatar-status]');
    const errorEl = bodyEl.querySelector('[data-auth-error]');
    const fileEl = bodyEl.querySelector('[data-avatar-file]');
    const radios = [...form.querySelectorAll('input[name=avatar]')];
    const keep = () => {                       // copy the answers into the draft
      draft.role = form.role.value; draft.level = form.level.value; draft.source = form.source.value;
      draft.birthday = form.birthday.value;
      draft.lang = form.lang.value; draft.mode = form.mode.value;
    };
    const showPreview = () => {
      mount(preview, avatarView(draft.avatar, draft.name || draft.email, true));
      radios.forEach((r) => { r.checked = !!draft.avatar && draft.avatar.type === 'emoji' && draft.avatar.value === r.value; });
      bodyEl.querySelector('[data-avatar-clear]').disabled = !draft.avatar;
    };
    ensureUiCss();
    showPreview();
    form.addEventListener('change', keep);        // a language switch redraws this screen: nothing typed is lost

    radios.forEach((r) => r.addEventListener('change', () => { draft.avatar = { type: 'emoji', value: r.value }; status.textContent = ''; showPreview(); }));
    bodyEl.querySelector('[data-avatar-clear]').addEventListener('click', () => { draft.avatar = null; fileEl.value = ''; status.textContent = ''; showPreview(); });
    fileEl.addEventListener('change', async () => {
      const f = fileEl.files && fileEl.files[0];
      if (!f) return;
      errorEl.hidden = true;
      try {
        draft.avatar = { type: 'photo', value: await fileToAvatar(f) };
        status.textContent = t('photoChosen');
        showPreview();
      } catch (err) {
        const key = { type: 'photoType', size: 'photoSize' }[err && err.message] || 'photoRead';
        errorEl.textContent = t(key); errorEl.hidden = false;
      }
      fileEl.value = '';
    });
    form.role.addEventListener('change', () => {
      bodyEl.querySelector('[data-level-field]').hidden = form.role.value !== 'student';
      if (form.role.value !== 'student') form.level.value = '';
    });
    bodyEl.querySelector('[data-step-back]').onclick = () => { keep(); step = 1; render(ctx); ctx.focusFirst(); };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      keep();
      errorEl.hidden = true;
      if (draft.birthday && !cleanBirthday(draft.birthday)) {
        errorEl.textContent = t('birthdayBad'); errorEl.hidden = false; form.birthday.focus(); return;
      }
      const btn = form.querySelector('[data-auth-submit]');
      btn.disabled = true;
      try {
        await auth.signUp(draft.email, secret, draft.name || undefined,
          { avatar: draft.avatar, role: draft.role, level: draft.level, source: draft.source, birthday: draft.birthday });
        const wantLang = draft.lang, wantMode = draft.mode;
        reset(); close();
        if (wantLang && wantLang !== lang()) await prefs.setLang(wantLang);
        if (wantMode && wantMode !== prefs.get().mode) await prefs.setMode(wantMode);
      } catch (err) {
        if (err && err.message === 'ACCOUNT_EXISTS') {          // someone signed up with this e-mail meanwhile: back to step 1
          step = 1; render(ctx); ctx.showError(ctx.bodyEl, authError(err)); return;
        }
        errorEl.textContent = authError(err);
        errorEl.hidden = false;
        btn.disabled = false;
      }
    });
  }

  function render(ctx) {
    watchClose(ctx.bodyEl);
    if (step === 2 && draft.email && secret) stepTwo(ctx); else { step = 1; stepOne(ctx); }
  }

  registerAuthMode('signUp', (ctx) => render(ctx));
}

// ═══ 4. Welcome bar ═════════════════════════════════════════════════
// "Welcome, <name>!" under the header while signed in. The person can hide it; it comes back in a new tab/visit.
// Wrapped in a function so its private names (render, lang…) stay private.
export const initWelcome = (() => {
  const T = {
    welcome: { en: 'Welcome, {name}!', fr: 'Bienvenue, {name} !', ar: 'مرحبًا {name}!' },
    hide:    { en: 'Hide the welcome message', fr: 'Masquer le message de bienvenue', ar: 'إخفاء رسالة الترحيب' }
  };
  const HIDE_KEY = 'edu:welcome-hidden';   // sessionStorage: id of the user who closed the bar in this tab
  const lang = () => prefs.get().lang || document.documentElement.lang || 'en';
  const tr = (k) => (T[k] && (T[k][lang()] || T[k].en)) || k;

  let bar = null;
  let started = false;

  function hiddenForUser(id) {
    try { return sessionStorage.getItem(HIDE_KEY) === id; } catch { return false; }
  }
  function remove() { if (bar) { bar.remove(); bar = null; } }

  function place(el) {
    const header = document.querySelector('.app-header');
    if (header) { header.insertAdjacentElement('afterend', el); return; }
    const main = document.querySelector('main');
    if (main && main.parentNode) main.parentNode.insertBefore(el, main);
  }

  function render(user) {
    if (!user || hiddenForUser(user.id)) { remove(); return; }
    ensureUiCss();
    const info = getUserInfo(user.id);
    const name = info.name || user.name || String(user.email || '').split('@')[0] || '';
    if (!bar) {
      bar = document.createElement('section');
      bar.className = 'edu-welcome';
      bar.setAttribute('role', 'status');
      place(bar);
    }
    mount(bar, html`
      ${avatarView(info.avatar, name)}
      <p class="edu-welcome__text">${tr('welcome').replace('{name}', name)}</p>
      <button type="button" class="edu-welcome__close" aria-label="${tr('hide')}" title="${tr('hide')}">✕</button>
    `);
    bar.querySelector('.edu-welcome__close').addEventListener('click', () => {
      try { sessionStorage.setItem(HIDE_KEY, user.id); } catch { /* ignore */ }
      remove();
    });
  }

  function initWelcome() {
    if (started) return;
    started = true;
    auth.onChange(render);                                           // runs now and after every sign-in / sign-out
    window.addEventListener('edu:lang-changed', () => render(auth.getUser()));
  }
  return initWelcome;
})();

// ════════════════ 2. HEADER CONTROLS (was shared/ui.js) ════════════════
function currentLang() { return prefs.get().lang || document.documentElement.lang || 'en'; }

const inited = new WeakSet();

// ─── Accessibility helpers ────────────────────────────────────
const A = {
  skip:    { en: 'Skip to main content', fr: 'Aller au contenu principal', ar: 'تخطي إلى المحتوى الرئيسي' },
  newTab:  { en: '(opens in a new tab)', fr: '(s’ouvre dans un nouvel onglet)', ar: '(يفتح في تبويب جديد)' },
  online:  { en: 'Online',  fr: 'En ligne',     ar: 'متصل' },
  offline: { en: 'Offline', fr: 'Hors ligne',   ar: 'غير متصل' },
  langSet: { en: 'Language changed to', fr: 'Langue changée en', ar: 'تم تغيير اللغة إلى' }
};
const at = (key) => A[key]?.[currentLang()] ?? A[key]?.en ?? key;

// One shared polite live region for status messages (WCAG 4.1.3).
let _live = null;
export function announce(msg) {
  if (!_live) {
    _live = document.createElement('div');
    _live.className = 'sr-only';
    _live.setAttribute('role', 'status');
    _live.setAttribute('aria-live', 'polite');
    document.body.appendChild(_live);
  }
  _live.textContent = '';
  setTimeout(() => { _live.textContent = msg; }, 50);
}

// Skip link (2.4.1) and a single <h1> per page (1.3.1).
export function initPageA11y() {
  const main = document.querySelector('main');
  if (main && !main.id) main.id = 'main-content';
  let skip = document.querySelector('.skip-link');
  if (main && !skip) {
    skip = document.createElement('a');
    skip.className = 'skip-link';
    skip.href = '#' + main.id;
    skip.addEventListener('click', () => { main.setAttribute('tabindex', '-1'); main.focus(); });
    document.body.insertBefore(skip, document.body.firstChild);
    window.addEventListener('edu:lang-changed', () => { skip.textContent = at('skip'); });
  }
  if (skip) skip.textContent = at('skip');
  // The header partial carries an <h1> app title; if the page has its own
  // <h1> in <main>, the header title becomes plain text.
  const hdrTitle = document.querySelector('.app-header__title');
  if (hdrTitle && document.querySelector('main h1')) hdrTitle.setAttribute('role', 'presentation');
}

// ─── Theme ────────────────────────────────────────────────────
export function initTheme() {
  const btn = document.getElementById('theme-btn');
  if (!btn || inited.has(btn)) return;
  inited.add(btn);
  const sync = (mode) => {
    document.documentElement.dataset.mode = mode;
    btn.setAttribute('aria-pressed', mode === 'dark' ? 'true' : 'false');
  };
  sync(prefs.get().mode);
  btn.addEventListener('click', async () => {
    const next = prefs.get().mode === 'dark' ? 'light' : 'dark';
    sync(next);
    await prefs.setMode(next);
  });
  window.addEventListener('edu:mode-changed', (e) => sync(e.detail.mode));
  prefs.onChange((c) => { if (c.mode) sync(prefs.get().mode); });
}

// ─── Language ─────────────────────────────────────────────────
export function initLang(selectEl) {
  const sel = selectEl || document.getElementById('lang-sel');
  if (!sel || inited.has(sel)) return;
  inited.add(sel);
  const apply = (lang) => {
    const l = lang || document.documentElement.lang || 'en';
    sel.value = l;
    document.documentElement.lang = l;
    document.documentElement.dir  = l === 'ar' ? 'rtl' : 'ltr';
  };
  apply(prefs.get().lang);
  sel.addEventListener('change', async () => {
    apply(sel.value);
    await prefs.setLang(sel.value);
    announce(`${at('langSet')} ${sel.options[sel.selectedIndex].text}`);
  });
  window.addEventListener('edu:lang-changed', (e) => apply(e.detail.lang));
  prefs.onChange((c) => { if (c.lang) apply(prefs.get().lang); });
}

// ─── Auth modal lives in section 1 of this file (look: ui.css) ───

// ─── User chip ────────────────────────────────────────────────
const PROFILE = { en: 'Profile', fr: 'Profil', ar: 'الملف الشخصي' };

export function initUserChip() {
  const chip = document.getElementById('user-chip');
  if (!chip || inited.has(chip)) return;
  inited.add(chip);

  // "Profile" link (opens /profile.html), shown only while signed in. Created here so every page and app gets it.
  let plink = null;
  const syncProfileLink = (user) => {
    if (!user) { if (plink) { plink.remove(); plink = null; } return; }
    if (!plink) {
      plink = document.createElement('a');
      plink.id = 'profile-link';
      plink.className = 'header-btn';
      plink.href = '/profile.html';
      chip.before(plink);
    }
    plink.textContent = PROFILE[currentLang()] || PROFILE.en;
    if (location.pathname === '/profile.html') plink.setAttribute('aria-current', 'page');
  };

  auth.onChange((user) => {
    syncProfileLink(user);
    if (user) {
      chip.textContent = user.name || user.email || 'You';
      chip.removeAttribute('data-i18n');
    } else {
      chip.setAttribute('data-i18n', 'nav.signin');
      applyI18n(chip);
    }
    chip.title = user?.email || '';
    chip.dataset.signedin = user ? '1' : '0';
  });

  chip.addEventListener('click', () => {
    if (auth.getUser()) openAuthModal('signOut');
    else                openAuthModal('signIn');
  });

  window.addEventListener('edu:lang-changed', () => {
    if (!auth.getUser()) applyI18n(chip);
    syncProfileLink(auth.getUser());
    if (isAuthModalOpen()) refreshAuthModal();
  });
}

// ─── Connection status dot ────────────────────────────────────
export function initConnectionStatus() {
  const dot = document.querySelector('.status-dot');
  if (!dot) return;
  // Text equivalent for the colour-only dot (1.4.1) in a status region (4.1.3).
  const parent = dot.parentElement;
  let label = parent && parent.querySelector('.status-text');
  if (parent && !label) {
    label = document.createElement('span');
    label.className = 'status-text sr-only';
    label.setAttribute('role', 'status');
    parent.appendChild(label);
  }
  dot.setAttribute('aria-hidden', 'true');
  const sync = () => {
    dot.classList.toggle('offline', !navigator.onLine);
    const txt = at(navigator.onLine ? 'online' : 'offline');
    if (parent) parent.setAttribute('title', txt);
    if (label) label.textContent = txt;
  };
  sync();
  window.addEventListener('online',  sync);
  window.addEventListener('offline', sync);
}

// ─── Cross-app links ──────────────────────────────────────────
export function externalAppLink(appId) {
  const a = document.querySelector(`[data-app-link="${appId}"]`);
  if (!a) return;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  if (!a.querySelector('.sr-only')) {          // warn about the new tab (3.2.5)
    const hint = document.createElement('span');
    hint.className = 'sr-only';
    hint.textContent = ' ' + at('newTab');
    a.appendChild(hint);
  }
}

// ─── "Back" link of contact / privacy / terms / profile ───────
// The link goes back to the page the person came from (a lesson, an app, the launcher), not always to the launcher.
// The page they came from is remembered for this tab, so hopping contact → privacy → back still returns to the origin.
// Opened with no known origin (new tab, bookmark): it keeps going to the launcher "/".
const STANDALONE = /^\/(contact|privacyPolicy|termsOfUse|profile|offline)(\.html)?\/?$/;
export function initBackLink() {
  const links = document.querySelectorAll('a[data-back]');
  if (!links.length) return;
  const KEY = 'edu:return';
  let target = '';
  try {
    if (document.referrer) {
      const u = new URL(document.referrer);
      if (u.origin === location.origin && !STANDALONE.test(u.pathname) && u.pathname !== location.pathname) target = u.pathname + u.search + u.hash;
    }
  } catch { /* odd referrer: ignore */ }
  try { if (target) sessionStorage.setItem(KEY, target); else target = sessionStorage.getItem(KEY) || ''; } catch { /* storage blocked */ }
  if (!target || !target.startsWith('/') || target.startsWith('//')) return;   // keep href="/"
  links.forEach((a) => {
    a.setAttribute('href', target);
    if (target !== '/' && target !== '/index.html') { a.setAttribute('data-i18n', 'back.prev'); applyI18n(a); }   // "← Back" instead of "← Back to Edu Dash"
  });
}

// ─── One-shot init ────────────────────────────────────────────
export function initHeader() {
  const go = () => {
    initTheme();
    initLang();
    initUserChip();
    initWelcome();
    initConnectionStatus();
    initPageA11y();
    initBackLink();
  };
  if (window.__partialsLoaded) { go(); return; }
  (window.partialsReady || Promise.resolve()).then(go);
}

// ─── Install prompt (was shared/install.js) ───────────────────
// One install prompt per app, plus manual iOS hint.
const installIsIos  = /iphone|ipad|ipod/i.test(navigator.userAgent);
const installInited = new WeakSet();
let installPrompt = null;

// Localised iOS install hint (was hard-coded English).
const IOS_HINT = {
  en: 'Tap the Share button, then "Add to Home Screen".',
  fr: 'Appuyez sur le bouton Partager, puis sur « Sur l\u2019écran d\u2019accueil ».',
  ar: 'اضغط على زر المشاركة، ثم اختر «إضافة إلى الشاشة الرئيسية».'
};

// Window-level listeners are registered immediately — beforeinstallprompt
// can fire before the header partial has been injected into the DOM.
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e;
  showIfWired('nav.install');
});
addEventListener('appinstalled', () => {
  installPrompt = null;
  const btn = document.getElementById('install-btn');
  if (btn) btn.hidden = true;
});

function showIfWired(i18nKey) {
  const btn = document.getElementById('install-btn');
  if (!btn || !installInited.has(btn)) return;     // not injected / not yet wired
  btn.hidden = false;
  btn.dataset.i18n = i18nKey;
  document.dispatchEvent(new CustomEvent('partials:ready'));
}

export function initInstallButton() {
  // Lesson pages have no <link rel="manifest"> and Chrome only offers installation to pages with one: add the app's manifest.
  if (document.body?.dataset.lesson && !document.querySelector('link[rel="manifest"]')) { const app = location.pathname.split('/')[1]; if (app) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = `/${app}/manifest.webmanifest`; document.head.appendChild(l); } }
  const run = () => {
    const btn = document.getElementById('install-btn');
    if (!btn || installInited.has(btn)) return;
    installInited.add(btn);

    const standalone =
      matchMedia('(display-mode: standalone)').matches ||
      matchMedia('(display-mode: minimal-ui)').matches  ||
      navigator.standalone === true;
    if (standalone) { btn.hidden = true; return; }

    if (installPrompt)  showIfWired('nav.install');
    else if (installIsIos)      showIfWired('nav.addHome');

    btn.addEventListener('click', async () => {
      if (installIsIos) {
        alert(IOS_HINT[document.documentElement.lang] || IOS_HINT.en);
        return;
      }
      if (!installPrompt) return;
      installPrompt.prompt();
      try { await installPrompt.userChoice; } catch {}
      installPrompt = null;
      btn.hidden = true;
    });
  };

  if (window.__partialsLoaded) { run(); return; }
  (window.partialsReady || Promise.resolve()).then(run);
}

// ════════════════ 3. TRANSLATION ENGINE (was shared/i18n.js, merged in 0.0.51) ════════════════
// applies window.I18N[key][lang] to [data-i18n] and [data-i18n-attr]. Runs once when this file loads and again on language changes.
// Strings used by shared partials (footers) so every page gets them without
// having to declare them in its own window.I18N. A page's own entry wins.
const SHARED_STRINGS = {
  'back.prev':        { en: '← Back', fr: '← Retour', ar: 'رجوع →' },   // contact / legal / profile "back" link when it returns to the page you came from
  'footer.visitAlso': { en: 'Visit also:', fr: 'Visitez aussi :', ar: 'زوروا أيضًا:' },
  'footer.philo':     { en: 'Philo Edu ↗',  fr: 'Philo Édu ↗',    ar: 'تعليم الفلسفة ↗' },
  'footer.arabic':    { en: 'Arabic Edu ↗', fr: 'Éduc. Arabe ↗',  ar: 'تعليم العربية ↗' }
};
function i18nLang() {   // differs from the header's language helper: this one falls back to CONFIG.defaultLang
  return prefs.get().lang || document.documentElement.lang || CONFIG.defaultLang;
}
function translateNode(el, lang) {
  const key = el.dataset.i18n;
  if (!key) return;
  const entry = (window.I18N || {})[key] || SHARED_STRINGS[key];
  if (!entry) return;
  const val = entry[lang] ?? entry.en;
  if (val != null) el.textContent = val;
}
function translateAttr(el, lang) {
  const spec = el.dataset.i18nAttr;
  if (!spec) return;
  const dict = window.I18N || {};
  // format: "attr:key;attr2:key2"
  for (const pair of spec.split(';')) {
    const [attr, key] = pair.split(':').map((s) => s.trim());
    if (!attr || !key) continue;
    const entry = dict[key];
    if (!entry) continue;
    const val = entry[lang] ?? entry.en;
    if (val != null) el.setAttribute(attr, val);
  }
}
export function applyI18n(root = document) {
  const lang = i18nLang();
  if (root === document || root === document.documentElement) {
    document.documentElement.lang = lang;
    document.documentElement.dir  = lang === 'ar' ? 'rtl' : 'ltr';
  }
  if (root.matches?.('[data-i18n]'))      translateNode(root, lang);
  if (root.matches?.('[data-i18n-attr]')) translateAttr(root, lang);
  root.querySelectorAll?.('[data-i18n]').forEach((el) => translateNode(el, lang));
  root.querySelectorAll?.('[data-i18n-attr]').forEach((el) => translateAttr(el, lang));
}
// Re-apply on events that can change what's on screen.
document.addEventListener('partials:ready',  () => applyI18n());
window.addEventListener('edu:lang-changed',   () => applyI18n());
prefs.onChange((c) => { if (c.lang) applyI18n(); });
// Always translate once after the DOM settles.
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => applyI18n());
} else {
  applyI18n();
}
