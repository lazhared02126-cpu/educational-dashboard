// shared/store.js — storage facade. Async from day one so Supabase is a drop-in swap.
// Local mode keeps everything in ONE object (shared/data.js, key "edu:data"), per user.
import { CONFIG } from './config.js';
import * as data from './data.js';

const local = {
  async pushPrefs() {},
  async pullPrefs() { return null; },
  async getApp(appId, key) { return data.appGet(appId, key, null); },
  async setApp(appId, key, val) { data.appSet(appId, key, val); },
  async removeApp(appId, key) { data.appRemove(appId, key); },
  async clearApp(appId) { data.appClear(appId); },
  async setProfile(p) { data.prefSet('profile', p); }
};

const supabase = {
  async pushPrefs() {},
  async pullPrefs() { return null; },
  async getApp()     { throw new Error('supabase backend not wired yet'); },
  async setApp()     { throw new Error('supabase backend not wired yet'); },
  async removeApp()  { throw new Error('supabase backend not wired yet'); },
  async clearApp()   { throw new Error('supabase backend not wired yet'); },
  async setProfile(p) { data.prefSet('profile', p); }
};

const backend = CONFIG.backend === 'supabase' ? supabase : local;

export const prefs = {
  /** Sync read of the local copy. Used pre-paint to avoid flash. */
  get() {
    return {
      mode:    data.prefGet('mode', 'light'),
      lang:    data.prefGet('lang', null),
      profile: data.prefGet('profile', null)
    };
  },
  async setMode(mode) {
    data.prefSet('mode', mode);
    window.dispatchEvent(new CustomEvent('edu:mode-changed', { detail: { mode } }));
    await backend.pushPrefs();
  },
  async setLang(lang) {
    data.prefSet('lang', lang);
    window.dispatchEvent(new CustomEvent('edu:lang-changed', { detail: { lang } }));
    await backend.pushPrefs();
  },
  async setProfile(profile) {
    data.prefSet('profile', profile);
    await backend.setProfile(profile);
  },
  /** Another tab changed mode and/or language: cb({ mode: bool, lang: bool }). */
  onChange(cb) { data.onPrefsChanged(cb); },
  async sync() {
    const remote = await backend.pullPrefs();
    if (!remote) return;
    if (remote.mode)    data.prefSet('mode', remote.mode);
    if (remote.lang)    data.prefSet('lang', remote.lang);
    if (remote.profile) data.prefSet('profile', remote.profile);
  }
};

/** Per-user app data (progress, drafts, counters). */
export const appData = {
  async get(appId, key, def = null) {
    if (CONFIG.backend === 'local') return data.appGet(appId, key, def);
    const cached = data.appGet(appId, key, undefined);
    if (cached !== undefined) return cached;
    try {
      const v = await backend.getApp(appId, key);
      if (v !== null) data.appSet(appId, key, v);
      return v ?? def;
    } catch { return def; }
  },
  async set(appId, key, val) {
    data.appSet(appId, key, val);
    await backend.setApp(appId, key, val);
  },
  async remove(appId, key) {
    data.appRemove(appId, key);
    await backend.removeApp(appId, key);
  },
  async clear(appId) {
    data.appClear(appId);
    await backend.clearApp(appId);
  }
};

/** Per-user activity counts: activity.track('arabic', 'visit'). Read with activity.summary(). */
export const activity = {
  track: (appId, event) => data.track(appId, event),
  summary: () => data.summary(),
  exportJson: () => data.exportJson()
};
