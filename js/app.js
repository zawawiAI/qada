import {
  DUA_CATEGORIES,
  MADHABS,
  OBLIGATIONS,
  PRAYERS,
  RECITERS,
  TRANSLATIONS,
  VOICES,
  city,
  countryCode,
  dhikrPack,
  obligation,
  prayerAuthority,
  searchCities,
} from "./catalog.js?v=10";
import { DHIKR_PACKS } from "./catalog.js?v=10";
import { formatGregorian, formatHijri, formatHijriArabic, hijriParts, isRamadan, upcomingEvents } from "./hijri.js";
import { activePlace, formatRemain, formatTime, prayerSchedule, refreshOfficialTimes, resolveCountry } from "./prayer.js?v=4";
import { surahList, surahText, tajweedHtml } from "./quran.js?v=14";
import {
  cameraErrorMessage,
  openRearCamera,
  requestCompassPermission,
  startQiblaCompass,
} from "./qibla.js?v=2";
import { dayKeyFromDate, store } from "./store.js?v=7";
import { openInstallAssistant, startInstallAssistant } from "./install.js?v=2";

const ui = {
  menu: false,
  reset: false,
  cityQuery: "",
  surahQuery: "",
  month: startOfMonth(new Date()),
  addDays: 1,
  addSelected: Object.fromEntries(OBLIGATIONS.map((item) => [item.id, item.prayer])),
  zakat: { basis: "islamic", cash: "", gold: "", silver: "", investments: "", business: "", receivables: "", debts: "" },
  geoError: "",
  mosqueStatus: "",
  quranStatus: "",
};

let scrollY = 0;
let qiblaStream = null;
let qiblaCompass = null;
let qiblaWatchTimer = 0;
let qiblaGotHeading = false;
let qiblaActive = false;
let qiblaStarting = false;
let qiblaSession = 0;
let firedKey = "";
let lastAutoRender = 0;
let bgUrl = "";

const app = document.getElementById("app");
const audio = document.getElementById("athan-audio");
let ayahQueue = [];
let currentVerses = [];

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));
}

function parseHash() {
  const parts = (location.hash || "#/").replace(/^#/, "").split("/").filter(Boolean);
  return { name: parts[0] || "home", parts };
}

function openView(hash) {
  ui.menu = false;
  ui.reset = false;
  if ((location.hash || "#/") === hash) render();
  else location.hash = hash;
}

function dismiss() {
  if (history.length > 1) history.back();
  else location.replace("#/");
}

function render() {
  cleanupQibla();
  const route = parseHash();
  const same = app.dataset.route === `${route.name}/${route.parts[1] || ""}`;
  if (same) scrollY = document.scrollingElement.scrollTop;
  app.dataset.route = `${route.name}/${route.parts[1] || ""}`;
  app.innerHTML = view(route) + overlays();
  if (same) document.scrollingElement.scrollTop = scrollY;
  else document.scrollingElement.scrollTop = 0;
  afterRender(route);
}

function view(route) {
  switch (route.name) {
    case "athan": return pageAthan();
    case "quran": return route.parts[1] ? pageSurah(Number(route.parts[1])) : pageQuran();
    case "qibla": return pageQibla();
    case "mosque": return pageMosque();
    case "hijri": return pageHijri();
    case "dhikr": return pageDhikr();
    case "dua": return pageDua();
    case "ramadan": return pageRamadan();
    case "zakat": return pageZakat();
    case "calendar": return pageCalendar();
    case "day": return pageDay(route.parts[1]);
    case "add": return pageAdd();
    case "history": return pageHistory();
    case "adjust": return pageAdjust(route.parts[1]);
    case "background": return pageBackground();
    case "appearance": return pageAppearance();
    default: return pageHome();
  }
}

function topbar(title) {
  return `<header class="topbar"><button type="button" class="text-btn" data-action="back">Done</button><h1>${esc(title)}</h1><span></span></header>`;
}

function pageHome() {
  const schedule = prayerSchedule(store.settings);
  const standalone = window.navigator.standalone || matchMedia("(display-mode: standalone)").matches;
  return `<div class="wrap home">
    <header class="hero hero-row">
      <div>
        <p class="ar-mark">قَضَاء</p>
        <h1>Qada'</h1>
        <p class="lede">Track the prayers and fasts you still owe.</p>
      </div>
      <button type="button" class="icon-btn" data-action="menu" aria-label="Menu">⋯</button>
    </header>
    <button type="button" class="hijri-strip" data-action="nav" data-id="hijri">
      <span><p class="kicker">Hijri</p><strong>${esc(formatHijri())}</strong><p class="subtle arabic">${esc(formatHijriArabic())}</p></span>
      <span class="rule"></span>
      <span><p class="kicker">Gregorian</p><strong>${esc(formatGregorian())}</strong></span>
      <span class="chev">›</span>
    </button>
    <div class="athan-slot">${athanCard(schedule)}</div>
    <div class="side">
      ${linkCard("quran", "Al-Qur'an", store.quranLast() ? "Continue where you left off" : "Colored tajweed, audio, and translation")}
      ${linkCard("qibla", "Qiblah", "Camera and compass toward the Kaaba", true)}
      ${linkCard("mosque", "Nearest mosque", "Find a masjid near you")}
      <p class="section-label">TOOLS</p>
      <div class="tool-grid">
        ${tool("dhikr", "Dhikr")}${tool("dua", "Dua")}${tool("ramadan", "Ramadan")}${tool("zakat", "Zakat")}
      </div>
    </div>
    <div class="counts-slot">
      <div class="stats">
        <div class="stat"><span>SOLAH</span><strong>${store.remainingPrayers()}</strong></div>
        <div class="stat"><span>FASTS</span><strong>${store.remainingFasts()}</strong></div>
        <div class="stat"><span>TODAY</span><strong>${store.completedToday()}</strong></div>
      </div>
      <p class="section-label">SOLAH</p>
      ${PRAYERS.map((item) => obligationRow(item)).join("")}
      <p class="section-label">SAWM</p>
      ${obligationRow(obligation("fasting"))}
      <button type="button" class="primary" data-action="nav" data-id="calendar"><span>Mark missed days</span><span>›</span></button>
    </div>
    ${standalone ? "" : `<p class="banner">On iPad, the Qada' icon opens this full screen. If you are in Safari, use Share, then Add to Home Screen.</p>`}
  </div>`;
}

function athanCard(schedule) {
  const place = schedule?.place;
  const next = schedule?.next;
  const body = next
    ? `<div class="split"><div><p class="next-name">Next · ${esc(next.name)}</p><p class="next-time">${esc(formatTime(next.time, schedule.place?.timeZone))}</p></div><span class="countdown" data-countdown="${next.time.getTime()}">${esc(formatRemain(next.time - Date.now()))}</span></div>`
    : `<p class="subtle">${esc(ui.geoError || "Tap to set a location")}</p>`;
  return `<button type="button" class="card athan-card" data-action="nav" data-id="athan">
    <span class="card-top"><span><p class="kicker">Athan</p><h2>${esc(place?.name || "Set location")}</h2><p class="subtle">${esc(place?.subtitle || "Prayer times")}</p></span><span class="chev">›</span></span>
    ${body}
  </button>`;
}

function linkCard(id, title, subtitle, qibla = false) {
  return `<button type="button" class="card ${qibla ? "qibla-btn" : ""}" data-action="nav" data-id="${id}"><span class="card-top"><span><strong>${esc(title)}</strong><p class="subtle">${esc(subtitle)}</p></span><span class="chev">›</span></span></button>`;
}

function tool(id, title) {
  return `<button type="button" class="tool" data-action="nav" data-id="${id}">${esc(title)}</button>`;
}

function obligationRow(item) {
  const count = store.count(item.id);
  return `<div class="obligation ${item.prayer ? "" : "fast"}" data-row="${item.id}">
    <div><p class="name">${esc(item.title)}</p><p class="arabic-name">${esc(item.arabic)}</p></div>
    <strong class="count ${count === 0 ? "zero" : ""}">${count}</strong>
    <div class="actions">
      <button type="button" class="icon-circle" data-action="nav" data-id="adjust/${item.id}" aria-label="Adjust ${esc(item.title)}">≡</button>
      <button type="button" class="check ${count ? "on" : ""}" data-action="complete" data-id="${item.id}" ${count ? "" : "disabled"} aria-label="Complete one ${esc(item.title)}">✓</button>
    </div>
  </div>`;
}

function pageAthan() {
  const settings = store.settings;
  const schedule = prayerSchedule(settings);
  const place = activePlace(settings);
  return `${topbar("Athan times")}<div class="wrap stack">
    <div class="choice-row">
      <button type="button" class="choice ${settings.source === "gps" ? "on" : ""}" data-action="source" data-id="gps">Auto GPS</button>
      <button type="button" class="choice ${settings.source === "city" ? "on" : ""}" data-action="source" data-id="city">Choose city</button>
    </div>
    <p class="subtle">${esc(place ? place.name : ui.geoError || "Allow location, or choose a city.")}</p>
    ${schedule ? `<p class="subtle">Prayer times follow ${esc(schedule.authority)}.</p>` : ""}
    ${settings.source === "city" ? `<input class="search" data-input="city" placeholder="Search cities" value="${esc(ui.cityQuery)}"><div id="city-results">${ui.cityQuery.trim() ? cityResults(ui.cityQuery) : ""}</div>` : ""}
    <label class="field">Asr madhab<select data-change="madhab">${MADHABS.map((madhab) => `<option value="${madhab.id}" ${(settings.madhabManual ? settings.madhab : prayerAuthority(resolveCountry(settings)).madhab) === madhab.id ? "selected" : ""}>${esc(madhab.title)}</option>`).join("")}</select></label>
    <label class="field">Athan voice<select data-change="voice">${VOICES.map((voice) => `<option value="${voice.id}" ${settings.voice === voice.id ? "selected" : ""}>${esc(voice.title)}</option>`).join("")}</select></label>
    <p class="subtle">${esc(VOICES.find((voice) => voice.id === settings.voice)?.subtitle || "")}</p>
    <button type="button" class="primary" data-action="play-athan"><span>Play athan</span></button>
    <label class="checkline"><span>Play athan while Qada' is open</span><input type="checkbox" data-change="reminders" ${settings.reminders ? "checked" : ""}></label>
    <p class="note">iPad cannot schedule athan alerts after you leave a website. With this on, Qada' plays the athan when a prayer time arrives while the app is open.</p>
    ${schedule ? schedule.entries.map((entry) => `<div class="time-row ${entry.isNext ? "next" : ""}"><span>${esc(entry.name)} <span class="subtle">${esc(entry.arabic)}</span></span><span class="when">${esc(formatTime(entry.time, schedule.place?.timeZone))}${entry.isCurrent ? " · now" : ""}</span></div>`).join("") : `<p class="subtle">Set a location to calculate prayer times.</p>`}
  </div>`;
}

function cityResults(query) {
  return searchCities(query).map((item) => `<button type="button" class="city-row" data-action="pick-city" data-id="${item.id}"><span>${esc(item.name)}</span><span class="subtle">${esc(item.country)}</span></button>`).join("");
}

function pageQuran() {
  return `${topbar("Al-Qur'an")}<div class="wrap stack">
    <div id="quran-continue"></div>
    <label class="field">Translation<select data-change="translation">${TRANSLATIONS.map((item) => `<option value="${item.id}" ${store.settings.translation === item.id ? "selected" : ""}>${esc(item.title)}</option>`).join("")}</select></label>
    <p class="subtle">${esc(TRANSLATIONS.find((item) => item.id === store.settings.translation)?.credit || "")}</p>
    <label class="field">Reciter<select data-change="reciter">${RECITERS.map((item) => `<option value="${item.id}" ${store.settings.reciter === item.id ? "selected" : ""}>${esc(item.title)}</option>`).join("")}</select></label>
    <p class="subtle">${esc(RECITERS.find((item) => item.id === store.settings.reciter)?.credit || "")}</p>
    <input class="search" data-input="surah" placeholder="Search surah" value="${esc(ui.surahQuery)}">
    <div id="surah-list"><p class="subtle">${esc(ui.quranStatus || "Loading surahs…")}</p></div>
  </div>`;
}

function surahMeta(surah) {
  return [surah.meaning, surah.type, `${surah.verseCount} ayat`].filter(Boolean).join(" · ");
}

function surahProgressLabel(surah) {
  const read = store.surahReadThrough(surah.surahNo);
  if (!read) return "";
  if (read >= surah.verseCount) return "Finished";
  return `Read through ayah ${read}`;
}

function nextUnread(list, last = store.quranLast()) {
  if (!last) return null;
  const current = list.find((surah) => surah.surahNo === last.surah);
  if (!current) return null;
  if (last.ayah < current.verseCount) return { surah: current, ayah: last.ayah + 1 };
  const following = list.find((surah) => surah.surahNo === last.surah + 1);
  return following ? { surah: following, ayah: 1 } : null;
}

function continueCard(list) {
  const last = store.quranLast();
  if (!last) return "";
  const next = nextUnread(list, last);
  if (!next) {
    return `<div class="card quran-continue"><p class="kicker">Al-Qur'an</p><strong>You finished the last ayah</strong><p class="subtle">Last read An-Nas, ayah ${last.ayah}</p></div>`;
  }
  const lastSurah = list.find((surah) => surah.surahNo === last.surah);
  return `<button type="button" class="card quran-continue" data-action="nav" data-id="quran/${next.surah.surahNo}/${next.ayah}"><span class="card-top"><span><p class="kicker">Continue reading</p><strong>${esc(next.surah.name)} · Ayah ${next.ayah}</strong><p class="subtle">Last read ${esc(lastSurah?.name || `Surah ${last.surah}`)}, ayah ${last.ayah}</p></span><span class="chev">›</span></span></button>`;
}

function surahRows(list) {
  const query = ui.surahQuery.trim().toLowerCase();
  return list.filter((surah) => !query || `${surah.surahNo} ${surah.name} ${surah.nameAr} ${surah.meaning || ""}`.toLowerCase().includes(query))
    .map((surah) => {
      const progress = surahProgressLabel(surah);
      return `<button type="button" class="surah-row" data-action="nav" data-id="quran/${surah.surahNo}"><span class="surah-no">${surah.surahNo}</span><span class="surah-meta"><strong>${esc(surah.name)}</strong><p class="subtle">${esc(surahMeta(surah))}${progress ? ` · ${esc(progress)}` : ""}</p></span><span class="surah-ar arabic">${esc(surah.nameAr)}</span></button>`;
    })
    .join("");
}

function surahProgressNote(info) {
  if (!info) return "";
  const read = store.surahReadThrough(info.surahNo);
  if (!read) return `<p class="subtle" id="surah-progress">Mark an ayah as read to save your place.</p>`;
  if (read >= info.verseCount) return `<p class="subtle" id="surah-progress">You finished this surah.</p>`;
  return `<p class="subtle" id="surah-progress">Read through ayah ${read} · Continue from ayah ${read + 1}</p>`;
}

function surahHero(info, number) {
  if (!info) return `<header class="surah-hero"><h2>Surah ${number}</h2></header>`;
  return `<header class="surah-hero"><p class="kicker">Surah ${info.surahNo}</p><p class="arabic">${esc(info.nameAr)}</p><h2>${esc(info.name)}</h2>${info.meaning ? `<p class="meaning">${esc(info.meaning)}</p>` : ""}<p class="subtle">${esc(info.type)} · ${info.verseCount} ayat</p>${surahProgressNote(info)}</header>`;
}

function ayahCard(verse, surahNo) {
  const readThrough = store.surahReadThrough(surahNo);
  const last = verse.n === readThrough;
  const read = verse.n <= readThrough;
  const next = readThrough > 0 && verse.n === readThrough + 1;
  const state = last ? " last-read" : read ? " read" : next ? " continue" : "";
  const label = last ? "Last read" : read ? "Read" : "Mark read";
  const words = Array.isArray(verse.words) ? verse.words : [];
  const arabic = words.length
    ? words.map((word) => `<button type="button" class="ayah-word" data-action="play-word" data-ayah="${verse.n}" data-word="${word.i}">${word.tajweed ? tajweedHtml(word.tajweed) : esc(word.text)}</button>`).join(" ")
    : tajweedHtml(verse.ar);
  const canListen = Boolean(verse.audio || verse.audioFallback);
  return `<article class="ayah${state}" id="ayah-${verse.n}" data-ayah="${verse.n}"><div class="ayah-tools">${canListen ? `<button type="button" class="ayah-play" data-action="play-ayah" data-ayah="${verse.n}" data-src="${esc(verse.audio || verse.audioFallback)}" data-label="Ayah ${verse.n}">Listen ${verse.n}</button>` : "<span></span>"}<button type="button" class="ayah-mark ${last ? "on" : ""}" data-action="${last ? "unmark-ayah" : "mark-ayah"}" data-id="${surahNo}" data-arg="${verse.n}">${label}</button></div>${next ? `<p class="kicker">Continue here</p>` : ""}<p class="ayah-ar">${arabic} <span class="ayah-no">${verse.n}</span></p>${verse.tr ? `<p class="ayah-tr">${esc(verse.tr)}</p>` : ""}</article>`;
}

function pageSurah(number) {
  return `${topbar("Surah")}<div class="wrap" id="quran-body"><p class="subtle">Loading ayat…</p></div>`;
}

function pageQibla() {
  const schedule = prayerSchedule(store.settings);
  const bearing = schedule ? `${Math.round(schedule.qibla)}°` : "Set a location first";
  return `<div class="qibla"><video id="qibla-video" autoplay playsinline webkit-playsinline muted></video><div class="qibla-shade"></div>
    <div class="qibla-ui">
      <button type="button" class="text-btn" data-action="back">Done</button>
      <h1>Qiblah</h1>
      <div class="dial"><div class="needle" id="qibla-needle"></div></div>
      <div class="qibla-controls">
        <p class="qibla-readout" id="qibla-readout">${esc(bearing)} from north</p>
        <p class="qibla-help" id="qibla-help">${schedule ? "Allow camera and compass, then turn until the gold arrow points up." : "Choose a city or allow location in Athan times."}</p>
        ${schedule ? `<button type="button" class="primary" id="start-qibla" data-action="start-qibla"><span>Start camera and compass</span></button>` : ""}
      </div>
    </div>
  </div>`;
}

function pageMosque() {
  return `${topbar("Nearest mosque")}<div class="wrap" id="mosque-list"><p class="subtle">${esc(ui.mosqueStatus || "Looking for nearby masajid…")}</p></div>`;
}

function pageHijri() {
  const events = upcomingEvents();
  return `${topbar("Hijri calendar")}<div class="wrap stack">
    <div class="result"><p class="kicker">Today</p><strong>${esc(formatHijri())}</strong><p class="arabic">${esc(formatHijriArabic())}</p><p class="subtle">${esc(formatGregorian())}</p></div>
    <p class="section-label">UPCOMING</p>
    ${events.map((event) => `<div class="event"><div><strong>${esc(event.title)}</strong><p class="subtle arabic">${esc(event.arabic)}</p></div><span>${esc(formatGregorian(event.date))}</span></div>`).join("")}
  </div>`;
}

function pageDhikr() {
  const pack = dhikrPack(store.settings.dhikrPack);
  return `${topbar("Dhikr")}<div class="wrap stack">
    <div class="chips">${DHIKR_PACKS.map((item) => `<button type="button" class="chip ${item.id === pack.id ? "on" : ""}" data-action="dhikr-pack" data-id="${item.id}">${esc(item.title)}</button>`).join("")}</div>
    <p class="subtle">${esc(pack.subtitle)} · counts reset each day</p>
    ${pack.items.map((item) => {
      const count = store.dhikrCount(item.id);
      return `<button type="button" class="dhikr" data-action="dhikr-tap" data-id="${item.id}" data-arg="${item.target}"><span class="arabic">${esc(item.arabic)}</span><strong>${esc(item.transliteration)}</strong><p class="subtle">${esc(item.meaning)}</p><span class="meter">${count} / ${item.target}</span></button><button type="button" class="text-btn" data-action="dhikr-reset" data-id="${item.id}">Reset</button>`;
    }).join("")}
    <button type="button" class="ghost" data-action="dhikr-reset-pack" data-id="${pack.id}">Reset this set</button>
  </div>`;
}

function pageDua() {
  const category = DUA_CATEGORIES.find((item) => item.id === store.settings.duaCategory) || DUA_CATEGORIES[0];
  return `${topbar("Dua library")}<div class="wrap stack">
    <div class="chips">${DUA_CATEGORIES.map((item) => `<button type="button" class="chip ${item.id === category.id ? "on" : ""}" data-action="dua-cat" data-id="${item.id}">${esc(item.title)}</button>`).join("")}</div>
    ${category.note ? `<p class="subtle">${esc(category.note)}</p>` : ""}
    ${category.duas.map((item) => `<article class="ayah"><h2>${esc(item.title)}</h2><p class="ayah-ar">${esc(item.arabic)}</p><p>${esc(item.transliteration)}</p><p class="ayah-tr">${esc(item.translation)}</p><p class="subtle">${esc(item.reference)}</p></article>`).join("")}
  </div>`;
}

function pageRamadan() {
  const parts = hijriParts();
  const state = store.ramadanState(parts.year);
  const active = state.force || isRamadan();
  return `${topbar("Ramadan")}<div class="wrap stack">
    <label class="checkline"><span>Show Ramadan tools outside Ramadan</span><input type="checkbox" data-change="ramadan-force" ${state.force ? "checked" : ""}></label>
    ${active ? `<div class="result"><p class="kicker">Fasting days</p><strong>${state.fasting} / 30</strong></div>
      <div class="nudge"><button type="button" data-action="ramadan" data-id="undo-fast">Undo fast</button><button type="button" data-action="ramadan" data-id="fast">Fasted today</button></div>
      <div class="result"><p class="kicker">Taraweeh nights</p><strong>${state.taraweeh} / 30</strong></div>
      <div class="nudge"><button type="button" data-action="ramadan" data-id="undo-taraweeh">Undo night</button><button type="button" data-action="ramadan" data-id="taraweeh">Prayed taraweeh</button></div>
      <p class="note">These counters reset when the Hijri year changes. They are separate from qada' fasting.</p>`
      : `<p class="subtle">Ramadan tools appear during Ramadan${parts.month ? `, now ${formatHijri()}` : ""}.</p>`}
  </div>`;
}

function pageZakat() {
  const result = zakatMath();
  const fields = [
    ["cash", "Cash & bank"],
    ["gold", "Gold value"],
    ["silver", "Silver value"],
    ["investments", "Investments"],
    ["business", "Business assets"],
    ["receivables", "Receivables"],
    ["debts", "Debts due now"],
  ];
  return `${topbar("Zakat")}<div class="wrap stack">
    <p class="kicker">Hawl year</p>
    <div class="choice-row">
      <button type="button" class="choice ${ui.zakat.basis === "islamic" ? "on" : ""}" data-action="zakat-basis" data-id="islamic"><span>Islamic</span><small>Lunar year · 2.5%</small></button>
      <button type="button" class="choice ${ui.zakat.basis === "gregorian" ? "on" : ""}" data-action="zakat-basis" data-id="gregorian"><span>Gregorian</span><small>Solar year · 2.577%</small></button>
    </div>
    <div class="result"><p class="kicker">Zakat due (${result.rateLabel})</p><strong id="zakat-due">${esc(money(result.due))}</strong><p class="subtle">Zakatable wealth <span id="zakat-wealth">${esc(money(result.zakatable))}</span></p></div>
    ${fields.map(([key, label]) => `<label class="field">${esc(label)}<input inputmode="decimal" data-input="zakat" data-id="${key}" value="${esc(ui.zakat[key])}" placeholder="0"></label>`).join("")}
    <p class="note">Enter amounts in your local currency. Islamic (lunar) hawl uses 2.5%. Gregorian (solar) hawl uses 2.577%. Consult a scholar for your situation.</p>
  </div>`;
}

function pageCalendar() {
  const cursor = ui.month;
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const first = new Date(year, month, 1);
  const days = new Date(year, month + 1, 0).getDate();
  const weekStart = firstWeekday();
  const labels = weekdayLabels(weekStart);
  const pad = (first.getDay() - weekStart + 7) % 7;
  const cells = Array.from({ length: pad }, () => `<span></span>`);
  for (let day = 1; day <= days; day += 1) {
    const date = new Date(year, month, day);
    const key = dayKeyFromDate(date);
    const marked = store.missedOn(key).size > 0;
    const today = dayKeyFromDate(new Date()) === key;
    cells.push(`<button type="button" class="day ${today ? "today" : ""} ${marked ? "marked" : ""}" data-action="open-day" data-id="${key}">${day}</button>`);
  }
  const title = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(cursor);
  return `${topbar("Missed days")}<div class="wrap">
    <div class="cal-head"><button type="button" class="icon-btn" data-action="month" data-arg="-1" aria-label="Previous month">‹</button><strong>${esc(title)}</strong><button type="button" class="icon-btn" data-action="month" data-arg="1" aria-label="Next month">›</button></div>
    <div class="weekdays">${labels.map((label) => `<span>${esc(label)}</span>`).join("")}</div>
    <div class="cal">${cells.join("")}</div>
    <p class="note">${store.markedDayCount()} marked day${store.markedDayCount() === 1 ? "" : "s"}. A gold dot means that day has missed solah or fasting. Tapping a day adds or removes those counts.</p>
  </div>`;
}

function pageDay(key) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key || "")) return pageCalendar();
  const selected = store.missedOn(key);
  const date = keyToDate(key);
  return `${topbar(formatGregorian(date))}<div class="wrap stack">
    <p class="subtle">Mark what was missed on this day. Each mark adds one to the remaining count.</p>
    ${OBLIGATIONS.map((item) => `<label class="checkline"><span>${esc(item.title)} · ${esc(item.arabic)}</span><input type="checkbox" data-change="missed" data-id="${item.id}" data-day="${key}" ${selected.has(item.id) ? "checked" : ""}></label>`).join("")}
  </div>`;
}

function pageAdd() {
  const selected = OBLIGATIONS.filter((item) => ui.addSelected[item.id]);
  return `${topbar("Add missed days")}<div class="wrap stack">
    <div class="stepper"><button type="button" data-action="add-days" data-arg="-1">−</button><strong>${ui.addDays}</strong><button type="button" data-action="add-days" data-arg="1">+</button></div>
    <p class="note">Adds one of each selected item for every missed day.</p>
    ${OBLIGATIONS.map((item) => `<label class="checkline"><span>${esc(item.title)}</span><input type="checkbox" data-change="add-select" data-id="${item.id}" ${ui.addSelected[item.id] ? "checked" : ""}></label>`).join("")}
    <p>Will add <strong>${ui.addDays * selected.length}</strong> items</p>
    <button type="button" class="primary" data-action="save-add" ${selected.length ? "" : "disabled"}><span>Add to qada'</span></button>
  </div>`;
}

function pageHistory() {
  const rows = store.recentHistory();
  const body = rows.length
    ? rows.map((entry) => {
      const item = obligation(entry.prayer);
      const when = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(entry.date));
      const delta = entry.delta > 0 ? `+${entry.delta}` : String(entry.delta);
      return `<div class="history-row"><span><strong>${esc(item?.title || entry.prayer)}</strong><p class="subtle">${esc(entry.note)} · ${esc(when)}</p></span><span>${esc(delta)}</span></div>`;
    }).join("")
    : `<p class="subtle">No changes yet.</p>`;
  return `${topbar("History")}<div class="wrap">${body}</div>`;
}

function pageAdjust(id) {
  const item = obligation(id);
  if (!item) return pageHome();
  return `${topbar(item.title)}<div class="wrap stack">
    <p class="big-count">${store.count(id)}</p>
    <div class="nudge">
      <button type="button" data-action="nudge" data-id="${id}" data-arg="-10">−10</button>
      <button type="button" data-action="nudge" data-id="${id}" data-arg="-1">−1</button>
      <button type="button" data-action="nudge" data-id="${id}" data-arg="1">+1</button>
      <button type="button" data-action="nudge" data-id="${id}" data-arg="10">+10</button>
    </div>
    <label class="field">Exact number<input id="exact-count" inputmode="numeric" value="${store.count(id)}"></label>
    <button type="button" class="primary" data-action="set-exact" data-id="${id}"><span>Set count</span></button>
  </div>`;
}

function pageBackground() {
  return `${topbar("Background photo")}<div class="wrap stack">
    <label class="field">Photo<input type="file" accept="image/*" data-change="background"></label>
    <label class="field">Readability overlay<input type="range" min="0" max="0.8" step="0.05" value="${store.settings.dimming}" data-input="dim"></label>
    <button type="button" class="ghost" data-action="clear-bg">Remove photo</button>
    <p class="note">The photo stays on this iPad. A light overlay keeps the text readable.</p>
  </div>`;
}

function pageAppearance() {
  const theme = store.settings.theme || "system";
  return `${topbar("Appearance")}<div class="wrap stack">
    <p class="subtle">Choose how Qada' looks on this device.</p>
    <div class="choice-row">
      <button type="button" class="choice ${theme === "light" ? "on" : ""}" data-action="theme" data-id="light">Light</button>
      <button type="button" class="choice ${theme === "dark" ? "on" : ""}" data-action="theme" data-id="dark">Dark</button>
      <button type="button" class="choice ${theme === "system" ? "on" : ""}" data-action="theme" data-id="system">Match device</button>
    </div>
  </div>`;
}

function overlays() {
  if (!ui.menu && !ui.reset) return "";
  if (ui.reset) {
    return `<div class="scrim" data-action="close-reset"><div class="sheet" data-action="stop"><h2>Reset all qada' counts?</h2><p class="note">This clears remaining prayers and fasts, marked calendar days, today's progress, and history.</p><button type="button" class="menu-row danger" data-action="confirm-reset">Reset everything</button><button type="button" class="menu-row" data-action="close-reset">Cancel</button></div></div>`;
  }
  const items = [
    ["athan", "Athan times"],
    ["quran", "Al-Qur'an"],
    ["hijri", "Hijri calendar"],
    ["dhikr", "Dhikr"],
    ["dua", "Dua library"],
    ["ramadan", "Ramadan"],
    ["zakat", "Zakat"],
    ["qibla", "Qiblah"],
    ["mosque", "Nearest mosque"],
    ["appearance", "Appearance"],
    ["install", "Install App"],
    ["background", "Background photo"],
    ["add", "Add days in bulk"],
    ["history", "History"],
  ];
  return `<div class="scrim" data-action="close-menu"><div class="sheet" data-action="stop">
    ${items.map(([id, label]) => id === "install"
      ? `<button type="button" class="menu-row" data-action="install-app">${esc(label)}</button>`
      : `<button type="button" class="menu-row" data-action="nav" data-id="${id}">${esc(label)}</button>`).join("")}
    <button type="button" class="menu-row" data-action="export">Export backup</button>
    <label class="menu-row">Import backup<input class="hidden" type="file" accept="application/json" data-change="import"></label>
    <button type="button" class="menu-row danger" data-action="ask-reset">Reset all</button>
  </div></div>`;
}

function afterRender(route) {
  if (route.name === "quran" && !route.parts[1]) fillSurahs();
  if (route.name === "quran" && route.parts[1]) fillSurah(Number(route.parts[1]), Number(route.parts[2]) || 0);
  if (route.name === "mosque") fillMosques();
  document.querySelectorAll("[data-countdown]").forEach((el) => {
    el.textContent = formatRemain(Number(el.dataset.countdown) - Date.now());
  });
}

async function fillSurahs() {
  const box = document.getElementById("surah-list");
  if (!box) return;
  try {
    const list = await surahList();
    if (parseHash().name !== "quran" || parseHash().parts[1]) return;
    const resume = document.getElementById("quran-continue");
    if (resume) resume.innerHTML = continueCard(list);
    box.innerHTML = surahRows(list);
  } catch (error) {
    box.innerHTML = `<p class="subtle">${esc(error.message)}</p>`;
  }
}

async function fillSurah(number, ayah = 0) {
  const box = document.getElementById("quran-body");
  if (!box) return;
  try {
    const list = await surahList();
    const info = list.find((surah) => surah.surahNo === number);
    const verses = await surahText(number, store.settings.translation, store.settings.reciter);
    if (parseHash().name !== "quran" || Number(parseHash().parts[1]) !== number) return;
    const credit = TRANSLATIONS.find((item) => item.id === store.settings.translation);
    const reciter = RECITERS.find((item) => item.id === store.settings.reciter);
    const title = document.querySelector(".topbar h1");
    if (title) title.textContent = info?.name || "Surah";
    const hasWords = verses.some((verse) => verse.words?.length);
    const hasTajweed = verses.some((verse) => /<(?:tajweed|rule)\b/.test(String(verse.ar)) || (verse.words || []).some((word) => /<(?:tajweed|rule)\b/.test(String(word.tajweed || ""))));
    const hasAudio = verses.some((verse) => verse.audio || verse.audioFallback);
    currentVerses = verses;
    box.innerHTML = `${surahHero(info, number)}<p class="subtle surah-credit">${esc(hasTajweed || hasWords ? [credit?.credit, reciter?.credit].filter(Boolean).join(" · ") : `${credit?.title || "Translation"} · saved on this device`)}</p>${hasTajweed ? `<p class="tajweed-key" aria-label="Tajweed colours"><span class="tj ham_wasl">Hamzah wasl</span><span class="tj slnt">Silent</span><span class="tj madda_normal">Madd</span><span class="tj ghunnah">Ghunnah</span><span class="tj ikhafa">Ikhfa</span><span class="tj idgham_ghunnah">Idgham</span><span class="tj iqlab">Iqlab</span><span class="tj qalaqah">Qalqalah</span></p>` : ""}${hasAudio ? `<p class="surah-play"><button type="button" class="ayah-play" data-action="play-surah">Play surah</button></p>` : ""}${verses.map((verse) => ayahCard(verse, number)).join("")}`;
    if (ayah) document.getElementById(`ayah-${ayah}`)?.scrollIntoView({ block: "center" });
  } catch (error) {
    box.innerHTML = `<p class="subtle">${esc(error.message)}</p>`;
  }
}

function refreshAyahMarks(surahNo) {
  const infoRead = store.surahReadThrough(surahNo);
  document.querySelectorAll("#quran-body .ayah").forEach((article) => {
    const n = Number(article.dataset.ayah);
    const last = n === infoRead;
    const read = n <= infoRead;
    const next = infoRead > 0 && n === infoRead + 1;
    article.classList.toggle("read", read && !last);
    article.classList.toggle("last-read", last);
    article.classList.toggle("continue", next);
    const mark = article.querySelector(".ayah-mark");
    if (mark) {
      mark.textContent = last ? "Last read" : read ? "Read" : "Mark read";
      mark.classList.toggle("on", last);
      mark.dataset.action = last ? "unmark-ayah" : "mark-ayah";
    }
    const hint = article.querySelector(".kicker");
    if (next && !hint) article.querySelector(".ayah-tools")?.insertAdjacentHTML("afterend", `<p class="kicker">Continue here</p>`);
    if (!next && hint) hint.remove();
  });
  const progress = document.getElementById("surah-progress");
  if (progress) {
    const verseCount = document.querySelectorAll("#quran-body .ayah").length;
    progress.outerHTML = surahProgressNote({ surahNo, verseCount });
  }
}

async function fillMosques() {
  const box = document.getElementById("mosque-list");
  const place = activePlace(store.settings);
  if (!box) return;
  if (!place) {
    box.innerHTML = `<p class="subtle">Set a location in Athan times first.</p>`;
    return;
  }
  const cacheKey = `qada.mosques.${place.lat.toFixed(2)},${place.lon.toFixed(2)}`;
  const cached = readJson(cacheKey);
  if (cached?.length) paintMosques(box, cached);
  try {
    const places = await nearbyMosques(place.lat, place.lon);
    writeJson(cacheKey, places);
    if (parseHash().name !== "mosque") return;
    if (!places.length) {
      box.innerHTML = `<p class="subtle">No masajid found within 15 km of ${esc(place.name)}.</p>`;
      return;
    }
    paintMosques(box, places);
  } catch (error) {
    if (!cached?.length) box.innerHTML = `<p class="subtle">${esc(error.message)}</p>`;
  }
}

function paintMosques(box, places) {
  box.innerHTML = places.map((item) => {
    const km = item.distance < 1 ? `${Math.round(item.distance * 1000)} m` : `${item.distance.toFixed(1)} km`;
    const lat = Number(item.lat);
    const lon = Number(item.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return "";
    const href = `https://maps.apple.com/?daddr=${lat},${lon}&q=${encodeURIComponent(item.name)}`;
    return `<a class="mosque card" href="${href}" rel="noopener noreferrer"><span><strong>${esc(item.name)}</strong><p class="subtle">${km}</p></span><span class="chev">›</span></a>`;
  }).join("");
}

async function nearbyMosques(lat, lon) {
  const queries = ["masjid", "mosque", "surau", "musalla"];
  const batches = await Promise.all(queries.map((query) => photonQuery(lat, lon, query)));
  if (batches.every((batch) => !batch)) throw new Error("Mosque search needs an internet connection the first time.");
  const seen = new Set();
  return batches
    .flat()
    .filter(Boolean)
    .filter((item) => {
      const key = `${item.name}|${item.lat.toFixed(4)}|${item.lon.toFixed(4)}`;
      if (seen.has(key) || item.distance > 15) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 20);
}

async function photonQuery(lat, lon, query) {
  try {
    const target = new URL("https://photon.komoot.io/api/");
    target.searchParams.set("q", query);
    target.searchParams.set("lat", String(lat));
    target.searchParams.set("lon", String(lon));
    target.searchParams.set("limit", "15");
    target.searchParams.set("location_bias_scale", "0.2");
    target.searchParams.set("lang", "en");
    const response = await fetch(target, { headers: { Accept: "application/json" } });
    if (!response.ok) return null;
    const data = await response.json();
    return (data.features || []).map((feature) => {
      const props = feature.properties || {};
      const worship = props.osm_key === "amenity" && props.osm_value === "place_of_worship";
      const building = props.osm_key === "building" && /mosque|religious/.test(props.osm_value || "");
      const label = `${props.name || ""} ${props.osm_value || ""}`.toLowerCase();
      if (!worship && !building && !/masjid|mosque|surau|musalla|musholla/.test(label)) return null;
      const [placeLon, placeLat] = feature.geometry?.coordinates || [];
      if (typeof placeLat !== "number" || typeof placeLon !== "number") return null;
      return { name: props.name || "Mosque", lat: placeLat, lon: placeLon, distance: haversine(lat, lon, placeLat, placeLon) };
    }).filter(Boolean);
  } catch {
    return null;
  }
}

function haversine(lat1, lon1, lat2, lon2) {
  const r = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(a));
}

function readJson(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* The list still shows for this visit. */
  }
}

function onClick(event) {
  const el = event.target.closest("[data-action]");
  if (!el || !app.contains(el)) return;
  const action = el.dataset.action;
  const id = el.dataset.id;
  if (action === "stop") return;
  if (action === "back") return dismiss();
  if (action === "nav") return openView(`#/${id}`);
  if (action === "menu") { ui.menu = true; return render(); }
  if (action === "install-app") { ui.menu = false; render(); openInstallAssistant(); return; }
  if (action === "close-menu") { ui.menu = false; return render(); }
  if (action === "ask-reset") { ui.menu = false; ui.reset = true; return render(); }
  if (action === "close-reset") { ui.reset = false; return render(); }
  if (action === "confirm-reset") { store.resetAll(); ui.reset = false; return render(); }
  if (action === "complete") {
    store.completeOne(id);
    render();
    document.querySelector(`[data-row="${id}"] .count`)?.classList.add("pulse");
    return;
  }
  if (action === "source") {
    store.updateSettings({ source: id });
    if (id === "gps") refreshGps();
    return render();
  }
  if (action === "pick-city") {
    const selected = city(id);
    const code = countryCode(selected?.country);
    const authority = prayerAuthority(code);
    store.updateSettings({
      source: "city",
      cityId: id,
      country: selected?.country || null,
      countryCode: code || null,
      method: authority.method,
      madhab: store.settings.madhabManual ? store.settings.madhab : authority.madhab,
    });
    ui.cityQuery = "";
    refreshOfficialTimes(store.settings).then(() => softRefresh()).catch(() => {});
    return render();
  }
  if (action === "play-athan") return playAthan();
  if (action === "play-surah") return playAyahFrom(0);
  if (action === "play-ayah") return playAyahFrom(currentVerses.findIndex((verse) => verse.n === Number(el.dataset.ayah)), 0, false);
  if (action === "play-word") return playWord(Number(el.dataset.ayah), Number(el.dataset.word));
  if (action === "mark-ayah") {
    store.markAyahRead(id, el.dataset.arg);
    refreshAyahMarks(Number(id));
    return;
  }
  if (action === "unmark-ayah") {
    store.unmarkAyahRead(id, el.dataset.arg);
    refreshAyahMarks(Number(id));
    return;
  }
  if (action === "open-day") return openView(`#/day/${id}`);
  if (action === "month") {
    ui.month = new Date(ui.month.getFullYear(), ui.month.getMonth() + Number(el.dataset.arg), 1);
    return render();
  }
  if (action === "add-days") {
    ui.addDays = Math.min(3650, Math.max(1, ui.addDays + Number(el.dataset.arg)));
    return render();
  }
  if (action === "save-add") {
    const ids = OBLIGATIONS.filter((item) => ui.addSelected[item.id]).map((item) => item.id);
    store.addMissedDays(ui.addDays, ids);
    return dismiss();
  }
  if (action === "nudge") { store.adjust(id, Number(el.dataset.arg)); return render(); }
  if (action === "set-exact") {
    store.setCount(id, document.getElementById("exact-count").value);
    return render();
  }
  if (action === "dhikr-pack") { store.updateSettings({ dhikrPack: id }); return render(); }
  if (action === "dhikr-tap") { store.dhikrTap(id, Number(el.dataset.arg)); return render(); }
  if (action === "dhikr-reset") { store.dhikrReset(id); return render(); }
  if (action === "dhikr-reset-pack") { store.dhikrResetPack(dhikrPack(id)); return render(); }
  if (action === "dua-cat") { store.updateSettings({ duaCategory: id }); return render(); }
  if (action === "ramadan") {
    if (id === "fast") store.markFast();
    if (id === "undo-fast") store.undoFast();
    if (id === "taraweeh") store.markTaraweeh();
    if (id === "undo-taraweeh") store.undoTaraweeh();
    return render();
  }
  if (action === "zakat-basis") { ui.zakat.basis = id; return render(); }
  if (action === "start-qibla") return startQibla();
  if (action === "theme") {
    store.updateSettings({ theme: id });
    applyTheme();
    return render();
  }
  if (action === "clear-bg") return clearBackground();
  if (action === "export") return exportBackup();
}

function onChange(event) {
  const el = event.target.closest("[data-change]");
  if (!el) return;
  const kind = el.dataset.change;
  if (kind === "madhab") store.updateSettings({ madhab: el.value, madhabManual: true });
  if (kind === "voice") store.updateSettings({ voice: el.value });
  if (kind === "translation") store.updateSettings({ translation: el.value });
  if (kind === "reciter") store.updateSettings({ reciter: el.value });
  if (kind === "reminders") store.updateSettings({ reminders: el.checked });
  if (kind === "ramadan-force") store.setRamadanForce(el.checked);
  if (kind === "add-select") ui.addSelected[el.dataset.id] = el.checked;
  if (kind === "missed") {
    const key = el.dataset.day;
    const selected = new Set(store.missedOn(key));
    if (el.checked) selected.add(el.dataset.id);
    else selected.delete(el.dataset.id);
    store.setMissed(key, [...selected]);
  }
  if (kind === "background") return setBackground(el.files?.[0]);
  if (kind === "import") return importBackup(el.files?.[0]);
  if (kind !== "background" && kind !== "import") render();
}

function onInput(event) {
  const el = event.target.closest("[data-input]");
  if (!el) return;
  if (el.dataset.input === "city") {
    ui.cityQuery = el.value;
    const box = document.getElementById("city-results");
    if (box) box.innerHTML = cityResults(ui.cityQuery);
  }
  if (el.dataset.input === "surah") {
    ui.surahQuery = el.value;
    fillSurahs();
  }
  if (el.dataset.input === "zakat") {
    ui.zakat[el.dataset.id] = el.value;
    const result = zakatMath();
    const due = document.getElementById("zakat-due");
    const wealth = document.getElementById("zakat-wealth");
    if (due) due.textContent = money(result.due);
    if (wealth) wealth.textContent = money(result.zakatable);
  }
  if (el.dataset.input === "dim") {
    const dimming = Number(el.value);
    store.updateSettings({ dimming });
    document.getElementById("bg-dim").style.opacity = bgUrl ? String(dimming) : "0";
  }
}

function zakatMath() {
  const num = (key) => Number(ui.zakat[key]) || 0;
  const assets = num("cash") + num("gold") + num("silver") + num("investments") + num("business") + num("receivables");
  const zakatable = Math.max(0, assets - num("debts"));
  const islamic = ui.zakat.basis !== "gregorian";
  return { zakatable, due: zakatable * (islamic ? 0.025 : 0.02577), rateLabel: islamic ? "2.5%" : "2.577%" };
}

function money(value) {
  return value.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function refreshGps() {
  if (!navigator.geolocation) {
    ui.geoError = "Location is unavailable in this browser.";
    return;
  }
  navigator.geolocation.getCurrentPosition((pos) => {
    store.updateSettings({ lat: pos.coords.latitude, lon: pos.coords.longitude });
    ui.geoError = "";
    resolvePlace(pos.coords.latitude, pos.coords.longitude);
    refreshOfficialTimes(store.settings).then(() => softRefresh()).catch(() => {});
    softRefresh();
  }, (error) => {
    ui.geoError = error.code === 1 ? "Location permission is off. Choose a city instead." : "Could not read your location.";
    softRefresh();
  }, { enableHighAccuracy: false, maximumAge: 300000, timeout: 12000 });
}

async function resolvePlace(lat, lon) {
  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}`, {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return;
    const data = await response.json();
    const address = data.address || {};
    const name = address.city || address.town || address.village || address.suburb || address.state;
    const code = countryCode(address.country_code || address.country);
    const authority = prayerAuthority(code);
    const partial = {};
    if (name) partial.placeName = name;
    if (address.country) partial.country = address.country;
    if (code) {
      partial.countryCode = code;
      partial.method = authority.method;
      if (!store.settings.madhabManual) partial.madhab = authority.madhab;
    }
    if (Object.keys(partial).length) store.updateSettings(partial);
    await refreshOfficialTimes(store.settings);
    softRefresh();
  } catch {
    /* Coordinates still calculate prayer times. */
  }
}

function softRefresh() {
  const name = parseHash().name;
  if (name === "qibla" && (qiblaActive || qiblaStarting)) return;
  if (["home", "athan", "mosque", "qibla"].includes(name)) render();
}

function playAthan() {
  ayahQueue = [];
  const voice = VOICES.find((item) => item.id === store.settings.voice) || VOICES[3];
  playAudio(`./audio/athan_${voice.id}.m4a`, voice.title);
}

function canPlayOpus() {
  const probe = document.createElement("audio");
  return Boolean(probe.canPlayType('audio/ogg; codecs="opus"') || probe.canPlayType("audio/opus"));
}

function usesVerseAudio(verse) {
  if (!verse.audio) return false;
  return !String(verse.audio).includes("cdn.mualim.app") || canPlayOpus();
}

function clipWords(verse, useVerseAudio) {
  if (useVerseAudio) return verse.words || [];
  if (verse.surahWords?.length) return verse.surahWords;
  const offset = verse.audioStart || 0;
  return (verse.words || []).map((word) => ({
    ...word,
    start: (word.start || 0) + offset,
    end: (word.end || 0) + offset,
  }));
}

function verseClip(verse, wordIndex = 0) {
  const useVerseAudio = usesVerseAudio(verse);
  const words = clipWords(verse, useVerseAudio);
  const word = words.find((item) => item.i === wordIndex);
  const startMs = word ? word.start : (useVerseAudio ? 0 : (verse.audioStart || 0));
  const endMs = useVerseAudio ? (verse.duration || words[words.length - 1]?.end || 0) : (verse.audioEnd || words[words.length - 1]?.end || 0);
  return {
    url: useVerseAudio ? verse.audio : (verse.audioFallback || verse.audio),
    fallbackUrl: useVerseAudio ? (verse.audioFallback || "") : "",
    fallbackWords: useVerseAudio ? clipWords(verse, false) : [],
    fallbackStart: useVerseAudio ? (verse.audioStart || 0) : 0,
    fallbackEnd: useVerseAudio ? (verse.audioEnd || 0) : 0,
    label: word ? `Ayah ${verse.n} · word ${word.i}` : `Ayah ${verse.n}`,
    verse: verse.n,
    words,
    startMs,
    endMs,
    wordIndex,
  };
}

function playAyahFrom(index, wordIndex = 0, throughSurah = true) {
  const start = index < 0 ? 0 : index;
  const verses = throughSurah ? currentVerses.slice(start) : currentVerses.slice(start, start + 1);
  ayahQueue = verses.filter((verse) => verse.audio || verse.audioFallback).map((verse, offset) => (
    verseClip(verse, offset === 0 ? wordIndex : 0)
  ));
  const next = ayahQueue.shift();
  if (next) playClip(next);
}

function playWord(ayah, wordIndex) {
  const index = currentVerses.findIndex((verse) => verse.n === ayah);
  if (index < 0) return;
  playAyahFrom(index, wordIndex, false);
}

function safeAudioUrl(url) {
  try {
    const parsed = new URL(url, location.href);
    if (parsed.origin === location.origin && parsed.pathname.includes("/audio/") && parsed.pathname.endsWith(".m4a")) return parsed.href;
    if (parsed.protocol === "https:" && (parsed.hostname === "verses.quran.com" || parsed.hostname === "audio.qurancdn.com")) return parsed.href;
    if (parsed.protocol === "https:" && parsed.hostname === "cdn.mualim.app" && parsed.pathname.startsWith("/alaa-aql-murattal/") && parsed.pathname.endsWith(".opus")) return parsed.href;
    if (parsed.protocol === "https:" && parsed.hostname === "media.way2quran.com" && parsed.pathname.startsWith("/alaa-aql/") && parsed.pathname.endsWith(".mp3")) return parsed.href;
  } catch {
    /* Ignore unexpected audio locations. */
  }
  return "";
}

let playClipState = null;
let highlightFrame = 0;

function clearWordHighlight() {
  document.querySelectorAll(".ayah-word.on").forEach((el) => el.classList.remove("on"));
}

function highlightWord(verseNo, wordIndex) {
  const current = document.querySelector(`.ayah-word.on`);
  if (current && current.dataset.ayah === String(verseNo) && current.dataset.word === String(wordIndex)) return;
  clearWordHighlight();
  const word = document.querySelector(`.ayah-word[data-ayah="${verseNo}"][data-word="${wordIndex}"]`);
  if (!word) return;
  word.classList.add("on");
  const rect = word.getBoundingClientRect();
  if (rect.top < 72 || rect.bottom > window.innerHeight - 96) word.scrollIntoView({ block: "center" });
}

function wordAtTime(words, ms) {
  if (!words?.length) return null;
  const exact = words.filter((item) => item.end > item.start && ms >= item.start && ms < item.end);
  if (exact.length) return exact[exact.length - 1];
  let current = null;
  for (const item of words) {
    if (item.start && ms >= item.start) current = item;
  }
  return current;
}

function stopHighlightLoop() {
  if (highlightFrame) cancelAnimationFrame(highlightFrame);
  highlightFrame = 0;
}

function syncPlaybackHighlight() {
  if (!playClipState || audio.paused) return;
  const ms = audio.currentTime * 1000;
  if (playClipState.endMs && ms >= playClipState.endMs - 40) {
    audio.pause();
    finishPlayback();
    return;
  }
  const word = wordAtTime(playClipState.words, ms);
  if (word) highlightWord(playClipState.verse, word.i);
}

function runHighlightLoop() {
  highlightFrame = 0;
  syncPlaybackHighlight();
  if (playClipState && !audio.paused) highlightFrame = requestAnimationFrame(runHighlightLoop);
}

function startHighlightLoop() {
  stopHighlightLoop();
  highlightFrame = requestAnimationFrame(runHighlightLoop);
}

function finishPlayback() {
  stopHighlightLoop();
  const next = ayahQueue.shift();
  if (next) playClip(next);
  else {
    playClipState = null;
    clearWordHighlight();
    document.getElementById("now-playing").hidden = true;
  }
}

function playClip(clip) {
  playAudio(clip.url, clip.label, clip);
}

function playAudio(url, label, clip = null) {
  const safe = safeAudioUrl(url);
  if (!safe) return;
  playClipState = clip;
  audio.volume = 1;
  const bar = document.getElementById("now-playing");
  document.getElementById("now-playing-label").textContent = label;
  let started = false;
  const startPlayback = () => {
    if (started) return;
    started = true;
    if (clip?.startMs) {
      try {
        audio.currentTime = clip.startMs / 1000;
      } catch {
        /* Some browsers reject seeks before the media is ready. */
      }
    } else if (audio.currentTime) {
      try {
        audio.currentTime = 0;
      } catch {
        /* Ignore failed resets. */
      }
    }
    audio.play().then(() => {
      bar.hidden = false;
      startHighlightLoop();
    }).catch(() => {
      if (clip?.fallbackUrl) {
        const fallbackWord = (clip.fallbackWords || []).find((item) => item.i === clip.wordIndex);
        playClip({
          ...clip,
          url: clip.fallbackUrl,
          fallbackUrl: "",
          words: clip.fallbackWords || [],
          startMs: fallbackWord ? fallbackWord.start : (clip.fallbackStart || 0),
          endMs: clip.fallbackEnd || clip.endMs,
        });
        return;
      }
      bar.hidden = true;
      ayahQueue = [];
      playClipState = null;
      stopHighlightLoop();
      clearWordHighlight();
    });
  };
  if (audio.src !== safe) {
    audio.addEventListener("loadedmetadata", startPlayback, { once: true });
    audio.src = safe;
    audio.load();
  } else if (audio.readyState >= 1) {
    startPlayback();
  } else {
    audio.addEventListener("loadedmetadata", startPlayback, { once: true });
    audio.load();
  }
}

function maybeFireAthan() {
  if (!store.settings.reminders) return;
  const schedule = prayerSchedule(store.settings);
  if (!schedule) return;
  for (const entry of schedule.entries) {
    if (entry.isSunrise) continue;
    const delta = entry.time.getTime() - Date.now();
    if (delta <= 1500 && delta >= -20000) {
      const key = `${entry.id}-${entry.time.toISOString()}`;
      if (firedKey === key) continue;
      firedKey = key;
      playAthan();
      if (Notification.permission === "granted") {
        new Notification(`${entry.name} athan`, { body: formatTime(entry.time, schedule.place?.timeZone), icon: "./icons/icon-192.png" });
      }
    }
  }
}

function qiblaHelp(message) {
  const help = document.getElementById("qibla-help");
  if (help) help.textContent = message;
}

function applyQiblaHeading(heading, qibla) {
  const needle = document.getElementById("qibla-needle");
  const readout = document.getElementById("qibla-readout");
  const turn = (qibla - heading + 360) % 360;
  if (needle) needle.style.transform = `rotate(${turn}deg)`;
  if (readout) readout.textContent = turn < 8 || turn > 352 ? "Facing qiblah" : `Turn ${Math.round(Math.min(turn, 360 - turn))}°`;
}

async function startQiblaCamera(session) {
  const video = document.getElementById("qibla-video");
  if (!video) throw new Error("Camera preview is unavailable.");
  const stream = await openRearCamera();
  if (session !== qiblaSession) {
    stream.getTracks().forEach((track) => track.stop());
    throw new Error("Camera preview is unavailable.");
  }
  qiblaStream = stream;
  video.setAttribute("playsinline", "");
  video.setAttribute("webkit-playsinline", "");
  video.muted = true;
  video.playsInline = true;
  video.srcObject = qiblaStream;
  try {
    await video.play();
  } catch {
    /* Some Android browsers reject play() even after the stream is attached. */
  }
}

async function startQibla() {
  const schedule = prayerSchedule(store.settings);
  if (!schedule) return;
  cleanupQibla();
  const session = qiblaSession;
  qiblaStarting = true;
  const holdMessage = "Hold this device up and turn until the gold arrow points up. If the arrow drifts, move it in a figure-8.";
  const calibrateMessage = "Compass needs calibration. Move this device in a figure-8, away from metal and magnets.";
  try {
    if (typeof DeviceOrientationEvent === "undefined" && !("AbsoluteOrientationSensor" in window)) {
      throw new Error("Compass is unavailable on this device or browser.");
    }
    const permissionPromise = requestCompassPermission();
    let cameraNote = "";
    const cameraPromise = startQiblaCamera(session).catch((error) => {
      cameraNote = `${cameraErrorMessage(error)} Compass still works: turn until the gold arrow points up.`;
    });
    await permissionPromise;
    qiblaActive = true;
    qiblaStarting = false;
    qiblaGotHeading = false;
    qiblaCompass = startQiblaCompass((heading) => {
      qiblaGotHeading = true;
      applyQiblaHeading(heading, schedule.qibla);
      if (qiblaWatchTimer) {
        window.clearTimeout(qiblaWatchTimer);
        qiblaWatchTimer = 0;
      }
      qiblaHelp(cameraNote || holdMessage);
    }, {
      onUncalibrated() {
        if (!qiblaGotHeading) qiblaHelp(calibrateMessage);
      },
    });
    await cameraPromise;
    const button = document.getElementById("start-qibla");
    if (button) button.hidden = true;
    if (cameraNote) qiblaHelp(cameraNote);
    else if (!qiblaGotHeading) qiblaHelp(holdMessage);
    qiblaWatchTimer = window.setTimeout(() => {
      if (qiblaGotHeading) return;
      qiblaHelp(calibrateMessage);
      const readout = document.getElementById("qibla-readout");
      if (readout) readout.textContent = `${Math.round(schedule.qibla)}° from north`;
    }, 6000);
  } catch (error) {
    cleanupQibla();
    qiblaHelp(error.message || "Camera or compass is unavailable.");
  }
}

function cleanupQibla() {
  qiblaSession += 1;
  qiblaActive = false;
  qiblaStarting = false;
  if (qiblaStream) {
    qiblaStream.getTracks().forEach((track) => track.stop());
    qiblaStream = null;
  }
  const video = document.getElementById("qibla-video");
  if (video) video.srcObject = null;
  if (qiblaCompass) {
    qiblaCompass.stop();
    qiblaCompass = null;
  }
  if (qiblaWatchTimer) {
    window.clearTimeout(qiblaWatchTimer);
    qiblaWatchTimer = 0;
  }
  qiblaGotHeading = false;
}

function openBgDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("qada-bg", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("files");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function resolvedTheme() {
  const theme = store.settings.theme || "system";
  if (theme === "light" || theme === "dark") return theme;
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme() {
  const theme = store.settings.theme || "system";
  document.documentElement.dataset.theme = theme;
  const dark = resolvedTheme() === "dark";
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    meta.content = dark ? "#000000" : "#ffffff";
    meta.removeAttribute("media");
  }
}

async function applyBackground() {
  const db = await openBgDb();
  const blob = await new Promise((resolve) => {
    const tx = db.transaction("files", "readonly");
    const request = tx.objectStore("files").get("image");
    request.onsuccess = () => resolve(request.result || null);
  });
  const bg = document.getElementById("bg");
  const dim = document.getElementById("bg-dim");
  if (bgUrl) URL.revokeObjectURL(bgUrl);
  if (blob) {
    bgUrl = URL.createObjectURL(blob);
    bg.style.backgroundImage = `url("${bgUrl}")`;
    dim.style.opacity = String(store.settings.dimming ?? 0.45);
  } else {
    bgUrl = "";
    bg.style.backgroundImage = "";
    dim.style.opacity = "0";
  }
}

async function setBackground(file) {
  if (!file) return;
  const allowed = new Set(["image/jpeg", "image/png", "image/webp"]);
  if (!allowed.has(file.type) || file.size > 8 * 1024 * 1024) {
    alert("Choose a JPG, PNG, or WebP photo under 8 MB.");
    return;
  }
  const db = await openBgDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction("files", "readwrite");
    tx.objectStore("files").put(file, "image");
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
  await applyBackground();
}

async function clearBackground() {
  const db = await openBgDb();
  await new Promise((resolve) => {
    const tx = db.transaction("files", "readwrite");
    tx.objectStore("files").delete("image");
    tx.oncomplete = resolve;
  });
  await applyBackground();
}

function exportBackup() {
  const blob = new Blob([JSON.stringify(store.exportData(), null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "qada-backup.json";
  link.click();
  URL.revokeObjectURL(link.href);
  ui.menu = false;
  render();
}

async function importBackup(file) {
  if (!file) return;
  if (file.size > 1024 * 1024) {
    alert("That backup file is too large.");
    return;
  }
  try {
    store.importData(JSON.parse(await file.text()));
    ui.menu = false;
    render();
  } catch (error) {
    alert(error.message || "Could not import that backup.");
  }
}

function firstWeekday() {
  try {
    const first = new Intl.Locale(navigator.language).weekInfo?.firstDay;
    if (first) return first === 7 ? 0 : first;
  } catch { /* fall through */ }
  return 0;
}

function weekdayLabels(start) {
  const fmt = new Intl.DateTimeFormat(undefined, { weekday: "narrow" });
  const labels = [];
  for (let i = 0; i < 7; i += 1) labels.push(fmt.format(new Date(2024, 0, 7 + ((start + i) % 7))));
  return labels;
}

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function keyToDate(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function tick() {
  let stale = false;
  document.querySelectorAll("[data-countdown]").forEach((el) => {
    const remain = Number(el.dataset.countdown) - Date.now();
    el.textContent = formatRemain(remain);
    if (remain < -1000) stale = true;
  });
  if (stale && Date.now() - lastAutoRender > 5000 && !(parseHash().name === "qibla" && (qiblaActive || qiblaStarting))) {
    lastAutoRender = Date.now();
    render();
  }
  maybeFireAthan();
}

function lockViewport() {
  const block = (event) => event.preventDefault();
  document.addEventListener("gesturestart", block, { passive: false });
  document.addEventListener("gesturechange", block, { passive: false });
  document.addEventListener("gestureend", block, { passive: false });
  document.addEventListener("touchmove", (event) => {
    if (event.touches.length > 1) event.preventDefault();
  }, { passive: false });
}

async function boot() {
  startInstallAssistant();
  lockViewport();
  if (!location.hash) history.replaceState({ qada: true }, "", "#/");
  app.addEventListener("click", onClick);
  app.addEventListener("change", onChange);
  app.addEventListener("input", onInput);
  window.addEventListener("hashchange", () => {
    ui.menu = false;
    render();
  });
  document.getElementById("stop-athan").addEventListener("click", () => {
    ayahQueue = [];
    playClipState = null;
    stopHighlightLoop();
    clearWordHighlight();
    audio.pause();
    document.getElementById("now-playing").hidden = true;
  });
  audio.addEventListener("ended", () => finishPlayback());
  audio.addEventListener("playing", () => startHighlightLoop());
  audio.addEventListener("pause", () => stopHighlightLoop());
  audio.addEventListener("timeupdate", () => {
    if (!playClipState || audio.paused) return;
    syncPlaybackHighlight();
  });
  audio.addEventListener("error", () => {
    if (!playClipState?.fallbackUrl) return;
    const clip = playClipState;
    const fallbackWord = (clip.fallbackWords || []).find((item) => item.i === clip.wordIndex);
    playClip({
      ...clip,
      url: clip.fallbackUrl,
      fallbackUrl: "",
      words: clip.fallbackWords || [],
      startMs: fallbackWord ? fallbackWord.start : (clip.fallbackStart || 0),
      endMs: clip.fallbackEnd || clip.endMs,
    });
  });
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});
  applyTheme();
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if ((store.settings.theme || "system") === "system") applyTheme();
  });
  await applyBackground();
  render();
  if (store.settings.source === "gps") refreshGps();
  else refreshOfficialTimes(store.settings).then(() => softRefresh()).catch(() => {});
  setInterval(tick, 1000);
}

boot().catch((error) => {
  app.innerHTML = `<p class="boot">${esc(error.message)}</p>`;
});
