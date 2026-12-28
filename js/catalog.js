export const OBLIGATIONS = [
  { id: "fajr", title: "Fajr", arabic: "الفجر", prayer: true },
  { id: "dhuhr", title: "Dhuhr", arabic: "الظهر", prayer: true },
  { id: "asr", title: "Asr", arabic: "العصر", prayer: true },
  { id: "maghrib", title: "Maghrib", arabic: "المغرب", prayer: true },
  { id: "isha", title: "Isha", arabic: "العشاء", prayer: true },
  { id: "fasting", title: "Fasting", arabic: "الصيام", prayer: false },
];

export const PRAYERS = OBLIGATIONS.filter((item) => item.prayer);

export function obligation(id) {
  return OBLIGATIONS.find((item) => item.id === id);
}

export const CITIES = [
  { id: "kuala-lumpur", name: "Kuala Lumpur", country: "Malaysia", latitude: 3.139, longitude: 101.6869 },
  { id: "johor-bahru", name: "Johor Bahru", country: "Malaysia", latitude: 1.4927, longitude: 103.7414 },
  { id: "penang", name: "George Town", country: "Malaysia", latitude: 5.4141, longitude: 100.3288 },
  { id: "ipoh", name: "Ipoh", country: "Malaysia", latitude: 4.5975, longitude: 101.0901 },
  { id: "kota-kinabalu", name: "Kota Kinabalu", country: "Malaysia", latitude: 5.9804, longitude: 116.0735 },
  { id: "kuching", name: "Kuching", country: "Malaysia", latitude: 1.5533, longitude: 110.3592 },
  { id: "melaka", name: "Melaka", country: "Malaysia", latitude: 2.1896, longitude: 102.2501 },
  { id: "shah-alam", name: "Shah Alam", country: "Malaysia", latitude: 3.0733, longitude: 101.5185 },
  { id: "singapore", name: "Singapore", country: "Singapore", latitude: 1.3521, longitude: 103.8198 },
  { id: "bandar-seri-begawan", name: "Bandar Seri Begawan", country: "Brunei", latitude: 4.9031, longitude: 114.9398 },
  { id: "jakarta", name: "Jakarta", country: "Indonesia", latitude: -6.2088, longitude: 106.8456 },
  { id: "surabaya", name: "Surabaya", country: "Indonesia", latitude: -7.2575, longitude: 112.7521 },
  { id: "bandung", name: "Bandung", country: "Indonesia", latitude: -6.9175, longitude: 107.6191 },
  { id: "medan", name: "Medan", country: "Indonesia", latitude: 3.5952, longitude: 98.6722 },
  { id: "makassar", name: "Makassar", country: "Indonesia", latitude: -5.1477, longitude: 119.4327 },
  { id: "makkah", name: "Makkah", country: "Saudi Arabia", latitude: 21.3891, longitude: 39.8579 },
  { id: "madinah", name: "Madinah", country: "Saudi Arabia", latitude: 24.5247, longitude: 39.5692 },
  { id: "riyadh", name: "Riyadh", country: "Saudi Arabia", latitude: 24.7136, longitude: 46.6753 },
  { id: "jeddah", name: "Jeddah", country: "Saudi Arabia", latitude: 21.4858, longitude: 39.1925 },
  { id: "dubai", name: "Dubai", country: "UAE", latitude: 25.2048, longitude: 55.2708 },
  { id: "abu-dhabi", name: "Abu Dhabi", country: "UAE", latitude: 24.4539, longitude: 54.3773 },
  { id: "doha", name: "Doha", country: "Qatar", latitude: 25.2854, longitude: 51.531 },
  { id: "kuwait-city", name: "Kuwait City", country: "Kuwait", latitude: 29.3759, longitude: 47.9774 },
  { id: "manama", name: "Manama", country: "Bahrain", latitude: 26.2285, longitude: 50.586 },
  { id: "muscat", name: "Muscat", country: "Oman", latitude: 23.588, longitude: 58.3829 },
  { id: "amman", name: "Amman", country: "Jordan", latitude: 31.9454, longitude: 35.9284 },
  { id: "cairo", name: "Cairo", country: "Egypt", latitude: 30.0444, longitude: 31.2357 },
  { id: "istanbul", name: "Istanbul", country: "Turkey", latitude: 41.0082, longitude: 28.9784 },
  { id: "ankara", name: "Ankara", country: "Turkey", latitude: 39.9334, longitude: 32.8597 },
  { id: "karachi", name: "Karachi", country: "Pakistan", latitude: 24.8607, longitude: 67.0011 },
  { id: "lahore", name: "Lahore", country: "Pakistan", latitude: 31.5204, longitude: 74.3587 },
  { id: "islamabad", name: "Islamabad", country: "Pakistan", latitude: 33.6844, longitude: 73.0479 },
  { id: "dhaka", name: "Dhaka", country: "Bangladesh", latitude: 23.8103, longitude: 90.4125 },
  { id: "delhi", name: "New Delhi", country: "India", latitude: 28.6139, longitude: 77.209 },
  { id: "mumbai", name: "Mumbai", country: "India", latitude: 19.076, longitude: 72.8777 },
  { id: "chennai", name: "Chennai", country: "India", latitude: 13.0827, longitude: 80.2707 },
  { id: "colombo", name: "Colombo", country: "Sri Lanka", latitude: 6.9271, longitude: 79.8612 },
  { id: "casablanca", name: "Casablanca", country: "Morocco", latitude: 33.5731, longitude: -7.5898 },
  { id: "algiers", name: "Algiers", country: "Algeria", latitude: 36.7538, longitude: 3.0588 },
  { id: "tunis", name: "Tunis", country: "Tunisia", latitude: 36.8065, longitude: 10.1815 },
  { id: "lagos", name: "Lagos", country: "Nigeria", latitude: 6.5244, longitude: 3.3792 },
  { id: "nairobi", name: "Nairobi", country: "Kenya", latitude: -1.2921, longitude: 36.8219 },
  { id: "cape-town", name: "Cape Town", country: "South Africa", latitude: -33.9249, longitude: 18.4241 },
  { id: "london", name: "London", country: "United Kingdom", latitude: 51.5074, longitude: -0.1278 },
  { id: "paris", name: "Paris", country: "France", latitude: 48.8566, longitude: 2.3522 },
  { id: "berlin", name: "Berlin", country: "Germany", latitude: 52.52, longitude: 13.405 },
  { id: "amsterdam", name: "Amsterdam", country: "Netherlands", latitude: 52.3676, longitude: 4.9041 },
  { id: "brussels", name: "Brussels", country: "Belgium", latitude: 50.8503, longitude: 4.3517 },
  { id: "sarajevo", name: "Sarajevo", country: "Bosnia", latitude: 43.8563, longitude: 18.4131 },
  { id: "new-york", name: "New York", country: "USA", latitude: 40.7128, longitude: -74.006 },
  { id: "los-angeles", name: "Los Angeles", country: "USA", latitude: 34.0522, longitude: -118.2437 },
  { id: "chicago", name: "Chicago", country: "USA", latitude: 41.8781, longitude: -87.6298 },
  { id: "toronto", name: "Toronto", country: "Canada", latitude: 43.6532, longitude: -79.3832 },
  { id: "sydney", name: "Sydney", country: "Australia", latitude: -33.8688, longitude: 151.2093 },
  { id: "melbourne", name: "Melbourne", country: "Australia", latitude: -37.8136, longitude: 144.9631 },
  { id: "perth", name: "Perth", country: "Australia", latitude: -31.9505, longitude: 115.8605 },
  { id: "auckland", name: "Auckland", country: "New Zealand", latitude: -36.8509, longitude: 174.7645 },
  { id: "tokyo", name: "Tokyo", country: "Japan", latitude: 35.6762, longitude: 139.6503 },
  { id: "seoul", name: "Seoul", country: "South Korea", latitude: 37.5665, longitude: 126.978 },
  { id: "hong-kong", name: "Hong Kong", country: "China", latitude: 22.3193, longitude: 114.1694 },
];

export const CITY_TZ = {
  "kuala-lumpur": "Asia/Kuala_Lumpur",
  "johor-bahru": "Asia/Kuala_Lumpur",
  penang: "Asia/Kuala_Lumpur",
  ipoh: "Asia/Kuala_Lumpur",
  "kota-kinabalu": "Asia/Kuching",
  kuching: "Asia/Kuching",
  melaka: "Asia/Kuala_Lumpur",
  "shah-alam": "Asia/Kuala_Lumpur",
  singapore: "Asia/Singapore",
  "bandar-seri-begawan": "Asia/Brunei",
  jakarta: "Asia/Jakarta",
  surabaya: "Asia/Jakarta",
  bandung: "Asia/Jakarta",
  medan: "Asia/Jakarta",
  makassar: "Asia/Makassar",
  makkah: "Asia/Riyadh",
  madinah: "Asia/Riyadh",
  riyadh: "Asia/Riyadh",
  jeddah: "Asia/Riyadh",
  dubai: "Asia/Dubai",
  "abu-dhabi": "Asia/Dubai",
  doha: "Asia/Qatar",
  "kuwait-city": "Asia/Kuwait",
  manama: "Asia/Bahrain",
  muscat: "Asia/Muscat",
  amman: "Asia/Amman",
  cairo: "Africa/Cairo",
  istanbul: "Europe/Istanbul",
  ankara: "Europe/Istanbul",
  karachi: "Asia/Karachi",
  lahore: "Asia/Karachi",
  islamabad: "Asia/Karachi",
  dhaka: "Asia/Dhaka",
  delhi: "Asia/Kolkata",
  mumbai: "Asia/Kolkata",
  chennai: "Asia/Kolkata",
  colombo: "Asia/Colombo",
  casablanca: "Africa/Casablanca",
  algiers: "Africa/Algiers",
  tunis: "Africa/Tunis",
  lagos: "Africa/Lagos",
  nairobi: "Africa/Nairobi",
  "cape-town": "Africa/Johannesburg",
  london: "Europe/London",
  paris: "Europe/Paris",
  berlin: "Europe/Berlin",
  amsterdam: "Europe/Amsterdam",
  brussels: "Europe/Brussels",
  sarajevo: "Europe/Sarajevo",
  "new-york": "America/New_York",
  "los-angeles": "America/Los_Angeles",
  chicago: "America/Chicago",
  toronto: "America/Toronto",
  sydney: "Australia/Sydney",
  melbourne: "Australia/Melbourne",
  perth: "Australia/Perth",
  auckland: "Pacific/Auckland",
  tokyo: "Asia/Tokyo",
  seoul: "Asia/Seoul",
  "hong-kong": "Asia/Hong_Kong",
};

export function city(id) {
  return CITIES.find((item) => item.id === id) || null;
}

export function searchCities(query) {
  const trimmed = query.trim().toLowerCase();
  const sorted = [...CITIES].sort((a, b) => a.name.localeCompare(b.name));
  if (!trimmed) return sorted;
  return sorted.filter((item) => `${item.name} ${item.country}`.toLowerCase().includes(trimmed));
}

export const METHODS = [
  { id: "MuslimWorldLeague", title: "Muslim World League" },
  { id: "Egyptian", title: "Egyptian General Authority of Survey" },
  { id: "Karachi", title: "University of Islamic Sciences, Karachi" },
  { id: "UmmAlQura", title: "Umm al-Qura" },
  { id: "Dubai", title: "Dubai" },
  { id: "MoonsightingCommittee", title: "Moonsighting Committee" },
  { id: "NorthAmerica", title: "ISNA (North America)" },
  { id: "Kuwait", title: "Kuwait" },
  { id: "Qatar", title: "Qatar" },
  { id: "Singapore", title: "MUIS Singapore" },
  { id: "JAKIM", title: "JAKIM" },
  { id: "Kemenag", title: "KEMENAG Indonesia" },
  { id: "Turkey", title: "Diyanet Turkey" },
  { id: "Tehran", title: "Tehran" },
  { id: "France", title: "UOIF France" },
  { id: "Morocco", title: "Morocco" },
  { id: "Tunisia", title: "Tunisia" },
  { id: "Algeria", title: "Algeria" },
  { id: "Jordan", title: "Jordan Awqaf" },
];

const COUNTRY_CODES = {
  malaysia: "MY",
  singapore: "SG",
  brunei: "BN",
  indonesia: "ID",
  "saudi arabia": "SA",
  uae: "AE",
  "united arab emirates": "AE",
  qatar: "QA",
  kuwait: "KW",
  bahrain: "BH",
  oman: "OM",
  jordan: "JO",
  egypt: "EG",
  turkey: "TR",
  pakistan: "PK",
  bangladesh: "BD",
  india: "IN",
  "sri lanka": "LK",
  morocco: "MA",
  algeria: "DZ",
  tunisia: "TN",
  nigeria: "NG",
  kenya: "KE",
  "south africa": "ZA",
  "united kingdom": "GB",
  uk: "GB",
  france: "FR",
  germany: "DE",
  netherlands: "NL",
  belgium: "BE",
  bosnia: "BA",
  "bosnia and herzegovina": "BA",
  usa: "US",
  "united states": "US",
  canada: "CA",
  australia: "AU",
  "new zealand": "NZ",
  japan: "JP",
  "south korea": "KR",
  china: "CN",
  iran: "IR",
};

const COUNTRY_PRAYER = {
  MY: { method: "JAKIM", authority: "JAKIM", madhab: "Shafi", timeZone: "Asia/Kuala_Lumpur" },
  BN: { method: "JAKIM", authority: "Brunei", madhab: "Shafi", timeZone: "Asia/Brunei" },
  SG: { method: "Singapore", authority: "MUIS Singapore", madhab: "Shafi", timeZone: "Asia/Singapore" },
  ID: { method: "Kemenag", authority: "KEMENAG Indonesia", madhab: "Shafi", timeZone: "Asia/Jakarta" },
  SA: { method: "UmmAlQura", authority: "Umm al-Qura", madhab: "Shafi", timeZone: "Asia/Riyadh" },
  AE: { method: "Dubai", authority: "UAE prayer times", madhab: "Shafi", timeZone: "Asia/Dubai" },
  QA: { method: "Qatar", authority: "Qatar", madhab: "Shafi", timeZone: "Asia/Qatar" },
  KW: { method: "Kuwait", authority: "Kuwait", madhab: "Shafi", timeZone: "Asia/Kuwait" },
  BH: { method: "UmmAlQura", authority: "Umm al-Qura", madhab: "Shafi", timeZone: "Asia/Bahrain" },
  OM: { method: "UmmAlQura", authority: "Umm al-Qura", madhab: "Shafi", timeZone: "Asia/Muscat" },
  JO: { method: "Jordan", authority: "Jordan Awqaf", madhab: "Shafi", timeZone: "Asia/Amman" },
  EG: { method: "Egyptian", authority: "Egyptian General Authority of Survey", madhab: "Shafi", timeZone: "Africa/Cairo" },
  TR: { method: "Turkey", authority: "Diyanet Turkey", madhab: "Hanafi", timeZone: "Europe/Istanbul" },
  PK: { method: "Karachi", authority: "University of Islamic Sciences, Karachi", madhab: "Hanafi", timeZone: "Asia/Karachi" },
  BD: { method: "Karachi", authority: "University of Islamic Sciences, Karachi", madhab: "Hanafi", timeZone: "Asia/Dhaka" },
  IN: { method: "Karachi", authority: "University of Islamic Sciences, Karachi", madhab: "Hanafi", timeZone: "Asia/Kolkata" },
  LK: { method: "Karachi", authority: "University of Islamic Sciences, Karachi", madhab: "Shafi", timeZone: "Asia/Colombo" },
  MA: { method: "Morocco", authority: "Morocco", madhab: "Shafi", timeZone: "Africa/Casablanca" },
  DZ: { method: "Algeria", authority: "Algeria", madhab: "Shafi", timeZone: "Africa/Algiers" },
  TN: { method: "Tunisia", authority: "Tunisia", madhab: "Shafi", timeZone: "Africa/Tunis" },
  FR: { method: "France", authority: "UOIF France", madhab: "Shafi", timeZone: "Europe/Paris" },
  US: { method: "NorthAmerica", authority: "ISNA", madhab: "Shafi", timeZone: "America/New_York" },
  CA: { method: "NorthAmerica", authority: "ISNA", madhab: "Shafi", timeZone: "America/Toronto" },
  IR: { method: "Tehran", authority: "University of Tehran", madhab: "Shafi", timeZone: "Asia/Tehran" },
  GB: { method: "MuslimWorldLeague", authority: "Muslim World League", madhab: "Shafi", timeZone: "Europe/London" },
  DE: { method: "MuslimWorldLeague", authority: "Muslim World League", madhab: "Shafi", timeZone: "Europe/Berlin" },
  NL: { method: "MuslimWorldLeague", authority: "Muslim World League", madhab: "Shafi", timeZone: "Europe/Amsterdam" },
  BE: { method: "MuslimWorldLeague", authority: "Muslim World League", madhab: "Shafi", timeZone: "Europe/Brussels" },
  BA: { method: "MuslimWorldLeague", authority: "Muslim World League", madhab: "Shafi", timeZone: "Europe/Sarajevo" },
  AU: { method: "MuslimWorldLeague", authority: "Muslim World League", madhab: "Shafi", timeZone: "Australia/Sydney" },
  NZ: { method: "MuslimWorldLeague", authority: "Muslim World League", madhab: "Shafi", timeZone: "Pacific/Auckland" },
  JP: { method: "MuslimWorldLeague", authority: "Muslim World League", madhab: "Shafi", timeZone: "Asia/Tokyo" },
  KR: { method: "MuslimWorldLeague", authority: "Muslim World League", madhab: "Shafi", timeZone: "Asia/Seoul" },
  CN: { method: "MuslimWorldLeague", authority: "Muslim World League", madhab: "Shafi", timeZone: "Asia/Shanghai" },
  NG: { method: "MuslimWorldLeague", authority: "Muslim World League", madhab: "Shafi", timeZone: "Africa/Lagos" },
  KE: { method: "MuslimWorldLeague", authority: "Muslim World League", madhab: "Shafi", timeZone: "Africa/Nairobi" },
  ZA: { method: "MuslimWorldLeague", authority: "Muslim World League", madhab: "Shafi", timeZone: "Africa/Johannesburg" },
};

export function countryCode(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (/^[A-Za-z]{2}$/.test(raw)) return raw.toUpperCase();
  return COUNTRY_CODES[raw.toLowerCase()] || "";
}

export function prayerAuthority(code) {
  return COUNTRY_PRAYER[code] || { method: "MuslimWorldLeague", authority: "Muslim World League", madhab: "Shafi" };
}

export function methodTitle(id) {
  return METHODS.find((item) => item.id === id)?.title || id;
}

export const MADHABS = [
  { id: "Shafi", title: "Shafi'i / Maliki / Hanbali" },
  { id: "Hanafi", title: "Hanafi" },
];

export const VOICES = [
  { id: "makkah", title: "Makkah", subtitle: "Sheikh Ali Ahmed Mulla · Masjid al-Haram" },
  { id: "madinah", title: "Madinah", subtitle: "Masjid an-Nabawi" },
  { id: "aqsa", title: "Al-Aqsa", subtitle: "Masjid al-Aqsa · Jerusalem" },
  { id: "alafasy", title: "Mishary Alafasy", subtitle: "Kuwait · world-famous muezzin" },
  { id: "abdulbasit", title: "Abdulbasit Abdusamad", subtitle: "Egypt · classic Egyptian style" },
];

export const RECITERS = [
  { id: "alafasy", title: "Mishary Alafasy", credit: "Word by word · Mishary Alafasy" },
  { id: "alaa", title: "Alaa Aqeel", credit: "Word by word · Alaa Aqeel" },
];

export const TRANSLATIONS = [
  { id: "english", title: "English", short: "EN", credit: "Saheeh International" },
  { id: "malay", title: "Malay", short: "MS", credit: "Abdullah Muhammad Basmeih" },
  { id: "japanese", title: "日本語", short: "JA", credit: "Saeed Sato" },
  { id: "tamil", title: "தமிழ்", short: "TA", credit: "Jan Trust Foundation" },
  { id: "mandarin", title: "中文", short: "ZH", credit: "Ma Jian" },
];

export const DHIKR_PACKS = [
  {
    id: "morning",
    title: "Morning",
    subtitle: "Adhkar as-sabah",
    items: [
      item("morning-istighfar", "أَسْتَغْفِرُ اللّٰهَ", "Astaghfirullah", "I seek forgiveness from Allah", 3),
      item("morning-kalima", "لَا إِلٰهَ إِلَّا اللّٰهُ وَحْدَهُ لَا شَرِيكَ لَهُ", "La ilaha illallahu wahdahu la sharika lah", "There is no god but Allah, alone, without partner", 10),
      item("morning-subhan", "سُبْحَانَ اللّٰهِ وَبِحَمْدِهِ", "Subhanallahi wa bihamdihi", "Glory be to Allah and praise be to Him", 100),
      item("morning-hawqala", "حَسْبِيَ اللّٰهُ لَا إِلٰهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ", "Hasbiyallahu la ilaha illa huwa ʿalayhi tawakkaltu", "Allah is sufficient for me; upon Him I rely", 7),
      item("morning-ayat", "آية الكرسي", "Ayat al-Kursi", "Recite Ayat al-Kursi (2:255)", 1),
    ],
  },
  {
    id: "evening",
    title: "Evening",
    subtitle: "Adhkar al-masa",
    items: [
      item("evening-istighfar", "أَسْتَغْفِرُ اللّٰهَ", "Astaghfirullah", "I seek forgiveness from Allah", 3),
      item("evening-kalima", "لَا إِلٰهَ إِلَّا اللّٰهُ وَحْدَهُ لَا شَرِيكَ لَهُ", "La ilaha illallahu wahdahu la sharika lah", "There is no god but Allah, alone, without partner", 10),
      item("evening-subhan", "سُبْحَانَ اللّٰهِ وَبِحَمْدِهِ", "Subhanallahi wa bihamdihi", "Glory be to Allah and praise be to Him", 100),
      item("evening-hawqala", "حَسْبِيَ اللّٰهُ لَا إِلٰهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ", "Hasbiyallahu la ilaha illa huwa ʿalayhi tawakkaltu", "Allah is sufficient for me; upon Him I rely", 7),
      item("evening-ayat", "آية الكرسي", "Ayat al-Kursi", "Recite Ayat al-Kursi (2:255)", 1),
    ],
  },
  {
    id: "afterSalah",
    title: "After Salah",
    subtitle: "After each prayer",
    items: [
      item("after-astaghfir", "أَسْتَغْفِرُ اللّٰهَ", "Astaghfirullah", "I seek forgiveness from Allah", 3),
      item("after-salam", "اللّٰهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ", "Allahumma antas-salam wa minkas-salam", "O Allah, You are Peace and from You is peace", 1),
      item("after-subhan", "سُبْحَانَ اللّٰهِ", "Subhanallah", "Glory be to Allah", 33),
      item("after-hamd", "الْحَمْدُ لِلّٰهِ", "Alhamdulillah", "All praise is for Allah", 33),
      item("after-allah", "اللّٰهُ أَكْبَرُ", "Allahu Akbar", "Allah is the Greatest", 34),
    ],
  },
  {
    id: "general",
    title: "General",
    subtitle: "Anytime dhikr",
    items: [
      item("gen-salawat", "اللّٰهُمَّ صَلِّ عَلَى مُحَمَّدٍ", "Allahumma salli ʿala Muhammad", "O Allah, send blessings upon Muhammad", 10),
      item("gen-subhan", "سُبْحَانَ اللّٰهِ", "Subhanallah", "Glory be to Allah", 33),
      item("gen-hamd", "الْحَمْدُ لِلّٰهِ", "Alhamdulillah", "All praise is for Allah", 33),
      item("gen-takbir", "اللّٰهُ أَكْبَرُ", "Allahu Akbar", "Allah is the Greatest", 34),
      item("gen-tahlil", "لَا إِلٰهَ إِلَّا اللّٰهُ", "La ilaha illallah", "There is no god but Allah", 100),
    ],
  },
];

function item(id, arabic, transliteration, meaning, target) {
  return { id, arabic, transliteration, meaning, target };
}

export function dhikrPack(id) {
  return DHIKR_PACKS.find((pack) => pack.id === id) || DHIKR_PACKS[0];
}

export const DUA_CATEGORIES = [
  {
    id: "after-prayer",
    title: "After prayer",
    note: "Usually read after the prayer.",
    duas: [
      dua("after-1", "Opening", "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ. الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ. وَالصَّلَاةُ وَالسَّلَامُ عَلَىٰ سَيِّدِنَا مُحَمَّدٍ أَشْرَفِ الْمُرْسَلِينَ، وَعَلَىٰ آلِهِ وَصَحْبِهِ أَجْمَعِينَ.", "Bismillahirrahmanirrahim. Alhamdulillahi rabbil-‘alamin. Wassalatu wassalamu ‘ala sayyidina Muhammadin asyrafil-mursalin, wa ‘ala alihi wasahbihi ajma‘in.", "In the name of Allah, the Most Gracious, the Most Merciful. All praise is for Allah, Lord of all the worlds. Blessings and peace be upon our master Muhammad, the noblest of messengers, and upon his family and companions.", "After the prayer"),
      dua("after-2", "Life and death upon faith", "اللَّهُمَّ أَحْيِنَا بِالْإِيمَانِ، وَأَمِتْنَا بِالْإِيمَانِ، وَأَدْخِلْنَا الْجَنَّةَ مَعَ الْإِيمَانِ.", "Allahumma ahyina bil-iman, wa amitna bil-iman, wa adkhilnal-jannata ma‘al-iman.", "O Allah, give us life with faith, cause us to die upon faith, and admit us into Paradise with faith.", "After the prayer"),
      dua("after-3", "Forgiveness for us and our parents", "اللَّهُمَّ اغْفِرْ لَنَا ذُنُوبَنَا وَلِوَالِدَيْنَا وَارْحَمْهُمَا كَمَا رَبَّيَانَا صَغِيرًا.", "Allahummaghfir lana zunubana wa liwalidaina warhamhuma kama rabbayana saghira.", "O Allah, forgive our sins and the sins of our parents, and have mercy on them as they raised us when we were small.", "After the prayer"),
      dua("after-4", "A good ending", "اللَّهُمَّ اخْتِمْ لَنَا بِحُسْنِ الْخَاتِمَةِ، وَلَا تَخْتِمْ عَلَيْنَا بِسُوءِ الْخَاتِمَةِ.", "Allahummakhtim lana bihusnil-khatimah, wa la takhtim ‘alaina bi-su’il-khatimah.", "O Allah, end our lives with a good ending, and do not end them with a bad one.", "After the prayer"),
      dua("after-5", "Do not let our hearts stray", "رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ الْوَهَّابُ.", "Rabbana la tuzigh qulubana ba‘da idh hadaitana wa hab lana min ladunka rahmatan, innaka antal-wahhab.", "Our Lord, do not let our hearts deviate after You have guided us, and grant us mercy from Yourself. Indeed, You are the Bestower.", "Qur'an 3:8"),
      dua("after-6", "Closing", "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ. وَصَلَّى اللَّهُ عَلَىٰ سَيِّدِنَا مُحَمَّدٍ وَعَلَىٰ آلِهِ وَصَحْبِهِ وَسَلَّمَ. وَالْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ.", "Rabbana atina fid-dunya hasanatan wa fil-akhirati hasanatan wa qina ‘azaban-nar. Wasallallahu ‘ala sayyidina Muhammadin wa ‘ala alihi wasahbihi wasallam. Walhamdulillahi rabbil-‘alamin.", "Our Lord, grant us good in this world and good in the Hereafter, and protect us from the punishment of the Fire. May Allah send blessings and peace upon our master Muhammad, and upon his family and companions. All praise is for Allah, Lord of all the worlds.", "Qur'an 2:201"),
    ],
  },
  {
    id: "morning",
    title: "Morning",
    duas: [
      dua("morning-1", "Upon waking", "الْحَمْدُ لِلّٰهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ", "Alhamdu lillahil-ladhi ahyana baʿda ma amatana wa ilayhin-nushur", "All praise is for Allah who gave us life after having taken it from us, and unto Him is the resurrection.", "Bukhari"),
    ],
  },
  {
    id: "protection",
    title: "Protection",
    duas: [
      dua("protect-1", "Leaving home", "بِسْمِ اللّٰهِ تَوَكَّلْتُ عَلَى اللّٰهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللّٰهِ", "Bismillahi tawakkaltu ʿalallah, wa la hawla wa la quwwata illa billah", "In the name of Allah, I place my trust in Allah, and there is no might nor power except with Allah.", "Abu Dawud, Tirmidhi"),
      dua("protect-2", "Seeking refuge", "أَعُوذُ بِكَلِمَاتِ اللّٰهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ", "Aʿudhu bi kalimatillahit-tammati min sharri ma khalaq", "I seek refuge in the perfect words of Allah from the evil of what He has created.", "Muslim"),
    ],
  },
  {
    id: "travel",
    title: "Travel",
    duas: [
      dua("travel-1", "Starting a journey", "سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَٰذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَىٰ رَبِّنَا لَمُنقَلِبُونَ", "Subhanalladhi sakhkhara lana hadha wa ma kunna lahu muqrinin, wa inna ila rabbina la munqalibun", "Glory be to Him who has subjected this to us, and we could never have it by our efforts. Surely, to our Lord we will return.", "Qur'an 43:13-14"),
    ],
  },
  {
    id: "anxiety",
    title: "Anxiety",
    duas: [
      dua("anxiety-1", "Distress", "لَا إِلٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ", "La ilaha illa anta subhanaka inni kuntu minaz-zalimin", "There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers.", "Qur'an 21:87"),
      dua("anxiety-2", "Worry", "حَسْبُنَا اللّٰهُ وَنِعْمَ الْوَكِيلُ", "Hasbunallahu wa niʿmal-wakil", "Allah is sufficient for us, and He is the best Disposer of affairs.", "Qur'an 3:173"),
    ],
  },
  {
    id: "food",
    title: "Food",
    duas: [
      dua("food-1", "Before eating", "بِسْمِ اللّٰهِ", "Bismillah", "In the name of Allah.", "Abu Dawud"),
      dua("food-2", "After eating", "الْحَمْدُ لِلّٰهِ الَّذِي أَطْعَمَنِي هَٰذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ", "Alhamdu lillahil-ladhi atʿamani hadha wa razaqanihi min ghayri hawlin minni wa la quwwah", "All praise is for Allah who fed me this and provided it for me without any might or power from myself.", "Abu Dawud, Tirmidhi"),
    ],
  },
  {
    id: "forgiveness",
    title: "Forgiveness",
    duas: [
      dua("forgive-1", "Sayyid al-Istighfar", "اللّٰهُمَّ أَنْتَ رَبِّي لَا إِلٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ", "Allahumma anta rabbi la ilaha illa anta, khalaqtani wa ana ʿabduk", "O Allah, You are my Lord, there is no god but You. You created me and I am Your servant.", "Bukhari"),
    ],
  },
  {
    id: "family",
    title: "Family",
    duas: [
      dua("family-1", "For parents", "رَبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا", "Rabbir hamhuma kama rabbayani saghira", "My Lord, have mercy upon them as they brought me up when I was small.", "Qur'an 17:24"),
      dua("family-2", "For family righteousness", "رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ", "Rabbana hab lana min azwajina wa dhurriyyatina qurrata aʿyun", "Our Lord, grant us from among our wives and offspring comfort to our eyes.", "Qur'an 25:74"),
    ],
  },
];

function dua(id, title, arabic, transliteration, translation, reference) {
  return { id, title, arabic, transliteration, translation, reference };
}

export const HIJRI_MONTHS = [
  "Muharram", "Safar", "Rabiʿ al-Awwal", "Rabiʿ al-Thani",
  "Jumada al-Awwal", "Jumada al-Thani", "Rajab", "Shaʿban",
  "Ramadan", "Shawwal", "Dhul Qaʿdah", "Dhul Hijjah",
];

export const HIJRI_MONTHS_AR = [
  "محرم", "صفر", "ربيع الأول", "ربيع الآخر",
  "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان",
  "رمضان", "شوال", "ذو القعدة", "ذو الحجة",
];

export const ISLAMIC_EVENTS = [
  { title: "Islamic New Year", arabic: "رأس السنة الهجرية", month: 1, day: 1 },
  { title: "Day of Ashura", arabic: "يوم عاشوراء", month: 1, day: 10 },
  { title: "Mawlid an-Nabi", arabic: "المولد النبوي", month: 3, day: 12 },
  { title: "Isra and Miʿraj", arabic: "الإسراء والمعراج", month: 7, day: 27 },
  { title: "Start of Ramadan", arabic: "بداية رمضان", month: 9, day: 1 },
  { title: "Laylat al-Qadr (approx.)", arabic: "ليلة القدر", month: 9, day: 27 },
  { title: "Eid al-Fitr", arabic: "عيد الفطر", month: 10, day: 1 },
  { title: "Day of Arafah", arabic: "يوم عرفة", month: 12, day: 9 },
  { title: "Eid al-Adha", arabic: "عيد الأضحى", month: 12, day: 10 },
];
