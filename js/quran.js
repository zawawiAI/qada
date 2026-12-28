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

export async function surahText(number, lang, reciter = "alafasy") {
  const language = LANG[lang] ? lang : "english";
  const voice = reciter === "alaa" ? "alaa" : "alafasy";
  return load(`surah.${number}.${language}.${voice}`, async () => {
    if (navigator.onLine) {
      try {
        const remote = await Promise.race([
          loadRemoteSurah(number, LANG[language], voice),
          new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 8000)),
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
  "madda_obligatory_monfasel",
  "madda_obligatory_mottasel",
  "custom",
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
  const pattern = /<(?:tajweed|rule)\s+class=["']?([a-z0-9_]+)["']?\s*>|<\/(?:tajweed|rule)>/gi;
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
  return html.replace(/&lt;\/?(?:tajweed|rule)\b[\s\S]*?&gt;/gi, "");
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
    words: [],
  }));
}

function pad3(value) {
  return String(value).padStart(3, "0");
}

function alaaVerseAudio(surah, ayah) {
  const surahNo = pad3(surah);
  return `https://cdn.mualim.app/alaa-aql-murattal/${surahNo}/${surahNo}${pad3(ayah)}.opus`;
}

function alaaSurahAudio(surah) {
  return `https://media.way2quran.com/alaa-aql/hafs-an-asim/${pad3(surah)}.mp3`;
}

function safeHttps(url, hosts) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "https:" && hosts.includes(parsed.hostname)) return parsed.href;
  } catch {
    /* Skip unexpected locations. */
  }
  return "";
}

async function fetchJson(url) {
  const response = await fetch(url, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error("Could not load recitation timings.");
  return response.json();
}

function wordsFromTiming(verse) {
  return (verse?.words || [])
    .filter((word) => Number(word.wordIndex) > 0 && word.text)
    .map((word) => ({
      i: Number(word.wordIndex),
      text: String(word.text),
      start: Math.max(0, Number(word.startTime) || 0),
      end: Math.max(0, Number(word.endTime) || 0),
    }));
}

async function loadAlaaTimings(number) {
  const folder = encodeURIComponent("Alaa Aql (Murattal)");
  const surah = pad3(number);
  const base = `https://huggingface.co/datasets/zaibihassan/Quranic-Recitation-Data/resolve/main/${folder}`;
  const [versePack, surahPack] = await Promise.all([
    fetchJson(`${base}/Verses/${surah}/${surah}.json`).catch(() => null),
    fetchJson(`${base}/Full%20Surah/${surah}/${surah}.json`).catch(() => null),
  ]);
  const verses = new Map();
  for (const verse of versePack?.verses || []) {
    verses.set(Number(verse.verseId), {
      words: wordsFromTiming(verse),
      duration: Math.max(0, Number(verse.duration_ms) || 0),
    });
  }
  const surahVerses = new Map();
  for (const verse of surahPack?.verses || []) {
    const words = wordsFromTiming(verse);
    surahVerses.set(Number(verse.verseId), {
      words,
      start: words[0]?.start || 0,
      end: words[words.length - 1]?.end || 0,
    });
  }
  return { verses, surahVerses };
}

function apiWordsFromVerse(verse) {
  return (verse.words || [])
    .filter((word) => word.char_type_name === "word" && (word.text_uthmani || word.text_uthmani_tajweed))
    .map((word) => ({
      i: Number(word.position),
      text: word.text_uthmani || "",
      tajweed: word.text_uthmani_tajweed || "",
      start: 0,
      end: 0,
    }));
}

function applyAyahSegments(words, segments) {
  const next = words.map((word) => ({ ...word }));
  for (const segment of segments || []) {
    const from = Number(segment?.[0]);
    const to = Number(segment?.[1]);
    const start = Math.max(0, Number(segment?.[2]) || 0);
    const end = Math.max(start, Number(segment?.[3]) || 0);
    if (!Number.isFinite(from) || !Number.isFinite(to)) continue;
    for (const word of next) {
      if (word.i > from && word.i <= to) {
        word.start = start;
        word.end = end;
      }
    }
  }
  return next;
}

async function loadRemoteSurah(number, resource, reciter) {
  const wantsAlaa = reciter === "alaa";
  const [text, audio, timings] = await Promise.all([
    quranFetch(`/verses/by_chapter/${number}?words=true&translations=${resource}&fields=text_uthmani_tajweed&word_fields=text_uthmani,text_uthmani_tajweed&per_page=300`),
    wantsAlaa ? Promise.resolve({ audio_files: [] }) : quranFetch(`/recitations/7/by_chapter/${number}?fields=segments,duration&per_page=300`).catch(() => ({ audio_files: [] })),
    wantsAlaa ? loadAlaaTimings(number) : Promise.resolve(null),
  ]);
  const audioByVerse = new Map();
  for (const file of audio.audio_files || []) {
    const verseNo = Number(String(file.verse_key || "").split(":")[1]);
    if (!verseNo || !file.url) continue;
    const audioUrl = file.url.startsWith("http") ? file.url : `https://verses.quran.com/${file.url}`;
    const safe = safeHttps(audioUrl, ["verses.quran.com", "audio.qurancdn.com"]);
    if (safe) audioByVerse.set(verseNo, { url: safe, segments: file.segments || [], duration: Math.max(0, Number(file.duration) || 0) * 1000 });
  }
  const surahMp3 = wantsAlaa ? safeHttps(alaaSurahAudio(number), ["media.way2quran.com"]) : "";
  return (text.verses || []).map((verse) => {
    const verseNo = verse.verse_number;
    const timed = timings?.verses.get(verseNo);
    const surahTimed = timings?.surahVerses.get(verseNo);
    const alafasy = audioByVerse.get(verseNo);
    const apiWords = apiWordsFromVerse(verse);
    const words = wantsAlaa
      ? (timed?.words?.length ? timed.words : apiWords).map((word, index) => ({
        i: apiWords[index]?.i || word.i || index + 1,
        text: apiWords[index]?.text || word.text,
        tajweed: apiWords[index]?.tajweed || "",
        start: Math.max(0, Number(word.start) || 0),
        end: Math.max(0, Number(word.end) || 0),
      }))
      : applyAyahSegments(apiWords, alafasy?.segments);
    return {
      n: verseNo,
      ar: verse.text_uthmani_tajweed || verse.text_uthmani || "",
      tr: stripHtml(verse.translations?.[0]?.text || ""),
      audio: wantsAlaa ? safeHttps(alaaVerseAudio(number, verseNo), ["cdn.mualim.app"]) : (alafasy?.url || ""),
      audioFallback: surahMp3,
      audioStart: surahTimed?.start || 0,
      audioEnd: surahTimed?.end || 0,
      duration: wantsAlaa ? (timed?.duration || 0) : (alafasy?.duration || 0),
      words,
      surahWords: surahTimed?.words || [],
    };
  });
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
