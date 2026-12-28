import { CalculationMethod, CalculationParameters, Coordinates, Madhab, PrayerTimes, Qibla } from "../vendor/adhan.js";
import { CITIES, CITY_TZ, city, countryCode, prayerAuthority } from "./catalog.js?v=10";

const NAMES = {
  fajr: ["Fajr", "الفجر"],
  sunrise: ["Sunrise", "الشروق"],
  dhuhr: ["Dhuhr", "الظهر"],
  asr: ["Asr", "العصر"],
  maghrib: ["Maghrib", "المغرب"],
  isha: ["Isha", "العشاء"],
};

const JAKIM_CACHE = "qada.pwa.jakim.v1";
const MALAY_MONTHS = {
  jan: 1, januari: 1, feb: 2, februari: 2, mac: 3, apr: 4, april: 4,
  mei: 5, jun: 6, jul: 7, julai: 7, ogo: 8, ogos: 8, sep: 9, september: 9,
  okt: 10, oktober: 10, nov: 11, november: 11, dis: 12, disember: 12,
};

let zonesPromise = null;
let jakimMemory = readJakimCache();

CalculationMethod.JAKIM = function JAKIM() {
  return new CalculationParameters("JAKIM", 20, 18);
};
CalculationMethod.Kemenag = function Kemenag() {
  return new CalculationParameters("Kemenag", 20, 18);
};
CalculationMethod.France = function France() {
  return new CalculationParameters("France", 12, 12);
};
CalculationMethod.Morocco = function Morocco() {
  return new CalculationParameters("Morocco", 19, 17);
};
CalculationMethod.Tunisia = function Tunisia() {
  return new CalculationParameters("Tunisia", 18, 18);
};
CalculationMethod.Algeria = function Algeria() {
  return new CalculationParameters("Algeria", 18, 17);
};
CalculationMethod.Jordan = function Jordan() {
  const params = new CalculationParameters("Jordan", 18, 18);
  params.methodAdjustments.maghrib = 5;
  return params;
};

export function activePlace(settings) {
  if (settings.source === "city") {
    const selected = city(settings.cityId);
    if (!selected) return null;
    return {
      lat: selected.latitude,
      lon: selected.longitude,
      name: `${selected.name}, ${selected.country}`,
      subtitle: "Chosen city",
      country: selected.country,
      countryCode: countryCode(selected.country),
      timeZone: CITY_TZ[selected.id] || "",
    };
  }
  if (typeof settings.lat === "number" && typeof settings.lon === "number") {
    return {
      lat: settings.lat,
      lon: settings.lon,
      name: settings.placeName || "Current location",
      subtitle: "Auto GPS",
      country: settings.country || "",
      countryCode: countryCode(settings.countryCode || settings.country),
    };
  }
  return null;
}

export function resolveCountry(settings, place = activePlace(settings)) {
  if (place?.countryCode) return place.countryCode;
  if (!place) return "";
  const nearestCity = nearest(CITIES.map((item) => ({
    lat: item.latitude,
    lon: item.longitude,
    countryCode: countryCode(item.country),
  })), place.lat, place.lon);
  if (nearestCity && nearestCity.km <= 35) return nearestCity.countryCode;
  return nearestCity?.countryCode || "";
}

export function prayerSchedule(settings, date = new Date()) {
  const place = activePlace(settings);
  if (!place) return null;
  const country = resolveCountry(settings, place);
  const authority = prayerAuthority(country);
  if (country === "MY") {
    const official = jakimSchedule(place, authority, date);
    if (official) return official;
  }
  return calculatedSchedule(settings, place, authority, date);
}

export async function refreshOfficialTimes(settings) {
  const place = activePlace(settings);
  if (!place || resolveCountry(settings, place) !== "MY") return false;
  const zones = await loadZones();
  const zone = nearest(zones, place.lat, place.lon);
  if (!zone) return false;
  const today = malaysiaDay(new Date());
  const tomorrow = malaysiaDay(addDays(new Date(), 1));
  if (jakimMemory?.zone === zone.code && jakimMemory.days?.[today] && jakimMemory.days?.[tomorrow]) {
    return true;
  }
  const months = [monthStamp(new Date())];
  if (Number(today.slice(8)) >= 25) months.push(monthStamp(addDays(new Date(), 10)));
  const days = { ...(jakimMemory?.zone === zone.code ? jakimMemory.days : {}) };
  for (const stamp of months) {
    const rows = await fetchJakimMonth(zone.code, stamp);
    for (const row of rows) {
      const key = jakimDateKey(row.date);
      if (!key) continue;
      days[key] = {
        fajr: row.fajr,
        sunrise: row.syuruk,
        dhuhr: row.dhuhr,
        asr: row.asr,
        maghrib: row.maghrib,
        isha: row.isha,
      };
    }
  }
  jakimMemory = {
    zone: zone.code,
    name: zone.name,
    state: zone.state,
    days,
    savedAt: Date.now(),
  };
  try {
    localStorage.setItem(JAKIM_CACHE, JSON.stringify(jakimMemory));
  } catch {
    /* Prayer times still stay in memory for this visit. */
  }
  return Boolean(days[today]);
}

export function formatTime(date, timeZone) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
    ...(timeZone ? { timeZone } : {}),
  }).format(date);
}

export function formatRemain(ms) {
  if (ms <= 0) return "now";
  const total = Math.floor(ms / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (hours > 0) return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function calculatedSchedule(settings, place, authority, date) {
  const method = CalculationMethod[authority.method] || CalculationMethod.MuslimWorldLeague;
  const params = method();
  const madhab = settings.madhabManual ? settings.madhab : authority.madhab;
  params.madhab = Madhab[madhab] || Madhab.Shafi;
  const coordinates = new Coordinates(place.lat, place.lon);
  const times = new PrayerTimes(coordinates, date, params);
  return buildSchedule(place, authority, coordinates, {
    fajr: times.fajr,
    sunrise: times.sunrise,
    dhuhr: times.dhuhr,
    asr: times.asr,
    maghrib: times.maghrib,
    isha: times.isha,
  }, date, (nextDate) => {
    const tomorrowTimes = new PrayerTimes(coordinates, nextDate, params);
    return tomorrowTimes.fajr;
  });
}

function jakimSchedule(place, authority, date) {
  const today = malaysiaDay(date);
  const row = jakimMemory?.days?.[today];
  if (!row) return null;
  const times = {
    fajr: malaysiaTime(today, row.fajr),
    sunrise: malaysiaTime(today, row.sunrise),
    dhuhr: malaysiaTime(today, row.dhuhr),
    asr: malaysiaTime(today, row.asr),
    maghrib: malaysiaTime(today, row.maghrib),
    isha: malaysiaTime(today, row.isha),
  };
  const zoneLabel = jakimMemory.name ? `${jakimMemory.zone} · ${jakimMemory.name}` : jakimMemory.zone;
  return buildSchedule(
    { ...place, subtitle: `${place.subtitle} · JAKIM ${zoneLabel}` },
    { ...authority, authority: `JAKIM ${zoneLabel}` },
    new Coordinates(place.lat, place.lon),
    times,
    date,
    () => {
      const tomorrow = malaysiaDay(addDays(date, 1));
      const next = jakimMemory?.days?.[tomorrow];
      return next ? malaysiaTime(tomorrow, next.fajr) : null;
    },
  );
}

function buildSchedule(place, authority, coordinates, times, date, tomorrowFajr) {
  const now = date.getTime();
  const order = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"];
  const entries = order.map((id) => ({
    id,
    name: NAMES[id][0],
    arabic: NAMES[id][1],
    time: times[id],
    isSunrise: id === "sunrise",
    isNext: false,
    isCurrent: false,
  }));
  let current = null;
  let next = null;
  for (const entry of entries) {
    if (entry.time.getTime() <= now) current = entry;
    else if (!next) next = entry;
  }
  if (current) current.isCurrent = true;
  if (!next) {
    const fajr = tomorrowFajr(addDays(date, 1));
    if (fajr) {
      next = {
        id: "fajr",
        name: "Fajr",
        arabic: "الفجر",
        time: fajr,
        isSunrise: false,
        isNext: true,
        isCurrent: false,
      };
    }
  } else {
    next.isNext = true;
  }
  return {
    place: {
      ...place,
      subtitle: place.subtitle.includes(authority.authority) ? place.subtitle : `${place.subtitle} · ${authority.authority}`,
    },
    authority: authority.authority,
    entries,
    next,
    qibla: Qibla(coordinates),
  };
}

async function loadZones() {
  if (!zonesPromise) {
    zonesPromise = fetch("./data/jakim-zones.json").then((response) => {
      if (!response.ok) throw new Error("Could not read JAKIM zones.");
      return response.json();
    }).catch((error) => {
      zonesPromise = null;
      throw error;
    });
  }
  return zonesPromise;
}

async function fetchJakimMonth(zone, stamp) {
  const [year, month] = stamp.split("-").map(Number);
  const last = new Date(year, month, 0).getDate();
  const body = new URLSearchParams({
    datestart: `${stamp}-01`,
    dateend: `${stamp}-${String(last).padStart(2, "0")}`,
  });
  try {
    const response = await fetch(`https://www.e-solat.gov.my/index.php?r=esolatApi/takwimsolat&period=duration&zone=${zone}`, {
      method: "POST",
      headers: { Accept: "application/json" },
      body,
    });
    if (response.ok) {
      const data = await response.json();
      if (data.prayerTime?.length) return data.prayerTime;
    }
  } catch {
    /* Fall through to the monthly GET request. */
  }
  const response = await fetch(`https://www.e-solat.gov.my/index.php?r=esolatApi/takwimsolat&period=month&zone=${zone}`, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error("Could not reach JAKIM.");
  const data = await response.json();
  return data.prayerTime || [];
}

function readJakimCache() {
  try {
    const raw = localStorage.getItem(JAKIM_CACHE);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function jakimDateKey(value) {
  const match = /^(\d{1,2})-([A-Za-z]+)-(\d{4})$/.exec(String(value || ""));
  if (!match) return "";
  const month = MALAY_MONTHS[match[2].toLowerCase()];
  if (!month) return "";
  return `${match[3]}-${String(month).padStart(2, "0")}-${String(match[1]).padStart(2, "0")}`;
}

function malaysiaDay(date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kuala_Lumpur",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function malaysiaTime(day, value) {
  const time = String(value || "").slice(0, 8);
  return new Date(`${day}T${time}+08:00`);
}

function monthStamp(date) {
  return malaysiaDay(date).slice(0, 7);
}

function addDays(date, count) {
  const next = new Date(date);
  next.setDate(date.getDate() + count);
  return next;
}

function nearest(points, lat, lon) {
  let best = null;
  for (const point of points) {
    const km = distanceKm(lat, lon, point.lat, point.lon);
    if (!best || km < best.km) best = { ...point, km };
  }
  return best;
}

function distanceKm(lat1, lon1, lat2, lon2) {
  const toRad = (value) => (value * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
