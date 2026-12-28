const CACHE = 'daymark-shell-v10';
const SHELL = ['/', '/index.html', '/styles.css', '/app.js', '/api.js', '/manifest.webmanifest', '/icon.svg'];
// Never cache an error or the login page in place of an app file.
const usable = res => res.ok && !res.redirected;

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(cache =>
  Promise.all(SHELL.map(url => fetch(url, { cache: 'reload' }).then(res => {
    if (!usable(res)) throw new Error('Not cacheable: ' + url);
    return cache.put(url, res);
  })))).then(() => self.skipWaiting())));

self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));

// Network first, so updates show on a normal reload; the cache is for offline use.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || !SHELL.includes(url.pathname)) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(res => {
    if (usable(res)) {
      const copy = res.clone();
      e.waitUntil(caches.open(CACHE).then(c => c.put(url.pathname, copy)));
    }
    return res;
  }).catch(() => caches.match(url.pathname)));
});
