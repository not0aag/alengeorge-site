/* Keeps a copy of the site on the visitor's device so repeat visits open instantly and it still opens offline.
   Pages: fresh from the network first, saved copy if offline. Everything else: saved copy at once, refreshed in the background.
   Videos are left to the browser's own cache (it needs byte-range requests). Bump VERSION when files change. */
const VERSION = 'ag-8';
const CORE = ['./', 'index.html', 'css/site.css', 'js/pixel.js', 'js/sprites.js', 'js/projects.js', 'js/scene.js', 'js/site.js',
  'fonts/patrick-hand-latin.woff2', 'fonts/pixelify-sans-latin.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('.mp4') || r.headers.has('range')) return;
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then((res) => { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(r, copy)); return res; })
      .catch(() => caches.match(r).then((m) => m || caches.match('index.html'))));
    return;
  }
  e.respondWith(caches.open(VERSION).then((c) => c.match(r).then((hit) => {
    const net = fetch(r).then((res) => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  })));
});
