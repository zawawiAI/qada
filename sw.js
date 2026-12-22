const SHELL = "qada-shell-v11";
const DATA = "qada-data-v1";
const PRECACHE = [
  "./",
  "./index.html",
  "./css/app.css?v=8",
  "./js/app.js?v=11",
  "./js/store.js?v=2",
  "./js/catalog.js?v=7",
  "./js/prayer.js",
  "./js/hijri.js",
  "./js/quran.js?v=6",
  "./vendor/adhan.js",
  "./manifest.webmanifest",
  "./icons/apple-touch-icon.png?v=2",
  "./icons/icon-192.png?v=2",
  "./icons/icon-512.png?v=2",
  "./icons/icon-maskable-512.png?v=2",
  "./fonts/me_quran.ttf",
  "./audio/athan_makkah.m4a",
  "./audio/athan_madinah.m4a",
  "./audio/athan_aqsa.m4a",
  "./audio/athan_alafasy.m4a",
  "./audio/athan_abdulbasit.m4a",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(SHELL).then((cache) => cache.addAll(PRECACHE)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== SHELL && key !== DATA).map((key) => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

async function networkFirst(request) {
  const cache = await caches.open(SHELL);
  try {
    const response = await fetch(request);
    if (response.ok) {
      cache.put(request, response.clone());
      return response;
    }
  } catch {
    /* Use the saved copy when the network is off. */
  }
  const cached = await cache.match(request) || (request.mode === "navigate" ? await cache.match("./index.html") : null);
  if (cached) return cached;
  return fetch(request);
}

async function cacheFirst(request) {
  const cache = await caches.open(DATA);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok || response.type === "opaque") cache.put(request, response.clone());
  return response;
}

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.hostname === "api.quran.com" || url.hostname === "verses.quran.com") {
    event.respondWith(cacheFirst(event.request));
    return;
  }
  if (url.origin !== self.location.origin) return;
  const scopePath = new URL("./", self.location).pathname;
  if (url.pathname.startsWith(`${scopePath}api/`)) return;
  const saved = url.pathname.startsWith(`${scopePath}audio/`) || url.pathname.startsWith(`${scopePath}fonts/`) || url.pathname.startsWith(`${scopePath}icons/`);
  event.respondWith(saved ? cacheFirst(event.request) : networkFirst(event.request));
});
