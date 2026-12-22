import { OBLIGATIONS, PRAYERS } from "./catalog.js?v=8";

const SNAP_KEY = "qada.pwa.snapshot.v1";
const SETTINGS_KEY = "qada.pwa.settings.v1";
const DHIKR_KEY = "qada.pwa.dhikr.v1";
const RAMADAN_KEY = "qada.pwa.ramadan.v1";
const QURAN_KEY = "qada.pwa.quran.v1";

function emptySnapshot() {
  return {
    counts: Object.fromEntries(OBLIGATIONS.map((item) => [item.id, 0])),
    completedToday: 0,
    lastCompletionDate: null,
    totalCompleted: 0,
    history: [],
    missedDays: {},
  };
}

function defaultSettings() {
  return {
    source: "gps",
    cityId: null,
    lat: null,
    lon: null,
    placeName: null,
    country: null,
    countryCode: null,
    method: "JAKIM",
    madhab: "Shafi",
    madhabManual: false,
    voice: "alafasy",
    reminders: false,
    translation: "english",
    dimming: 0.45,
    theme: "system",
    dhikrPack: "morning",
    duaCategory: "morning",
  };
}

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback();
  } catch {
    return fallback();
  }
}

function dayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function displayDay(date) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(date);
}

let snapshot = loadJson(SNAP_KEY, emptySnapshot);
let settings = { ...defaultSettings(), ...loadJson(SETTINGS_KEY, defaultSettings) };
let dhikr = loadJson(DHIKR_KEY, () => ({ day: dayKey(), counts: {} }));
let ramadan = loadJson(RAMADAN_KEY, () => ({ year: 0, fasting: 0, taraweeh: 0, force: false }));
let quran = loadJson(QURAN_KEY, emptyQuran);
if (!quran || typeof quran !== "object") quran = emptyQuran();
quran.read = quran.read && typeof quran.read === "object" && !Array.isArray(quran.read) ? quran.read : {};
if (!validMark(quran.last)) quran.last = null;

for (const item of OBLIGATIONS) {
  if (typeof snapshot.counts[item.id] !== "number") snapshot.counts[item.id] = 0;
}
snapshot.history ||= [];
snapshot.missedDays ||= {};
refreshDailyCounter();

function persistSnap() {
  localStorage.setItem(SNAP_KEY, JSON.stringify(snapshot));
}

function persistSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function trimHistory() {
  if (snapshot.history.length > 100) snapshot.history = snapshot.history.slice(0, 100);
}

function refreshDailyCounter() {
  const today = dayKey();
  if (snapshot.lastCompletionDate !== today && snapshot.completedToday) {
    snapshot.completedToday = 0;
    persistSnap();
  }
}

function pushHistory(obligation, delta, note) {
  snapshot.history.unshift({
    id: crypto.randomUUID(),
    date: new Date().toISOString(),
    prayer: obligation,
    delta,
    note,
  });
  trimHistory();
}

function emptyQuran() {
  return { last: null, read: {} };
}

function validMark(mark) {
  return Boolean(mark) && Number.isInteger(mark.surah) && mark.surah >= 1 && mark.surah <= 114 && Number.isInteger(mark.ayah) && mark.ayah >= 1;
}

function persistQuran() {
  localStorage.setItem(QURAN_KEY, JSON.stringify(quran));
}

function resetDhikrIfNeeded() {
  const today = dayKey();
  if (dhikr.day !== today) {
    dhikr = { day: today, counts: {} };
    localStorage.setItem(DHIKR_KEY, JSON.stringify(dhikr));
  }
}

export const store = {
  get snapshot() {
    refreshDailyCounter();
    return snapshot;
  },
  get settings() {
    return settings;
  },
  count(id) {
    return snapshot.counts[id] || 0;
  },
  remainingPrayers() {
    return PRAYERS.reduce((sum, item) => sum + (snapshot.counts[item.id] || 0), 0);
  },
  remainingFasts() {
    return snapshot.counts.fasting || 0;
  },
  completedToday() {
    refreshDailyCounter();
    return snapshot.completedToday;
  },
  recentHistory() {
    return snapshot.history.slice(0, 30);
  },
  missedOn(key) {
    return new Set(snapshot.missedDays[key] || []);
  },
  markedDayCount() {
    return Object.values(snapshot.missedDays).filter((list) => list.length).length;
  },
  completeOne(id) {
    if ((snapshot.counts[id] || 0) <= 0) return;
    snapshot.counts[id] -= 1;
    snapshot.completedToday += 1;
    snapshot.totalCompleted = (snapshot.totalCompleted || 0) + 1;
    snapshot.lastCompletionDate = dayKey();
    pushHistory(id, -1, "Completed qada'");
    persistSnap();
  },
  adjust(id, amount) {
    if (!amount) return;
    const next = Math.max(0, (snapshot.counts[id] || 0) + amount);
    snapshot.counts[id] = next;
    pushHistory(id, amount, amount > 0 ? `Added ${amount}` : `Removed ${Math.abs(amount)}`);
    persistSnap();
  },
  setCount(id, value) {
    const clamped = Math.max(0, Math.floor(Number(value) || 0));
    const delta = clamped - (snapshot.counts[id] || 0);
    if (!delta) return;
    snapshot.counts[id] = clamped;
    pushHistory(id, delta, `Set to ${clamped}`);
    persistSnap();
  },
  addMissedDays(days, ids) {
    if (days <= 0 || !ids.length) return;
    for (const id of ids) {
      snapshot.counts[id] = (snapshot.counts[id] || 0) + days;
      pushHistory(id, days, days === 1 ? "1 missed day" : `${days} missed days`);
    }
    persistSnap();
  },
  setMissed(key, ids) {
    const date = keyToDate(key);
    const previous = new Set(snapshot.missedDays[key] || []);
    const next = new Set(ids);
    const same = previous.size === next.size && [...previous].every((id) => next.has(id));
    if (same) return;
    if (next.size === 0) delete snapshot.missedDays[key];
    else snapshot.missedDays[key] = OBLIGATIONS.filter((item) => next.has(item.id)).map((item) => item.id);
    for (const item of OBLIGATIONS) {
      if (next.has(item.id) && !previous.has(item.id)) {
        snapshot.counts[item.id] = (snapshot.counts[item.id] || 0) + 1;
        pushHistory(item.id, 1, `Missed on ${displayDay(date)}`);
      } else if (!next.has(item.id) && previous.has(item.id)) {
        snapshot.counts[item.id] = Math.max(0, (snapshot.counts[item.id] || 0) - 1);
        pushHistory(item.id, -1, `Unmarked ${displayDay(date)}`);
      }
    }
    persistSnap();
  },
  resetAll() {
    snapshot = emptySnapshot();
    persistSnap();
  },
  updateSettings(partial) {
    settings = { ...settings, ...partial };
    persistSettings();
  },
  dhikrCount(id) {
    resetDhikrIfNeeded();
    return dhikr.counts[id] || 0;
  },
  dhikrTap(id, target) {
    resetDhikrIfNeeded();
    dhikr.counts[id] = Math.min((dhikr.counts[id] || 0) + 1, target);
    localStorage.setItem(DHIKR_KEY, JSON.stringify(dhikr));
  },
  dhikrReset(id) {
    resetDhikrIfNeeded();
    dhikr.counts[id] = 0;
    localStorage.setItem(DHIKR_KEY, JSON.stringify(dhikr));
  },
  dhikrResetPack(pack) {
    resetDhikrIfNeeded();
    for (const item of pack.items) dhikr.counts[item.id] = 0;
    localStorage.setItem(DHIKR_KEY, JSON.stringify(dhikr));
  },
  ramadanState(hijriYear) {
    if (ramadan.year !== hijriYear) {
      ramadan = { year: hijriYear, fasting: 0, taraweeh: 0, force: ramadan.force };
      localStorage.setItem(RAMADAN_KEY, JSON.stringify(ramadan));
    }
    return ramadan;
  },
  markFast() {
    ramadan.fasting = Math.min(30, (ramadan.fasting || 0) + 1);
    localStorage.setItem(RAMADAN_KEY, JSON.stringify(ramadan));
  },
  undoFast() {
    ramadan.fasting = Math.max(0, (ramadan.fasting || 0) - 1);
    localStorage.setItem(RAMADAN_KEY, JSON.stringify(ramadan));
  },
  markTaraweeh() {
    ramadan.taraweeh = Math.min(30, (ramadan.taraweeh || 0) + 1);
    localStorage.setItem(RAMADAN_KEY, JSON.stringify(ramadan));
  },
  undoTaraweeh() {
    ramadan.taraweeh = Math.max(0, (ramadan.taraweeh || 0) - 1);
    localStorage.setItem(RAMADAN_KEY, JSON.stringify(ramadan));
  },
  setRamadanForce(force) {
    ramadan.force = force;
    localStorage.setItem(RAMADAN_KEY, JSON.stringify(ramadan));
  },
  quranLast() {
    return quran.last;
  },
  surahReadThrough(surah) {
    const ayah = Number(quran.read[String(surah)] || 0);
    return Number.isInteger(ayah) && ayah > 0 ? ayah : 0;
  },
  markAyahRead(surah, ayah) {
    const mark = { surah: Number(surah), ayah: Number(ayah) };
    if (!validMark(mark)) return;
    quran.read[String(mark.surah)] = mark.ayah;
    quran.last = mark;
    persistQuran();
  },
  unmarkAyahRead(surah, ayah) {
    const mark = { surah: Number(surah), ayah: Number(ayah) };
    if (!validMark(mark) || this.surahReadThrough(mark.surah) !== mark.ayah) return;
    if (mark.ayah <= 1) delete quran.read[String(mark.surah)];
    else quran.read[String(mark.surah)] = mark.ayah - 1;
    if (quran.last && quran.last.surah === mark.surah && quran.last.ayah === mark.ayah) {
      quran.last = mark.ayah <= 1 ? null : { surah: mark.surah, ayah: mark.ayah - 1 };
    }
    persistQuran();
  },
  exportData() {
    return { snapshot, settings, dhikr, ramadan, quran, exportedAt: new Date().toISOString() };
  },
  importData(data) {
    if (!data || typeof data !== "object" || !data.snapshot) throw new Error("That file is not a Qada' backup.");
    snapshot = { ...emptySnapshot(), ...data.snapshot };
    for (const item of OBLIGATIONS) {
      if (typeof snapshot.counts[item.id] !== "number") snapshot.counts[item.id] = 0;
    }
    snapshot.history = Array.isArray(snapshot.history) ? snapshot.history : [];
    if (!snapshot.missedDays || typeof snapshot.missedDays !== "object" || Array.isArray(snapshot.missedDays)) {
      snapshot.missedDays = {};
    }
    settings = { ...defaultSettings(), ...(data.settings || {}) };
    dhikr = data.dhikr || { day: dayKey(), counts: {} };
    ramadan = data.ramadan || { year: 0, fasting: 0, taraweeh: 0, force: false };
    quran = data.quran && typeof data.quran === "object" ? data.quran : emptyQuran();
    quran.read = quran.read && typeof quran.read === "object" && !Array.isArray(quran.read) ? quran.read : {};
    if (!validMark(quran.last)) quran.last = null;
    persistSnap();
    persistSettings();
    localStorage.setItem(DHIKR_KEY, JSON.stringify(dhikr));
    localStorage.setItem(RAMADAN_KEY, JSON.stringify(ramadan));
    persistQuran();
  },
};

function keyToDate(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function dayKeyFromDate(date) {
  return dayKey(date);
}
