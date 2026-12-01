// register-sw.js — include with <script src="/register-sw.js" defer></script>
// Does four things on every page:
//   1. keeps a small local error log (read it at /shared/debug.html)
//   2. registers the service worker and detects "a new version took over"
//   3. registers periodic background refresh where the browser allows it
//   4. loads /shared/pwa-status.js (offline + update banners) and /shared/net.js (offline guard)
(function () {
  'use strict';

  // ── 1. Error log ────────────────────────────────────────────
  // Diagnostics only: no page content, no user data, capped at 50 entries.
  // Key is outside the edu:* / <app>:* namespaces on purpose (it is not app state).
  var KEY = '__edu_errors__', MAX = 50;
  function log(entry) {
    try {
      var list = JSON.parse(localStorage.getItem(KEY) || '[]');
      list.push(entry);
      if (list.length > MAX) list = list.slice(-MAX);
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch (_) { /* storage full or blocked — never throw from the logger */ }
  }
  addEventListener('error', function (ev) {
    log({
      t: new Date().toISOString(), type: 'error', page: location.pathname,
      msg: String(ev.message || '').slice(0, 300),
      src: String(ev.filename || '').replace(location.origin, '').split('?')[0],
      line: ev.lineno, col: ev.colno
    });
  });
  addEventListener('unhandledrejection', function (ev) {
    var r = ev.reason;
    log({
      t: new Date().toISOString(), type: 'rejection', page: location.pathname,
      msg: String((r && r.message) || r).slice(0, 300)
    });
  });

  // ── 4. Banner + offline-guard modules (non-blocking) ─────────
  import('/shared/pwa-status.js').catch(function () {});
  import('/shared/net.js').catch(function () {});
  import('/shared/version.js').catch(function () {});

  if (!('serviceWorker' in navigator)) return;

  // ── 2. Update detection ─────────────────────────────────────
  // sw.js calls skipWaiting(), so a new deploy takes control on its own. If the page
  // already had a controller, this page is running OLD scripts: tell pwa-status.js.
  var hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (!hadController) { hadController = true; return; }   // first install, not an update
    window.__eduSwUpdated = true;
    window.dispatchEvent(new Event('edu:sw-updated'));
  });

  addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js').then(function (reg) {
      // Look for a new deploy whenever the tab comes back to the foreground.
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible') reg.update().catch(function () {});
      });
      return navigator.serviceWorker.ready.then(registerPeriodicSync);
    }).catch(function (err) {
      console.warn('[sw] registration failed:', err);
    });
  });

  // ── 3. Periodic background refresh (Chromium, installed PWAs only) ──
  function registerPeriodicSync(reg) {
    if (!reg || !('periodicSync' in reg) || !navigator.permissions) return;
    navigator.permissions.query({ name: 'periodic-background-sync' }).then(function (s) {
      if (s.state === 'granted') {
        return reg.periodicSync.register('edu-refresh', { minInterval: 12 * 60 * 60 * 1000 });
      }
    }).catch(function () { /* unsupported — fine */ });
  }
})();
