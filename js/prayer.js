import { CalculationMethod, Coordinates, Madhab, PrayerTimes, Qibla } from "../vendor/adhan.js";
import { city } from "./catalog.js?v=7";

const NAMES = {
  fajr: ["Fajr", "الفجر"],
  sunrise: ["Sunrise", "الشروق"],
  dhuhr: ["Dhuhr", "الظهر"],
  asr: ["Asr", "العصر"],
  maghrib: ["Maghrib", "المغرب"],
  isha: ["Isha", "العشاء"],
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
    };
  }
  if (typeof settings.lat === "number" && typeof settings.lon === "number") {
    return {
      lat: settings.lat,
      lon: settings.lon,
      name: settings.placeName || "Current location",
      subtitle: "Auto GPS",
    };
  }
  return null;
}

export function prayerSchedule(settings, date = new Date()) {
  const place = activePlace(settings);
  if (!place) return null;
  const method = CalculationMethod[settings.method] || CalculationMethod.Singapore;
  const params = method();
  params.madhab = Madhab[settings.madhab] || Madhab.Shafi;
  const coordinates = new Coordinates(place.lat, place.lon);
  const times = new PrayerTimes(coordinates, date, params);
  const nextId = times.nextPrayer();
  const currentId = times.currentPrayer();
  const order = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"];
  const entries = order.map((id) => ({
    id,
    name: NAMES[id][0],
    arabic: NAMES[id][1],
    time: times[id],
    isSunrise: id === "sunrise",
    isNext: nextId === id,
    isCurrent: currentId === id,
  }));

  let next = entries.find((entry) => entry.isNext) || null;
  if (!next) {
    const tomorrow = new Date(date);
    tomorrow.setDate(date.getDate() + 1);
    const tomorrowTimes = new PrayerTimes(coordinates, tomorrow, params);
    next = {
      id: "fajr",
      name: "Fajr",
      arabic: "الفجر",
      time: tomorrowTimes.fajr,
      isSunrise: false,
      isNext: true,
      isCurrent: false,
    };
  }

  return {
    place,
    entries,
    next,
    qibla: Qibla(coordinates),
  };
}

export function formatTime(date) {
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(date);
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
