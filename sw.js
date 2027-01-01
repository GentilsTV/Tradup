// TRADUP : permet d'installer l'application et de l'ouvrir sans connexion.
// Le réseau passe toujours en premier : une mise à jour du site est visible tout de suite.
const CACHE = 'tradup-v1';
const PAGE = './';
const FICHIERS = [PAGE, 'manifest.json', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(l => Promise.all(l.filter(n => n.startsWith('tradup-') && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // On ne touche ni à Firebase, ni à TradingView, ni à l'admin, ni aux PDF
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const base = new URL('./', location).pathname;
  const accueil = e.request.mode === 'navigate' && [base, base + 'index.html'].includes(url.pathname);
  const fichier = FICHIERS.slice(1).some(f => url.pathname === base + f);
  if (!accueil && !fichier) return;
  const cle = accueil ? PAGE : e.request;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copie = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(cle, copie))); }
    return r;
  }).catch(async () => (await caches.match(cle)) || Response.error()));
});
