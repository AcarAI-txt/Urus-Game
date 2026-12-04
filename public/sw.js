const MEDIA_CACHE = "urus-media-v1";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== MEDIA_CACHE).map((k) => caches.delete(k))),
    ).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Statik kart, portre ve arkaplan görsellerini önbellekten hızlı sun (HTML/JS her zaman ağdan güncel gelsin)
  const isMediaAsset =
    url.pathname.startsWith("/cards/") ||
    url.pathname.startsWith("/cards_art/") ||
    url.pathname.startsWith("/portraits/") ||
    url.pathname === "/bg-steppe.jpg" ||
    url.pathname === "/icon-192.png" ||
    url.pathname === "/icon-512.png";

  if (!isMediaAsset) return;

  event.respondWith(
    caches.open(MEDIA_CACHE).then((cache) =>
      cache.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && res.status === 200) {
            cache.put(req, res.clone()).catch(() => {});
          }
          return res;
        });
      }),
    ),
  );
});
