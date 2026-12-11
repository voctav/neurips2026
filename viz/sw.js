// Offline-first Service Worker for NeurIPS 2026 Knowledge Galaxy PWA.
const CACHE_PREFIX = "neurips-2026-galaxy-";
const CACHE_NAME = "neurips-2026-galaxy-71e62d145a";
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE_URLS.map(url => new Request(url, {cache: "reload"}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
            .map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

function isCacheableResponse(res) {
  // Only cache same-origin, non-redirected HTTP 200 responses.
  return Boolean(res && res.ok && res.status === 200 && res.type === "basic" && !res.redirected);
}

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isNav = req.mode === "navigate";
  event.respondWith(
    caches.match(isNav ? "./index.html" : req, {ignoreSearch: false}).then(cached => {
      const networkFetch = fetch(req).then(res => {
        if (isCacheableResponse(res)) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(isNav ? "./index.html" : req, copy));
        }
        return res;
      }).catch(() => cached);

      if (cached) {
        event.waitUntil(networkFetch);
        return cached;
      }
      return networkFetch.then(res => res || caches.match("./index.html"));
    })
  );
});
