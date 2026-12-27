// TALLYMARK service worker — lets the installed web app open offline.
const VERSION = 'tallymark-v4';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];
// Libraries fetched at install so the app works on site from the first visit, not the second
const LIBS = ['https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js', 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js'];
const CDN_HOSTS = ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL).then(() => Promise.allSettled(LIBS.map((u) => c.add(new Request(u, { mode: 'cors' })))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  if (!sameOrigin && !CDN_HOSTS.includes(url.hostname)) return; // Supabase etc.: never cache
  if (sameOrigin && url.searchParams.has('check')) return; // update checks always go to the network
  const isPage = req.mode === 'navigate' || (sameOrigin && /(\/|index\.html)$/.test(url.pathname));
  if (sameOrigin && isPage) {
    // network-first so a new version on GitHub reaches the app; cached copy when offline
    // a weak signal can leave a request hanging, so the saved copy opens after 4 seconds
    const saved = () => caches.match('./index.html');
    const net = fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put('./index.html', copy)); return res; } return saved().then((hit) => hit || res); });
    e.waitUntil(net.catch(() => {}));
    e.respondWith(Promise.race([net, new Promise((ok) => setTimeout(ok, 4000)).then(() => saved().then((hit) => hit || net))]).catch(saved));
    return;
  }
  // libraries, fonts, icons: cache-first, filled on the first online visit
  e.respondWith(
    caches.match(req, { ignoreVary: true }).then((hit) => hit || fetch(req).then((res) => {
      if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    }))
  );
});
