// Rad bez interneta. Datoteku izrađuje tools/sw.js, ne mijenjaj je ručno.
// Aplikacija se sprema cijela pri prvom otvaranju, a Python (velik) pri prvom pokretanju Pythona.
const APP = "ecb-6904a7494e00-51c5d3", PY = "ecb-py-ca9e9d412fe0", FILES = ["acorn.js","assets/google_play_badge.png","assets/header.png","complete.js","dvoj.js","dyn.js","files.js","fio.js","flow.js","icons/apple-touch-icon.png","icons/favicon.png","icons/icon-192.png","icons/icon-512-maskable.png","icons/icon-512.png","index.html","izk.js","izn.js","izp.js","jez.js","jezik.js","jscpp.js","klase.js","konst.js","lam.js","lang.js","libc.js","lis.js","lst.js","manifest.json","mapa.js","mapn.js","mapr.js","members.js","names.js","obl.js","oblt.js","oop.js","ovl.js","par.js","pok.js","pomoc.js","poruke.js","pred.js","privacy_policy.html","pyf.js","red.js","rjecnik.js","rjr.js","runner.js","stat.js","tipovi.js","translate.js","ugf.js","ugn.js","ugradnja.js","upt.js","vek.js","vendor/codemirror.css","vendor/codemirror.js","vendor/fonts.css","vendor/jetbrains-mono-latin-400-normal.woff2","vendor/jetbrains-mono-latin-600-normal.woff2","vendor/jetbrains-mono-latin-ext-400-normal.woff2","vendor/jetbrains-mono-latin-ext-600-normal.woff2","vendor/qrcode.js","vendor/roboto-latin-400-normal.woff2","vendor/roboto-latin-500-normal.woff2","vendor/roboto-latin-700-normal.woff2","vendor/roboto-latin-ext-400-normal.woff2","vendor/roboto-latin-ext-500-normal.woff2","vendor/roboto-latin-ext-700-normal.woff2","zad.js"];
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
