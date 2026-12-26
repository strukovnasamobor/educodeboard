// Rad bez interneta. Datoteku izrađuje tools/sw.js, ne mijenjaj je ručno.
// Aplikacija se sprema cijela pri prvom otvaranju, a Python (velik) pri prvom pokretanju Pythona.
const APP = '%APP%', PY = '%PY%', FILES = '%FILES%';
const base = new URL('./', self.location.href), HAS = new Set(FILES);

self.addEventListener('install', e => e.waitUntil(caches.open(APP).then(c => c.addAll(FILES.map(f => new Request(new URL(f, base), { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('ecb-') && k !== APP && k !== PY) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', e => { if (e.data === 'nova') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return;
  const f = u.pathname.slice(base.pathname.length) || 'index.html', url = new URL(f, base).href;
  if (HAS.has(f)) e.respondWith(caches.open(APP).then(c => c.match(url)).then(r => r || fetch(e.request)));
  else if (f.startsWith('py/')) e.respondWith((async () => {
    const c = await caches.open(PY), r = await c.match(url); if (r) return r;
    const n = await fetch(url, { cache: 'no-cache' });
    if (n.ok) e.waitUntil(c.put(url, n.clone()).catch(() => {}));
    return n;
  })());
});
