// Haalt eerst de nieuwste versie op. Zonder internet gebruikt de app de laatst opgeslagen kopie.
const NAAM = "bonscout-v1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(namen => Promise.all(namen.filter(n => n !== NAAM).map(n => caches.delete(n)))).then(() => self.clients.claim())
));
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  e.respondWith(
    fetch(r).then(res => {
      const kopie = res.clone();
      caches.open(NAAM).then(c => c.put(r, kopie));
      return res;
    }).catch(() => caches.match(r).then(x => x || caches.match("./index.html") || caches.match("./")))
  );
});
