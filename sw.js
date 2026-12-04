/* sw.js — Service worker PWA: aset tampilan disimpan agar aplikasi terbuka instan.
   Permintaan ke Google Apps Script (data) TIDAK pernah diambil dari cache. */
const VERSI = 'absensi-v1.1.0';
const ASET = ['./', './index.html', './css/style.css', './js/config.js', './js/api.js', './js/ui.js', './js/app.js',
  './js/hal-absen.js', './js/hal-kegiatan.js', './js/hal-rekap.js', './js/hal-admin.js', './js/hal-tpq.js', './manifest.json', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSI).then((c) => c.addAll(ASET))); self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSI).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.hostname.indexOf('script.google') > -1 || url.hostname.indexOf('googleusercontent') > -1) return;
  // Tampilkan dari cache seketika, lalu perbarui di latar belakang (stale-while-revalidate).
  e.respondWith(caches.open(VERSI).then((c) => c.match(e.request).then((lama) => {
    const baru = fetch(e.request).then((r) => { if (r && r.status === 200 && (url.origin === location.origin || url.hostname.indexOf('fonts.g') > -1)) c.put(e.request, r.clone()); return r; }).catch(() => lama);
    return lama || baru;
  })));
});
