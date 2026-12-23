const LANG = { english: 20, malay: 39, japanese: 218, tamil: 50, mandarin: 56 };
const memory = new Map();
const packs = new Map();

export async function surahList() {
  return load("chapters", async () => {
    try {
      return await readPack("chapters");
    } catch {
      const data = await quranFetch("/chapters?language=en");
      return (data.chapters || []).map((chapter) => ({
        surahNo: chapter.id,
        name: chapter.name_simple,
        nameAr: chapter.name_arabic,
        meaning: chapter.translated_name?.name || "",
        type: chapter.revelation_place === "madinah" ? "Madinah" : "Makkah",
        verseCount: chapter.verses_count,
      }));
    }
  });
}

export async function surahText(number, lang) {
  const language = LANG[lang] ? lang : "english";
  return load(`surah.${number}.${language}`, async () => {
    if (navigator.onLine) {
      try {
        const remote = await Promise.race([
          loadRemoteSurah(number, LANG[language]),
          new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 4000)),
        ]);
        if (remote.length) return remote;
      } catch {
        /* Use the bundled Quran when Quran.com cannot be reached. */
      }
    }
    return loadLocalSurah(number, language);
  });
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

async function loadLocalSurah(number, language) {
  const [arabic, translation] = await Promise.all([
    readPack("arabic"),
    readPack(language),
  ]);
  const ayat = arabic[String(number)] || [];
  const lines = translation[String(number)] || [];
  if (!ayat.length) throw new Error("Could not read this surah.");
  return ayat.map((ar, index) => ({
    n: index + 1,
    ar,
    tr: lines[index] || "",
    audio: "",
  }));
}

async function loadRemoteSurah(number, resource) {
  const [text, audio] = await Promise.all([
    quranFetch(`/verses/by_chapter/${number}?words=false&translations=${resource}&fields=text_uthmani_tajweed&per_page=300`),
    quranFetch(`/recitations/7/by_chapter/${number}?per_page=300`).catch(() => ({ audio_files: [] })),
  ]);
  const audioByVerse = new Map();
  for (const file of audio.audio_files || []) {
    const verseNo = Number(String(file.verse_key || "").split(":")[1]);
    if (!verseNo || !file.url) continue;
    const audioUrl = file.url.startsWith("http") ? file.url : `https://verses.quran.com/${file.url}`;
    try {
      const parsed = new URL(audioUrl);
      if (parsed.protocol === "https:" && (parsed.hostname === "verses.quran.com" || parsed.hostname === "audio.qurancdn.com")) {
        audioByVerse.set(verseNo, parsed.href);
      }
    } catch {
      /* Skip unexpected audio locations. */
    }
  }
  return (text.verses || []).map((verse) => ({
    n: verse.verse_number,
    ar: verse.text_uthmani_tajweed || verse.text_uthmani || "",
    tr: stripHtml(verse.translations?.[0]?.text || ""),
    audio: audioByVerse.get(verse.verse_number) || "",
  }));
}

async function readPack(name) {
  if (packs.has(name)) return packs.get(name);
  const response = await fetch(`./data/offline/${name}.json`);
  if (!response.ok) throw new Error("Could not read the saved Quran.");
  const data = await response.json();
  packs.set(name, data);
  return data;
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
  const data = await loader();
  if (!Array.isArray(data)) throw new Error("Could not read this surah.");
  memory.set(key, data);
  return data;
}
