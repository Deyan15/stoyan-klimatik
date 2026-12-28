// Пази играта в телефона, за да върви и без интернет.
const CACHE = 'demo-stoyan-4daa6a9a15';
const FILES = ['./', 'igra.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
// Cloudflare праща igra.html към igra, а браузърът отказва страница от кеша, която е била пренасочена. Затова пазим чисто копие
const keep = async (c, f) => {
  const r = await fetch(f, { cache: 'reload' });
  if (!r.ok) throw new Error(f);
  await c.put(f, new Response(await r.blob(), { headers: r.headers }));
};
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => Promise.all(FILES.map((f) => keep(c, f)))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('demo-stoyan-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true }).then((hit) => hit || c.match(new URL(e.request.url).pathname + '.html'))).then((hit) => hit || fetch(e.request)));
});
