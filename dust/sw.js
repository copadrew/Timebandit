/*
 * Rule 310 Dust Log — offline support.
 * App files: try the network first (so updates arrive), fall back to the saved copy after a few
 * seconds or when there is no signal. Google Fonts: saved copy first, refreshed in the background.
 * Logs are not stored here; they live in the page's localStorage.
 */
const CACHE = "dust310-v1";
const SHELL = [
  "./", "index.html", "log.js", "print.js", "vendor/jspdf.umd.min.js",
  "manifest.webmanifest", "icon.svg", "icon-192.png", "icon-512.png"
];
const NETWORK_WAIT_MS = 4000;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("dust310-") && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function networkFirst(req) {
  return caches.open(CACHE).then(cache => {
    const fromNet = fetch(req).then(res => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    });
    const timeout = new Promise(resolve => setTimeout(resolve, NETWORK_WAIT_MS));
    const cached = () => cache.match(req, { ignoreSearch: true });
    // Slow signal: answer from the saved copy, let the network finish updating it in the background.
    return Promise.race([fromNet, timeout.then(cached)])
      .then(res => res || fromNet)
      .catch(() => cached().then(res => res || (req.mode === "navigate" ? cache.match("index.html") : Response.error())));
  });
}

function cacheFirst(req) {
  return caches.open(CACHE).then(cache => cache.match(req).then(hit => {
    const fromNet = fetch(req).then(res => {
      if (res.ok || res.type === "opaque") cache.put(req, res.clone());
      return res;
    }).catch(() => hit);
    return hit || fromNet;
  }));
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === location.origin) e.respondWith(networkFirst(req));
  else if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") e.respondWith(cacheFirst(req));
});
