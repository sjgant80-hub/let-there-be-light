// sw.js: after the first visit, the page loads from this device and works offline. It keeps only this page's own
// files, and touches only caches named "let-there-be-light-".
const CACHE = 'let-there-be-light-v1';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg',
  'vendor/fonts/fraunces/files/fraunces-latin-full-normal.woff2', 'vendor/fonts/fraunces/files/fraunces-latin-full-italic.woff2',
  'vendor/fonts/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2', 'vendor/fonts/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).catch(() => {})));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('let-there-be-light-') && k !== CACHE).map((k) => caches.delete(k))))));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.includes('/let-there-be-light/')) return;
  e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {}); return r; }).catch(() => caches.match(e.request)));
});
