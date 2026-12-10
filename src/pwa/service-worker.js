const CACHE_NAME = 'wajba-shell-__CACHE_VERSION__';
const PRECACHE_ENTRIES = __PRECACHE_ENTRIES__;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ENTRIES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith('wajba-shell-') && key !== CACHE_NAME).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname === '/sw.js' || url.pathname.startsWith('/api/') || url.pathname.startsWith('/auth/') || url.pathname.startsWith('/oauth/') || url.pathname.startsWith('/download') || url.pathname.endsWith('.json')) return;

  if (request.mode === 'navigate') {
    const fallback = async () => {
      const isDashboard = /^\/dashboard(?:\/(?:recipes|planner|grocery|seasons|pantry|leaderboard|settings))?\/?$/.test(url.pathname);
      const cache = await caches.open(CACHE_NAME);
      if (isDashboard) {
        const shell = await cache.match('/dashboard-shell.html');
        if (shell) return shell;
      }
      return (await cache.match('/offline.html')) || Response.error();
    };
    event.respondWith(fetch(request).then((response) => [502, 503, 504].includes(response.status) ? fallback() : response, fallback));
    return;
  }

  if (url.pathname.startsWith('/assets/') && ['script', 'style', 'font'].includes(request.destination)) {
    event.respondWith(caches.match(request).then((cached) => cached || fetch(request).then((response) => {
      if (response.ok) caches.open(CACHE_NAME).then((cache) => cache.put(request, response.clone()));
      return response;
    })));
  }
});
