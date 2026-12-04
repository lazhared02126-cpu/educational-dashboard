// shared/profile.js — the /profile.html page: see and edit my data, change my password, see my activity.
// Started by profile.html (after initHeader). Text reaches the page only through shared/dom.js (escaped).
// The e-mail is shown but cannot be edited here: the account id is made from it (see auth.js).
// Later (Supabase) this page is also where per-lesson progress will be shown: see the "activity" card.
import { loadApps } from './config.js';
import { prefs } from './store.js';
import { auth } from './auth.js';
import { getUserInfo, getActivity } from './data.js';
import { html, mount, ensureUiCss } from './dom.js';
import { openAuthModal, authError } from './auth-modal.js';
import { AUTH_STRINGS } from './auth-modal.i18n.js';
import { AVATARS, ROLES, LEVELS, SOURCES, PHOTO_ACCEPT, avatarName, avatarView, fileToAvatar, todayISO, cleanBirthday, ageFrom } from './avatar.js';

const T = {
  title:    { en: 'My profile', fr: 'Mon profil', ar: 'ملفي الشخصي' },
  back:     { en: '← Back to Edu Dash', fr: '← Retour à Edu Dash', ar: 'العودة إلى إديو داش →' },
  needIn:   { en: 'Sign in to see and edit your profile.', fr: 'Connectez-vous pour voir et modifier votre profil.', ar: 'سجّل الدخول لعرض ملفك الشخصي وتعديله.' },
  about:    { en: 'About me', fr: 'À propos de moi', ar: 'نبذة عني' },
  emailNote:{ en: 'The e-mail identifies your account; it cannot be changed here.', fr: 'L’e-mail identifie votre compte ; il ne peut pas être modifié ici.', ar: 'يحدد البريد الإلكتروني حسابك ولا يمكن تغييره هنا.' },
  age:      { en: 'Age: {n}', fr: 'Âge : {n} ans', ar: 'العمر: {n}' },
  save:     { en: 'Save changes', fr: 'Enregistrer les modifications', ar: 'حفظ التعديلات' },
  saved:    { en: 'Your profile was saved.', fr: 'Votre profil a été enregistré.', ar: 'تم حفظ ملفك الشخصي.' },
  pwTitle:  { en: 'Change my password', fr: 'Changer mon mot de passe', ar: 'تغيير كلمة المرور' },
  pwOld:    { en: 'Current password', fr: 'Mot de passe actuel', ar: 'كلمة المرور الحالية' },
  pwNew:    { en: 'New password', fr: 'Nouveau mot de passe', ar: 'كلمة المرور الجديدة' },
  pwConf:   { en: 'Repeat the new password', fr: 'Répétez le nouveau mot de passe', ar: 'أعد كتابة كلمة المرور الجديدة' },
  pwMatch:  { en: 'The two new passwords are different.', fr: 'Les deux nouveaux mots de passe sont différents.', ar: 'كلمتا المرور الجديدتان مختلفتان.' },
  pwDone:   { en: 'Your password was changed.', fr: 'Votre mot de passe a été changé.', ar: 'تم تغيير كلمة المرور.' },
  pwBtn:    { en: 'Change password', fr: 'Changer le mot de passe', ar: 'تغيير كلمة المرور' },
  actTitle: { en: 'My activity', fr: 'Mon activité', ar: 'نشاطي' },
  actNote:  { en: 'Per-lesson progress will appear here later. For now these figures stay on this device.', fr: 'La progression par leçon apparaîtra ici plus tard. Pour l’instant ces chiffres restent sur cet appareil.', ar: 'سيظهر هنا لاحقًا تقدمك في كل درس. حاليًا تبقى هذه الأرقام على هذا الجهاز.' },
  since:    { en: 'First visit', fr: 'Première visite', ar: 'أول زيارة' },
  last:     { en: 'Last visit', fr: 'Dernière visite', ar: 'آخر زيارة' },
  days:     { en: 'Active days (last 90)', fr: 'Jours actifs (90 derniers)', ar: 'أيام النشاط (آخر 90)' },
  actions:  { en: 'Actions recorded', fr: 'Actions enregistrées', ar: 'الإجراءات المسجلة' },
  visits:   { en: 'visits', fr: 'visites', ar: 'زيارات' },
  lessons:  { en: 'lessons opened', fr: 'leçons ouvertes', ar: 'دروس مفتوحة' },
  none:     { en: 'Nothing yet.', fr: 'Rien pour l’instant.', ar: 'لا شيء بعد.' }
};
const lang = () => { const l = (prefs.get().lang || document.documentElement.lang || 'en').slice(0, 2); return ['en', 'fr', 'ar'].includes(l) ? l : 'en'; };
const tr = (k) => (T[k] && (T[k][lang()] || T[k].en)) || k;
const a = (k) => (AUTH_STRINGS[k] && (AUTH_STRINGS[k][lang()] || AUTH_STRINGS[k].en)) || k;
const opts = (list, prefix, chosen) => html`${list.map((v) => html`<option value="${v}" ${chosen === v ? 'selected' : ''}>${a(prefix + '.' + v)}</option>`)}`;
const fmtDate = (ms) => (typeof ms === 'number' ? new Date(ms).toLocaleDateString(lang()) : '—');

let draft = null;      // what is typed in the form (kept when the language changes and the page redraws)
let draftUid = null;
let flash = '';        // "saved" message shown after a redraw
let root = null;

function startDraft(user) {
  const i = getUserInfo(user.id);
  draft = {
    name: i.name || user.name || '', avatar: i.avatar || null, role: i.role || '', level: i.level || '',
    source: i.source || '', birthday: i.birthday || '', lang: lang(), mode: prefs.get().mode || 'light'
  };
  draftUid = user.id;
}

function signedOutView() {
  mount(root, html`
    <h2 class="profile-title">${tr('title')}</h2>
    <section class="profile-card">
      <p>${tr('needIn')}</p>
      <div class="edu-auth-actions">
        <button type="button" class="edu-auth-btn edu-auth-btn--primary" data-go="signIn">${a('signIn')}</button>
        <button type="button" class="edu-auth-btn edu-auth-btn--ghost" data-go="signUp">${a('signUp')}</button>
      </div>
    </section>`);
  root.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => openAuthModal(b.dataset.go)));
}

let appNames = {};                                   // id -> short name, from /apps.json
loadApps().then((l) => { appNames = Object.fromEntries(l.map((a) => [a.id, a.short_name || a.name || a.id])); if (root) render(); });

function activityView(user) {
  const act = getActivity(user.id);
  const apps = Object.entries(act.byApp || {});
  return html`
    <section class="profile-card" aria-labelledby="pf-act">
      <h3 id="pf-act">${tr('actTitle')}</h3>
      <p class="edu-auth-note">${tr('actNote')}</p>
      <dl class="profile-stats">
        <div><dt>${tr('since')}</dt><dd>${fmtDate(act.firstSeen)}</dd></div>
        <div><dt>${tr('last')}</dt><dd>${fmtDate(act.lastSeen)}</dd></div>
        <div><dt>${tr('days')}</dt><dd>${Object.keys(act.days || {}).length}</dd></div>
        <div><dt>${tr('actions')}</dt><dd>${act.total || 0}</dd></div>
      </dl>
      ${apps.length ? html`<ul class="profile-apps">${apps.map(([id, ev]) => html`
        <li><strong>${appNames[id] || id}</strong>:
          ${ev.visit || 0} ${tr('visits')} · ${ev.lessonOpen || 0} ${tr('lessons')}</li>`)}</ul>` : html`<p class="muted">${tr('none')}</p>`}
    </section>`;
}

function render() {
  if (!root) return;
  const user = auth.getUser();
  if (!user) { draft = null; draftUid = null; signedOutView(); return; }
  if (!draft || draftUid !== user.id) startDraft(user);
  ensureUiCss();
  const L = lang();
  const info = getUserInfo(user.id);
  const email = info.email || user.email || '';
  mount(root, html`
    <h2 class="profile-title">${tr('title')}</h2>

    <section class="profile-card" aria-labelledby="pf-about">
      <h3 id="pf-about">${tr('about')}</h3>
      <form data-pf-form novalidate>
        <fieldset class="edu-auth-group">
          <legend>${a('avatarLegend')}</legend>
          <div class="edu-avatar-grid">
            ${AVATARS.map((av) => html`
              <label class="edu-avatar-opt">
                <input type="radio" name="avatar" value="${av.id}" class="sr-only" ${draft.avatar && draft.avatar.type === 'emoji' && draft.avatar.value === av.id ? 'checked' : ''}>
                <span class="edu-avatar-opt__face" aria-hidden="true">${av.id}</span>
                <span class="sr-only">${avatarName(av.id, L)}</span>
              </label>`)}
          </div>
          <div class="edu-avatar-tools">
            <span data-pf-preview></span>
            <label class="edu-auth-btn edu-auth-btn--ghost edu-avatar-upload">
              <input type="file" accept="${PHOTO_ACCEPT}" class="sr-only" data-pf-file>
              <span>📷 ${a('uploadPhoto')}</span>
            </label>
            <button type="button" class="edu-auth-btn edu-auth-btn--ghost" data-pf-clear>${a('removeAvatar')}</button>
          </div>
          <p class="edu-avatar-hint">${a('photoHint')}</p>
        </fieldset>

        <label class="edu-auth-field"><span>${a('nameReq')}</span>
          <input type="text" name="name" autocomplete="name" maxlength="60" value="${draft.name}"></label>
        <label class="edu-auth-field"><span>${a('email')}</span>
          <input type="email" name="email" value="${email}" readonly aria-describedby="pf-email-note"></label>
        <p class="edu-auth-note" id="pf-email-note">${tr('emailNote')}</p>
        <label class="edu-auth-field"><span>${a('birthday')}</span>
          <input type="date" name="birthday" min="1900-01-01" max="${todayISO()}" value="${draft.birthday}"></label>
        <p class="edu-auth-note" data-pf-age></p>
        <label class="edu-auth-field"><span>${a('role')}</span>
          <select name="role"><option value="">${a('noAnswer')}</option>${opts(ROLES, 'role', draft.role)}</select></label>
        <label class="edu-auth-field" data-pf-level ${draft.role === 'student' ? '' : 'hidden'}><span>${a('level')}</span>
          <select name="level"><option value="">${a('noAnswer')}</option>${opts(LEVELS, 'level', draft.level)}</select></label>
        <label class="edu-auth-field"><span>${a('source')}</span>
          <select name="source"><option value="">${a('noAnswer')}</option>${opts(SOURCES, 'source', draft.source)}</select></label>
        <label class="edu-auth-field"><span>${a('prefLang')}</span>
          <select name="lang">
            <option value="en" lang="en" ${draft.lang === 'en' ? 'selected' : ''}>English</option>
            <option value="fr" lang="fr" ${draft.lang === 'fr' ? 'selected' : ''}>Français</option>
            <option value="ar" lang="ar" ${draft.lang === 'ar' ? 'selected' : ''}>العربية</option>
          </select></label>
        <label class="edu-auth-field"><span>${a('prefMode')}</span>
          <select name="mode">
            <option value="light" ${draft.mode === 'light' ? 'selected' : ''}>${a('modeLight')}</option>
            <option value="dark" ${draft.mode === 'dark' ? 'selected' : ''}>${a('modeDark')}</option>
          </select></label>
        <p class="edu-auth-error" role="alert" data-pf-error hidden></p>
        <p class="profile-ok" role="status" data-pf-status>${flash}</p>
        <div class="edu-auth-actions"><button type="submit" class="edu-auth-btn edu-auth-btn--primary" data-pf-save>${tr('save')}</button></div>
      </form>
    </section>

    <section class="profile-card" aria-labelledby="pf-pw">
      <h3 id="pf-pw">${tr('pwTitle')}</h3>
      <form data-pw-form novalidate>
        <label class="edu-auth-field"><span>${tr('pwOld')}</span><input type="password" name="old" autocomplete="current-password"></label>
        <label class="edu-auth-field"><span>${tr('pwNew')}</span><input type="password" name="next" autocomplete="new-password"></label>
        <label class="edu-auth-field"><span>${tr('pwConf')}</span><input type="password" name="again" autocomplete="new-password"></label>
        <p class="edu-auth-error" role="alert" data-pw-error hidden></p>
        <p class="profile-ok" role="status" data-pw-status></p>
        <div class="edu-auth-actions"><button type="submit" class="edu-auth-btn edu-auth-btn--primary">${tr('pwBtn')}</button></div>
      </form>
    </section>

    ${activityView(user)}
  `);
  flash = '';
  wireProfile(user);
  wirePassword();
}

function wireProfile(user) {
  const form = root.querySelector('[data-pf-form]');
  const preview = root.querySelector('[data-pf-preview]');
  const errorEl = root.querySelector('[data-pf-error]');
  const status = root.querySelector('[data-pf-status]');
  const ageEl = root.querySelector('[data-pf-age]');
  const fileEl = root.querySelector('[data-pf-file]');
  const radios = [...form.querySelectorAll('input[name=avatar]')];
  const showError = (m) => { errorEl.textContent = m; errorEl.hidden = !m; };
  const keep = () => {
    draft.name = form.name.value; draft.birthday = form.birthday.value; draft.role = form.role.value;
    draft.level = form.level.value; draft.source = form.source.value; draft.lang = form.lang.value; draft.mode = form.mode.value;
  };
  const showAge = () => {
    const n = ageFrom(draft.birthday);
    ageEl.textContent = n === null ? '' : tr('age').replace('{n}', String(n));
  };
  const showPreview = () => {
    mount(preview, avatarView(draft.avatar, draft.name || user.email, true));
    radios.forEach((r) => { r.checked = !!draft.avatar && draft.avatar.type === 'emoji' && draft.avatar.value === r.value; });
    root.querySelector('[data-pf-clear]').disabled = !draft.avatar;
  };
  showPreview(); showAge();
  form.addEventListener('input', () => { keep(); status.textContent = ''; showAge(); });
  form.addEventListener('change', () => { keep(); status.textContent = ''; showAge(); });
  radios.forEach((r) => r.addEventListener('change', () => { draft.avatar = { type: 'emoji', value: r.value }; showPreview(); }));
  root.querySelector('[data-pf-clear]').addEventListener('click', () => { draft.avatar = null; fileEl.value = ''; showPreview(); });
  fileEl.addEventListener('change', async () => {
    const f = fileEl.files && fileEl.files[0];
    if (!f) return;
    showError('');
    try { draft.avatar = { type: 'photo', value: await fileToAvatar(f) }; showPreview(); }
    catch (err) { showError(a({ type: 'photoType', size: 'photoSize' }[err && err.message] || 'photoRead')); }
    fileEl.value = '';
  });
  form.role.addEventListener('change', () => {
    root.querySelector('[data-pf-level]').hidden = form.role.value !== 'student';
    if (form.role.value !== 'student') { form.level.value = ''; draft.level = ''; }
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    keep(); showError(''); status.textContent = '';
    if (draft.birthday && !cleanBirthday(draft.birthday)) { showError(a('birthdayBad')); form.birthday.focus(); return; }
    const btn = root.querySelector('[data-pf-save]');
    btn.disabled = true;
    try {
      await auth.updateProfile({ name: draft.name, avatar: draft.avatar, role: draft.role, level: draft.level, source: draft.source, birthday: draft.birthday });
      if (draft.mode !== prefs.get().mode) await prefs.setMode(draft.mode);
      if (draft.lang !== lang()) await prefs.setLang(draft.lang);      // redraws the page in the new language
      flash = tr('saved');                                               // after the language change, so it is in the new language
      startDraft(auth.getUser() || user);
      render();
    } catch (err) { showError(authError(err)); btn.disabled = false; }
  });
}

function wirePassword() {
  const form = root.querySelector('[data-pw-form]');
  const errorEl = root.querySelector('[data-pw-error]');
  const status = root.querySelector('[data-pw-status]');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.hidden = true; status.textContent = '';
    const fail = (m) => { errorEl.textContent = m; errorEl.hidden = false; };
    if (!form.next.value || !form.old.value) { fail(a('err.REQUIRED')); return; }
    if (form.next.value !== form.again.value) { fail(tr('pwMatch')); form.again.focus(); return; }
    try {
      await auth.changePassword(form.old.value, form.next.value);
      form.reset();
      status.textContent = tr('pwDone');
    } catch (err) { fail(authError(err)); }
  });
}

export function initProfile() {
  root = document.getElementById('profileRoot');
  if (!root) return;
  auth.onChange(() => render());                                   // runs now and after sign-in / sign-out / save
  window.addEventListener('edu:lang-changed', () => { render(); document.title = tr('title') + ' — Edu Dash'; });
  document.title = tr('title') + ' — Edu Dash';
}
