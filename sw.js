/* Service worker: rede primeiro, cache como reserva para uso offline. Troque V ao mudar a lista de arquivos. */
const V = 'radia-v3';
const JS = ['00-base', '01-vozes', '02-dialogo', '03-estudio-3d', '04-carrossel', '05-editor-admin', '06-interacao', '07-camera-avatares', '08-contas-idiomas', '09-carrossel-arrastavel', '10-banco-usuarios', '11-log-moderacao', '12-traducao-ia', '13-bandeja-skins', '14-falas-ia', '15-perfis-daily', '16-convidados-mao', '99-pwa'];
const A = ['./', 'index.html', 'css/app.css', 'db-shim.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', ...JS.map((n) => 'js/' + n + '.js')];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(A).catch(() => {}))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== V).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.pathname.startsWith('/api/')) return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok && (u.origin === location.origin || u.hostname === 'cdnjs.cloudflare.com')) { const c = r.clone(); caches.open(V).then((x) => x.put(e.request, c)); }
    return r;
  }).catch(() => caches.match(e.request)));
});
