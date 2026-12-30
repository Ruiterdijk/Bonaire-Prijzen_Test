// De offline-functie is uitgeschakeld. Dit bestand blijft nodig voor bezoekers die de oude
// versie nog in hun browser hebben: het wist alleen de eigen opslag en schakelt zichzelf uit.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(
  caches.delete("bonscout-v1").then(() => self.registration.unregister())
));
