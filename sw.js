// Offline cache for the app shell. Bump VERSION on every release.
const VERSION = 'gcobs-v0.7.7';
const FILES = ['./', 'index.html', 'styles.css', 'app.js', 'manifest.json', 'vendor/xlsx.mini.min.js', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/logo.png', 'icons/favicon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  // Only remove this app's own old caches. Other apps on the same site (e.g. the parade state app) keep theirs.
  const mine = (k) => k.startsWith('gcobs-') || /^v\d+\.\d+\.\d+$/.test(k); // 'v0.x.y' = names used before v0.7.7
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION && mine(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// Network first (so updates arrive), cache as fallback when offline.
// cache: 'no-cache' makes the browser re-check with the server instead of
// reusing its own HTTP cache (GitHub Pages lets browsers keep files 10 min).
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }).then((res) => {
      const copy = res.clone();
      caches.open(VERSION).then((c) => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html')))
  );
});
