/* Offline support: keep the app shell, data and photos on the device.
   Page, data and code load fresh when online; photos and icons come from the cache. */
const CACHE = "tqdb-__BUILD__";
const SHELL = __SHELL__;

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
