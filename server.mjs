import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 8787);
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".ttf": "font/ttf",
  ".wasm": "application/wasm",
  ".m4a": "audio/mp4",
  ".db": "application/octet-stream",
  ".mobileconfig": "application/x-apple-aspen-config",
};

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (url.pathname === "/api/place") return sendPlace(url, res);
    if (url.pathname === "/api/mosques") return sendMosques(url, res);
    if (url.pathname === "/api/quran/chapters") return sendQuranChapters(res);
    const surahMatch = /^\/api\/quran\/surah\/(\d+)$/.exec(url.pathname);
    if (surahMatch) return sendQuranSurah(res, Number(surahMatch[1]), url.searchParams.get("lang") || "english");
    await sendFile(url.pathname, req, res);
  } catch (error) {
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(error.message || "Server error");
  }
});

server.listen(port, "0.0.0.0", () => {
  console.log(`Qada' PWA at http://127.0.0.1:${port}`);
});

async function sendFile(pathname, req, res) {
  const requested = (pathname === "/" ? "index.html" : decodeURIComponent(pathname)).replace(/^\/+/, "");
  const file = path.resolve(root, requested);
  if (file !== root && !file.startsWith(`${root}${path.sep}`)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  let stat;
  try {
    stat = fs.statSync(file);
  } catch {
    res.writeHead(404);
    res.end("Not found");
    return;
  }
  if (!stat.isFile()) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }
  const type = types[path.extname(file)] || "application/octet-stream";
  const headers = {
    "Content-Type": type,
    "Accept-Ranges": "bytes",
    "Cache-Control": /\.(html|css|js|webmanifest)$/.test(file) || file.endsWith("sw.js") ? "no-cache" : "public, max-age=86400",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "DENY",
    "Permissions-Policy": "camera=(self), geolocation=(self), microphone=(), accelerometer=(self), gyroscope=(self), magnetometer=(self)",
    "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' blob: data:; font-src 'self'; media-src 'self' https://verses.quran.com https://audio.qurancdn.com https://cdn.mualim.app https://media.way2quran.com; connect-src 'self' https://api.quran.com https://verses.quran.com https://audio.qurancdn.com https://www.e-solat.gov.my https://photon.komoot.io https://nominatim.openstreetmap.org https://huggingface.co https://cdn.mualim.app https://way2quran.com https://media.way2quran.com; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
  };
  const range = req.headers.range;
  if (range) {
    const match = /bytes=(\d+)-(\d*)/.exec(range);
    if (match) {
      const start = Number(match[1]);
      const end = match[2] ? Number(match[2]) : stat.size - 1;
      res.writeHead(206, {
        ...headers,
        "Content-Range": `bytes ${start}-${end}/${stat.size}`,
        "Content-Length": end - start + 1,
      });
      fs.createReadStream(file, { start, end }).pipe(res);
      return;
    }
  }
  res.writeHead(200, { ...headers, "Content-Length": stat.size });
  fs.createReadStream(file).pipe(res);
}

function coord(url) {
  const lat = Number(url.searchParams.get("lat"));
  const lon = Number(url.searchParams.get("lon"));
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { lat, lon };
}

async function sendPlace(url, res) {
  const point = coord(url);
  if (!point) return json(res, 400, { error: "Invalid coordinates" });
  const response = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${point.lat}&lon=${point.lon}`,
    { headers: { "User-Agent": "QadaPWA/1.0 (personal prayer tracker)", Accept: "application/json" } }
  );
  if (!response.ok) return json(res, 502, { error: "Place lookup failed" });
  const data = await response.json();
  const address = data.address || {};
  const name = address.city || address.town || address.village || address.suburb || address.state || "Current location";
  json(res, 200, { name });
}

const mosqueCache = new Map();

async function sendMosques(url, res) {
  const point = coord(url);
  if (!point) return json(res, 400, { error: "Invalid coordinates" });
  const cacheKey = `${point.lat.toFixed(2)},${point.lon.toFixed(2)}`;
  const cached = mosqueCache.get(cacheKey);
  if (cached && cached.expires > Date.now()) return json(res, 200, { places: cached.places });
  const places = await findMosques(point);
  if (!places) return json(res, 502, { error: "Mosque search failed" });
  mosqueCache.set(cacheKey, { places, expires: Date.now() + 10 * 60 * 1000 });
  json(res, 200, { places });
}

async function findMosques(point) {
  const fromPhoton = await photonMosques(point);
  if (fromPhoton?.length) return fromPhoton;
  return overpassMosques(point);
}

async function photonMosques(point) {
  const queries = ["masjid", "mosque", "surau", "musalla"];
  const batches = await Promise.all(queries.map((query) => photonQuery(point, query)));
  const seen = new Set();
  return batches
    .flat()
    .filter((place) => {
      const key = `${place.name}|${place.lat.toFixed(4)}|${place.lon.toFixed(4)}`;
      if (seen.has(key) || place.distance > 15) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 20);
}

async function photonQuery(point, query) {
  try {
    const target = new URL("https://photon.komoot.io/api/");
    target.searchParams.set("q", query);
    target.searchParams.set("lat", String(point.lat));
    target.searchParams.set("lon", String(point.lon));
    target.searchParams.set("limit", "15");
    target.searchParams.set("location_bias_scale", "0.2");
    target.searchParams.set("lang", "en");
    const response = await fetch(target, {
      headers: { Accept: "application/json", "User-Agent": "QadaPWA/1.0 (personal prayer tracker)" },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return [];
    const data = await response.json();
    return (data.features || []).map((feature) => {
      const props = feature.properties || {};
      if (!isMosque(props)) return null;
      const [lon, lat] = feature.geometry?.coordinates || [];
      if (typeof lat !== "number" || typeof lon !== "number") return null;
      return {
        name: props.name || "Mosque",
        lat,
        lon,
        distance: haversine(point.lat, point.lon, lat, lon),
      };
    }).filter(Boolean);
  } catch {
    return [];
  }
}

function isMosque(props) {
  const worship = props.osm_key === "amenity" && props.osm_value === "place_of_worship";
  const building = props.osm_key === "building" && /mosque|religious/.test(props.osm_value || "");
  const name = `${props.name || ""} ${props.osm_value || ""}`.toLowerCase();
  return worship || building || /masjid|mosque|surau|musalla|musholla/.test(name);
}

async function overpassMosques(point) {
  const query = `[out:json][timeout:8];node["amenity"="place_of_worship"]["religion"="muslim"](around:8000,${point.lat},${point.lon});out 25;`;
  try {
    const response = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: {
        "Content-Type": "text/plain",
        Accept: "application/json",
        "User-Agent": "QadaPWA/1.0 (personal prayer tracker)",
      },
      body: query,
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const data = await response.json();
    return (data.elements || [])
      .map((element) => {
        if (typeof element.lat !== "number" || typeof element.lon !== "number") return null;
        const tags = element.tags || {};
        return {
          name: tags.name || tags["name:en"] || tags["name:ms"] || "Mosque",
          lat: element.lat,
          lon: element.lon,
          distance: haversine(point.lat, point.lon, element.lat, element.lon),
        };
      })
      .filter(Boolean)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 20);
  } catch {
    return null;
  }
}

const QURAN_LANG = {
  english: 20,
  malay: 39,
  japanese: 218,
  tamil: 50,
  mandarin: 56,
};
const quranCache = new Map();

async function sendQuranChapters(res) {
  try {
    const chapters = await cachedQuran("chapters", async () => {
      const data = await quranFetch("/chapters?language=en");
      return (data.chapters || []).map((chapter) => ({
        surahNo: chapter.id,
        name: chapter.name_simple,
        nameAr: chapter.name_arabic,
        meaning: chapter.translated_name?.name || "",
        type: chapter.revelation_place === "madinah" ? "Madinah" : "Makkah",
        verseCount: chapter.verses_count,
      }));
    });
    quranJson(res, chapters);
  } catch (error) {
    json(res, 502, { error: error.message || "Quran lookup failed" });
  }
}

async function sendQuranSurah(res, number, lang) {
  if (!Number.isInteger(number) || number < 1 || number > 114) return json(res, 400, { error: "Unknown surah" });
  const resource = QURAN_LANG[lang] || QURAN_LANG.english;
  const language = QURAN_LANG[lang] ? lang : "english";
  try {
    const verses = await cachedQuran(`surah:tajweed:${number}:${language}`, () => loadSurah(number, resource));
    quranJson(res, verses);
  } catch (error) {
    json(res, 502, { error: error.message || "Quran lookup failed" });
  }
}

async function loadSurah(number, resource) {
  const [text, audio] = await Promise.all([
    quranFetch(`/verses/by_chapter/${number}?words=false&translations=${resource}&fields=text_uthmani_tajweed&per_page=300`),
    quranFetch(`/recitations/7/by_chapter/${number}?per_page=300`).catch(() => ({ audio_files: [] })),
  ]);
  const audioByVerse = new Map();
  for (const file of audio.audio_files || []) {
    const verseNo = Number(String(file.verse_key || "").split(":")[1]);
    if (!verseNo || !file.url) continue;
    const url = file.url.startsWith("http") ? file.url : `https://verses.quran.com/${file.url}`;
    audioByVerse.set(verseNo, url);
  }
  return (text.verses || []).map((verse) => ({
    n: verse.verse_number,
    ar: verse.text_uthmani_tajweed || verse.text_uthmani || "",
    tr: stripHtml(verse.translations?.[0]?.text || ""),
    audio: audioByVerse.get(verse.verse_number) || "",
  }));
}

async function quranFetch(path) {
  const response = await fetch(`https://api.quran.com/api/v4${path}`, {
    headers: { Accept: "application/json", "User-Agent": "QadaPWA/1.0 (personal prayer tracker)" },
  });
  if (!response.ok) throw new Error("Quran.com did not respond");
  return response.json();
}

function cachedQuran(key, loader) {
  if (!quranCache.has(key)) quranCache.set(key, loader());
  return quranCache.get(key).catch((error) => {
    quranCache.delete(key);
    throw error;
  });
}

function stripHtml(value) {
  return String(value)
    .replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function quranJson(res, body) {
  res.writeHead(200, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "public, max-age=86400",
  });
  res.end(JSON.stringify(body));
}

function json(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(payload);
}

function haversine(lat1, lon1, lat2, lon2) {
  const r = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(a));
}
