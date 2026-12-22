const LANG = { english: 20, malay: 39, japanese: 218, tamil: 50, mandarin: 56 };
const memory = new Map();

export async function surahList() {
  return load("qada.quran.chapters.v3", async () => {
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
}

export async function surahText(number, lang) {
  const language = LANG[lang] ? lang : "english";
  return load(`qada.quran.surah.${number}.${language}.v3`, () => loadSurah(number, LANG[language]));
}

const TAJWEED = new Set([
  "ham_wasl",
  "laam_shamsiyah",
  "slnt",
  "madda_normal",
  "madda_permissible",
  "madda_necessary",
  "madda_obligatory",
  "qalaqah",
  "ghunnah",
  "ikhafa",
  "ikhafa_shafawi",
  "idgham_ghunnah",
  "idgham_wo_ghunnah",
  "idgham_shafawi",
  "idgham_mutajanisayn",
  "idgham_mutaqaribayn",
  "iqlab",
]);

export function tajweedHtml(value) {
  const source = String(value ?? "").replace(/<span\s+class=["']?end["']?>[\s\S]*?<\/span>/gi, "");
  const pattern = /<tajweed\s+class=["']?([a-z0-9_]+)["']?\s*>|<\/tajweed>/gi;
  let html = "";
  let last = 0;
  const open = [];
  for (const match of source.matchAll(pattern)) {
    html += escapeText(source.slice(last, match.index));
    if (match[0].startsWith("</")) {
      if (open.length) {
        open.pop();
        html += "</span>";
      }
    } else if (TAJWEED.has(match[1])) {
      open.push(match[1]);
      html += `<span class="tj ${match[1]}">`;
    }
    last = match.index + match[0].length;
  }
  html += escapeText(source.slice(last));
  while (open.length) {
    open.pop();
    html += "</span>";
  }
  return html;
}

function escapeText(value) {
  return value.replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));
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
    audioByVerse.set(verseNo, file.url.startsWith("http") ? file.url : `https://verses.quran.com/${file.url}`);
  }
  return (text.verses || []).map((verse) => ({
    n: verse.verse_number,
    ar: verse.text_uthmani_tajweed || verse.text_uthmani || "",
    tr: stripHtml(verse.translations?.[0]?.text || ""),
    audio: audioByVerse.get(verse.verse_number) || "",
  }));
}

async function quranFetch(path) {
  const response = await fetch(`https://api.quran.com/api/v4${path}`, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error("Could not reach Quran.com. Connect to the internet and try again.");
  return response.json();
}

function stripHtml(value) {
  return String(value)
    .replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

async function load(key, loader) {
  if (memory.has(key)) return memory.get(key);
  const cached = readCache(key);
  if (cached) {
    memory.set(key, cached);
    return cached;
  }
  const data = await loader();
  if (!Array.isArray(data)) throw new Error("Could not read this surah.");
  memory.set(key, data);
  writeCache(key, data);
  return data;
}

function readCache(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCache(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Opened surahs stay in memory for this visit when storage is full. */
  }
}
