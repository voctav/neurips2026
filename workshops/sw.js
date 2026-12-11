// Offline-first Service Worker for NeurIPS 2026 Sydney Workshop Map PWA.
const CACHE_PREFIX = "neurips-2026-sydney-workshops-";
const CACHE_NAME = "neurips-2026-sydney-workshops-2d273b8c10";
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./schedules.json",
  "./posters.json",
  "./tailwindcss.min.js",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE_URLS.map(url => new Request(url, { cache: "reload" }))))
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
  return Boolean(res && res.ok && res.status === 200 && res.type === "basic" && !res.redirected);
}

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const isNav = req.mode === "navigate";
  event.respondWith(
    caches.match(isNav ? "./index.html" : req, { ignoreSearch: false }).then(cached => {
      const net = fetch(req).then(res => {
        if (isCacheableResponse(res)) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(isNav ? "./index.html" : req, copy));
        }
        return res;
      }).catch(() => cached);
      if (cached) {
        event.waitUntil(net);
        return cached;
      }
      return net.then(res => res || caches.match("./index.html"));
    })
  );
});
