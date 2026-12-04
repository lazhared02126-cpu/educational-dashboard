// shared/config.js — single source of truth for build-time choices.
export const CONFIG = {
  siteUrl: 'https://educ-dash.netlify.app',   // used for share/preview (og:) tags
  requireOfficialToPrint: true,   // PDF button needs session.official_registered === true
  backend: 'local',               // 'local' | 'supabase'
  supabaseUrl: '',                // fill only when backend === 'supabase'
  supabaseAnonKey: '',
  defaultLang: 'en'               // fallback when page lang + stored pref are missing
};

// The list of apps lives ONLY in /apps.json (id, name, path, colours, launcher card text, "curriculum": true when the
// app has a data_curriculum.js). Read it with loadApps(); it is fetched once and cached.
let appsPromise = null;
/** Promise of the apps array from /apps.json ([] when it cannot be read). Also sets window.APPS for shared/palette.js. */
export function loadApps() {
  if (!appsPromise) {
    appsPromise = fetch('/apps.json')
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then((j) => { const list = Array.isArray(j && j.apps) ? j.apps : []; window.APPS = list; return list; })
      .catch(() => { appsPromise = null; return []; });   // offline and not cached: try again next time
  }
  return appsPromise;
}
/** One app entry by id, or null. */
export async function getApp(id) { return (await loadApps()).find((a) => a.id === id) || null; }