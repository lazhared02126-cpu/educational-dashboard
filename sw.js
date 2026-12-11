/* Edu Dash — single service worker, scope "/". */
const VERSION = 'v29c';
const CACHE   = `edu-dash-${VERSION}`;
const NETWORK_TIMEOUT_MS = 4000;   // network-first: after this, answer from cache if there is a copy
const MAX_ENTRIES = 400;           // cap for the cache; oldest non-shell entries are purged first
const SHELL = [
  '/', '/index.html', '/offline.html', '/apps.json', '/register-sw.js', '/versions.log',
  '/shared/config.js', '/shared/dom.js', '/shared/search.js', '/shared/ui.css', '/shared/store.js', '/shared/auth.js',
  '/shared/include.js',
  '/shared/ui.js', '/shared/pwa.js', 
  '/shared/lesson-tools.js',
  '/profile.html', '/shared/profile.js',
  '/arabic/header.html', '/arabic/footer.html', '/arabic/data_curriculum.js',
  '/arabic/assets/css/styles.css', '/arabic/assets/js/app.js', '/arabic/assets/js/counters.js',
  '/philo/header.html', '/philo/footer.html',
  '/philo/assets/css/styles.css', '/philo/assets/js/app.js',
  '/philo/data_curriculum.js', '/philo/data_reference.js',
  '/philo/assets/css/reference.css', '/philo/assets/js/reference.js', '/philo/assets/js/counters.js', '/philo/assets/js/strings.js',
  '/philo/encyclopedia.html', '/philo/authors.html', '/philo/schools.html', '/philo/concepts.html', '/philo/library.html'
];
const REPORT = '/__edu-precache-failed';   // small JSON note in the cache: which shell files could not be stored (read by /shared/debug.html)
const PROTECTED = new Set([...SHELL, REPORT]);
// Never purged: shell files and app entry pages (paths ending in a slash).
const isProtected = (pathname) => PROTECTED.has(pathname) || pathname.endsWith('/');

// Fetch fresh copies (bypassing the HTTP cache) and store them.
async function precache(fresh) {
  const cache = await caches.open(CACHE);
  const failed = [];
  const put = (u) => (fresh
    ? fetch(u, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return cache.put(u, r); })
    : cache.add(u)).catch(() => { failed.push(u); });
  await Promise.all(SHELL.map(put));
  // Precache each app's entry page so freshly-installed apps work offline.
  try {
    const res = await fetch('/apps.json', { cache: 'no-cache' });
    const { apps = [] } = await res.json();
    await Promise.all(apps.map((a) => put(a.path)));
  } catch { /* offline — fine */ }
  // Do not fail silently: a missing shell file (e.g. offline.html) means offline mode is incomplete.
  try {
    if (failed.length) {
      console.warn('[sw] precache: could not store', failed);
      await cache.put(REPORT, new Response(JSON.stringify({ v: VERSION, t: Date.now(), failed }), { headers: { 'Content-Type': 'application/json' } }));
    } else await cache.delete(REPORT);
  } catch { /* ignore */ }
}

// Keep the cache under MAX_ENTRIES. cache.keys() lists entries oldest-first, and every
// network-first hit re-stores its entry, so recently visited pages sit at the end.
let trimming = false;
async function trimCache(cache) {
  if (trimming) return;
  trimming = true;
  try {
    const keys = await cache.keys();
    if (keys.length <= MAX_ENTRIES) return;
    let extra = keys.length - (MAX_ENTRIES - 40);   // purge a little below the cap to avoid trimming on every request
    for (const k of keys) {
      if (extra <= 0) break;
      if (isProtected(new URL(k.url).pathname)) continue;
      await cache.delete(k);
      extra--;
    }
  } catch { /* ignore */ } finally { trimming = false; }
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    await precache(false);
    await self.skipWaiting();
  })());
});

// Periodic background refresh (Chromium, installed PWAs; registered in register-sw.js).
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'edu-refresh') event.waitUntil(precache(true));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter((k) => k.startsWith('edu-dash-') && k !== CACHE)
          .map((k) => caches.delete(k))
    );
    await trimCache(await caches.open(CACHE));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => {
  if (e.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

/* HTML/CSS/JS/JSON: network-first (4 s timeout, then the cached copy) so deploys land on the next visit.
   Images/fonts/media:        stale-while-revalidate.
   Cross-origin (e.g. supabase.co): bypass — let the browser handle it. */
const NETWORK_FIRST = /\.(?:html?|css|js|mjs|json|webmanifest)$/i;

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isNav = req.mode === 'navigate' || url.pathname.endsWith('/');
  if (isNav || NETWORK_FIRST.test(url.pathname)) {
    event.respondWith(networkFirst(event, req, isNav));
  } else {
    event.respondWith(staleWhileRevalidate(req));
  }
});

async function networkFirst(event, req, isNav) {
  const cache = await caches.open(CACHE);
  const fromCache = async () =>
    (await cache.match(req, { ignoreSearch: true })) ||
    (await cache.match(new URL(req.url).pathname));

  const net = fetch(req).then((res) => {
    if (res.ok) cache.put(req, res.clone()).then(() => trimCache(cache)).catch(() => {});
    return res;
  });
  net.catch(() => {});   // never leave an unhandled rejection if the timeout wins

  let timer;
  const timeout = new Promise((resolve) => { timer = setTimeout(() => resolve(null), NETWORK_TIMEOUT_MS); });
  try {
    const first = await Promise.race([net, timeout]);
    clearTimeout(timer);
    if (first) return first;
    // Slow network: serve the cached copy now; the request keeps going and refreshes the cache.
    const cached = await fromCache();
    if (cached) {
      try { event.waitUntil(net.then(() => {}, () => {})); } catch { /* event already finished */ }
      return cached;
    }
    return await net;   // nothing cached: wait for the network
  } catch {
    clearTimeout(timer);
    const cached = await fromCache();
    if (cached) return cached;
    if (isNav) {
      const offline = await cache.match('/offline.html');
      if (offline) return offline;
    }
    return Response.error();
  }
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(req);
  const network = fetch(req)
    .then((res) => {
      if (res.ok) cache.put(req, res.clone()).then(() => trimCache(cache)).catch(() => {});
      return res;
    })
    .catch(() => null);
  return cached || (await network) || Response.error();
}
