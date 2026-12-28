import { HIJRI_MONTHS, HIJRI_MONTHS_AR, ISLAMIC_EVENTS } from "./catalog.js?v=10";

export function hijriParts(date = new Date()) {
  const fmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
  });
  const parts = Object.fromEntries(fmt.formatToParts(date).map((part) => [part.type, part.value]));
  return {
    day: Number(parts.day),
    month: Number(parts.month),
    year: Number(parts.year),
  };
}

export function formatHijri(date = new Date()) {
  const parts = hijriParts(date);
  return `${parts.day} ${HIJRI_MONTHS[parts.month - 1] || ""} ${parts.year} AH`;
}

export function formatHijriArabic(date = new Date()) {
  const parts = hijriParts(date);
  return `${parts.day} ${HIJRI_MONTHS_AR[parts.month - 1] || ""} ${parts.year} هـ`;
}

export function formatGregorian(date = new Date()) {
  return new Intl.DateTimeFormat("en", { day: "numeric", month: "long", year: "numeric" }).format(date);
}

export function isRamadan(date = new Date()) {
  return hijriParts(date).month === 9;
}

export function hijriToDate(year, month, day) {
  const approxDays = Math.round((year - 1) * 354.366 + (month - 1) * 29.5306 + (day - 1));
  const anchor = new Date(Date.UTC(622, 6, 19) + approxDays * 86400000);
  const cursor = new Date(anchor.getUTCFullYear(), anchor.getUTCMonth(), anchor.getUTCDate());
  for (let offset = -6; offset <= 6; offset += 1) {
    const candidate = new Date(cursor);
    candidate.setDate(cursor.getDate() + offset);
    const parts = hijriParts(candidate);
    if (parts.year === year && parts.month === month && parts.day === day) return candidate;
  }
  return cursor;
}

export function upcomingEvents(limit = 6) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const year = hijriParts(today).year;
  const items = [];
  for (const hijriYear of [year, year + 1]) {
    for (const event of ISLAMIC_EVENTS) {
      const date = hijriToDate(hijriYear, event.month, event.day);
      date.setHours(0, 0, 0, 0);
      if (date >= today) items.push({ ...event, date, year: hijriYear });
    }
  }
  return items.sort((a, b) => a.date - b.date).slice(0, limit);
}
