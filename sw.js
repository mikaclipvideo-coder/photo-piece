// Garde la page et l'outil de détourage en mémoire pour marcher sans internet.
// Le site des dés partage la même adresse : ne jamais effacer ses caches.
const PAGE = 'aurmikauto-photo-v6', OUTIL = 'aurmikauto-outil-1.7.0';
const FILES = ['./', 'index.html', 'app.js', 'references.js', 'ia.js', 'lib/pieces.json', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  'lib/barlow-condensed-800-italic.woff2', 'lib/barlow-condensed-600.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(PAGE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('aurmikauto-') && k !== PAGE && k !== OUTIL).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const ranger = (cache, req, res) => {
  if (res.ok) { const copie = res.clone(); caches.open(cache).then(c => c.put(req, copie)).catch(() => {}); }
  return res;
};
// Ces en-têtes autorisent le détourage à utiliser plusieurs cœurs (Chrome, Edge, Samsung).
// Pas sur iPhone, où le calcul à plusieurs cœurs peut manquer de mémoire.
const isoler = res => {
  if (!/Chrome\//.test(navigator.userAgent) || !res.ok) return res;
  const h = new Headers(res.headers);
  h.set('Cross-Origin-Opener-Policy', 'same-origin'); h.set('Cross-Origin-Embedder-Policy', 'require-corp');
  return new Response(res.body, {status: res.status, statusText: res.statusText, headers: h});
};
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !u.protocol.startsWith('http')) return;
  if (u.hostname === 'staticimgly.com' || u.hostname === 'cdn.jsdelivr.net' || u.hostname === 'huggingface.co') {
    // Fichiers à version fixe : mémoire d'abord.
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => ranger(OUTIL, e.request, res))));
  } else if (u.origin === location.origin) {
    // Page : réseau d'abord, pour recevoir les mises à jour.
    // no-cache : demande toujours à GitHub s'il y a du nouveau (sinon 10 minutes de retard).
    e.respondWith(fetch(e.request.url, {cache: 'no-cache'}).then(res => ranger(PAGE, e.request, res))
      .catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || Response.error())).then(isoler));
  }
});
