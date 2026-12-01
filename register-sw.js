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

  // ── 1b. Content-Security-Policy report-only log ──────────────
  // netlify.toml sends Content-Security-Policy-Report-Only. The browser tells us what WOULD be blocked;
  // we keep a small de-duplicated list (read it at /shared/debug.html). No page content, capped at 60.
  addEventListener('securitypolicyviolation', function (ev) {
    try {
      var K = '__edu_csp__', list = JSON.parse(localStorage.getItem(K) || '[]');
      var e = {
        page: location.pathname, dir: ev.effectiveDirective || ev.violatedDirective,
        blocked: String(ev.blockedURI || '').replace(location.origin, '').slice(0, 120),
        src: String(ev.sourceFile || '').replace(location.origin, '').split('?')[0], line: ev.lineNumber, n: 1,
        t: new Date().toISOString(), mode: ev.disposition
      };
      var hit = list.find(function (x) { return x.page === e.page && x.dir === e.dir && x.blocked === e.blocked && x.src === e.src && x.line === e.line; });
      if (hit) { hit.n = (hit.n || 1) + 1; hit.t = e.t; } else list.push(e);
      if (list.length > 60) list = list.slice(-60);
      localStorage.setItem(K, JSON.stringify(list));
    } catch (_) { /* never throw from the logger */ }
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
