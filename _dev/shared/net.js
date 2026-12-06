// shared/net.js — offline guard for backend calls (loaded by register-sw.js).
// When the device is offline, requests to the configured backend (Supabase) fail at once with a
// clear error instead of hanging. Same-origin requests are untouched: the service worker serves those.
import { CONFIG } from './config.js';

let backendHost = '';
try { backendHost = new URL(CONFIG.supabaseUrl).host; } catch { /* backend: 'local' */ }

function isBackend(input) {
  try {
    const raw = typeof input === 'string' ? input : (input && input.url) || String(input);
    const h = new URL(raw, location.href).host;
    return h !== location.host && ((backendHost && h === backendHost) || /\.supabase\.(?:co|in)$/.test(h));
  } catch { return false; }
}

if (!window.__eduFetchGuard) {
  window.__eduFetchGuard = true;
  const original = window.fetch.bind(window);
  window.fetch = (input, init) => {
    if (!navigator.onLine && isBackend(input)) {
      return Promise.reject(new TypeError('Offline: request to the backend was skipped'));
    }
    return original(input, init);
  };
}
