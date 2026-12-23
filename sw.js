/* Keeps a copy of the site on the visitor's device so repeat visits open instantly and it still opens offline.
   Pages: fresh from the network first, saved copy if offline. Everything else: saved copy at once, refreshed in the background.
   The beach sound is left to the browser's own cache (it needs byte-range requests). Bump VERSION when files change. */
const VERSION = 'ag-47';
const CORE = ['./', 'index.html', 'css/site.css', 'css/ascii.css', 'js/glyph.js', 'js/letters.js', 'js/sprites.js', 'js/art/marks.js', 'js/art/icons.js', 'js/art/things.js', 'js/projects.js', 'js/films.js', 'js/scene.js', 'js/site.js', 'js/flipbook.js', 'css/flipbook.css', 'favicon.svg',
  'fonts/jersey10-latin.woff2', 'fonts/ibm-plex-mono-latin-600-normal.woff2', 'fonts/patrick-hand-latin.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || /\.(mp4|m4a|webm)$/.test(u.pathname) || r.headers.has('range')) return;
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
