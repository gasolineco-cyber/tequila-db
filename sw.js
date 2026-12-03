/* Offline support: keep the app shell, data and photos on the device.
   Page, data and code load fresh when online; photos and icons come from the cache. */
const CACHE = "tqdb-20261203";
const SHELL = ["./", "index.html", "local-shim.js", "note-links.js", "data/brands.json", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "img/07522d5af40be32e7f1e84e241d96302.jpg", "img/46b1112ecf8aa2252ba8fe8f67190b2c.jpg", "img/a4b8a9a9f024ca2a78838566fdfbc83f.jpg", "img/b07cd685c89f30b87203090e8d1df2b9.jpg", "img/b9175549c3d4298c6fee918f2bede69e.jpg", "img/c7639d92e16504e05034c3f4d8463b98.jpg", "img/ce85154c82f984e7f1a270f20288c330.jpg", "img/d468f25a578c63218193ed668c7b29bf.jpg", "img/d518f1f1f595054e676af21e420562d9.jpg", "img/ef308eda0f188f1b35a7d6201ff198aa.jpg"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  const fresh = req.mode === "navigate" || /\.(html|json|js|webmanifest)$/.test(url.pathname) || url.pathname.endsWith("/");
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; });
    if (fresh) return net.catch(() => hit);          // page, data, code: newest when online, cached when offline
    return hit || net.catch(() => hit);               // photos, icons: cached first
  }));
});
