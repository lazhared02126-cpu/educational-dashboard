// shared/auth-signup.js — two-step "Create account" screen: 1) name, e-mail, password  2) optional questions + avatar.
// Loaded by shared/ui.js; it replaces the plain 'signUp' screen of auth-modal.js (registerAuthMode).
// The answers are saved with the account (auth.signUp(…, extra)) and the welcome bar (welcome.js) shows the avatar.
import { CONFIG } from './config.js';
import { prefs } from './store.js';
import { auth } from './auth.js';
import { html, mount, ensureUiCss } from './dom.js';
import { registerAuthMode, authError } from './auth-modal.js';
import { AVATARS, ROLES, LEVELS, SOURCES, PHOTO_ACCEPT, avatarName, avatarView, fileToAvatar, todayISO, cleanBirthday } from './avatar.js';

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
