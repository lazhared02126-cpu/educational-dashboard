// shared/auth-modal.i18n.js — every user-visible string of the auth dialog.
// Add a key here (en / fr / ar) and use it with t('key') in auth-modal.js.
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
                ar: 'يرجى ملء جميع الحقول.' }
};
