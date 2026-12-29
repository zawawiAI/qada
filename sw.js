const SHELL = "qada-shell-v35";
const DATA = "qada-data-v3";
const PRECACHE = [
  "./",
  "./index.html",
  "./css/app.css?v=19",
  "./js/theme.js?v=1",
  "./js/install-boot.js?v=1",
  "./js/install.js?v=2",
  "./js/app.js?v=31",
  "./js/qibla.js?v=2",
  "./js/store.js?v=7",
  "./js/catalog.js?v=10",
  "./js/prayer.js?v=4",
  "./js/hijri.js",
  "./js/quran.js?v=14",
  "./vendor/adhan.js",
  "./manifest.webmanifest",
  "./icons/apple-touch-icon.png?v=2",
  "./icons/icon-192.png?v=2",
  "./icons/icon-512.png?v=2",
  "./icons/icon-maskable-192.png?v=2",
  "./icons/icon-maskable-512.png?v=2",
  "./fonts/me_quran.ttf",
  "./audio/athan_makkah.m4a",
  "./audio/athan_madinah.m4a",
  "./audio/athan_aqsa.m4a",
  "./audio/athan_alafasy.m4a",
  "./audio/athan_abdulbasit.m4a",
];
const OFFLINE_QURAN = [
  "./data/offline/chapters.json",
  "./data/offline/arabic.json",
  "./data/offline/english.json",
  "./data/offline/malay.json",
  "./data/offline/japanese.json",
  "./data/offline/tamil.json",
  "./data/offline/mandarin.json",
  "./data/jakim-zones.json",
];
const THIRD_PARTY = new Set(["api.quran.com", "www.e-solat.gov.my"]);

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const shell = await caches.open(SHELL);
    const data = await caches.open(DATA);
    await shell.addAll(PRECACHE);
    await data.addAll(OFFLINE_QURAN);
  })());
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== SHELL && key !== DATA).map((key) => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

async function matchSaved(request) {
  const data = await caches.open(DATA);
  const fromData = await data.match(request);
  if (fromData) return fromData;
  const shell = await caches.open(SHELL);
  return shell.match(request);
}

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
  const cached = await matchSaved(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(DATA);
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const fallback = await caches.match(request);
    if (fallback) return fallback;
    throw error;
  }
}

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (THIRD_PARTY.has(url.hostname)) {
    event.respondWith(cacheFirst(event.request));
    return;
  }
  if (url.origin !== self.location.origin) return;
  const scopePath = new URL("./", self.location).pathname;
  if (url.pathname.startsWith(`${scopePath}api/`)) return;
  const saved = url.pathname.startsWith(`${scopePath}audio/`)
    || url.pathname.startsWith(`${scopePath}fonts/`)
    || url.pathname.startsWith(`${scopePath}icons/`)
    || url.pathname.startsWith(`${scopePath}data/offline/`)
    || url.pathname.endsWith("/data/jakim-zones.json");
  event.respondWith(saved ? cacheFirst(event.request) : networkFirst(event.request));
});
