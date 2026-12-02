export const RANDOM_KHAN_NAMES: string[] = [
  "Kürşad",
  "Bozkurt",
  "Alparslan",
  "İlteriş",
  "Kutluk",
  "Gökçe",
  "Aybüke",
  "Tigin",
  "Selçuk",
  "Oğuz",
  "Sencer",
  "Çağrı",
  "Tuğrul",
  "Atsız",
  "Korkut",
  "Kılıçarslan",
  "Bars",
  "Tonyukuk",
  "Umay",
  "Ergenekon",
];

const CHAR_MAP: Record<string, string> = {
  ç: "c",
  ğ: "g",
  ı: "i",
  i: "i",
  î: "i",
  ï: "i",
  ö: "o",
  ş: "s",
  ü: "u",
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "@": "a",
  "$": "s",
  "!": "i",
};

/**
 * Altstring olarak kesin yasakli kokler (bosluk/noktalama temizlendikten sonra da yakalanir).
 */
const BANNED_SUBSTRINGS: string[] = [
  "seks",
  "sex",
  "porno",
  "porn",
  "erotik",
  "erotic",
  "masturb",
  "orgazm",
  "orgasm",
  "orospu",
  "orosbu",
  "oruspu",
  "siktir",
  "sikis",
  "siker",
  "sikim",
  "yarrak",
  "yarak",
  "amcik",
  "amcig",
  "amini",
  "amq",
  "amk",
  "tassak",
  "tasak",
  "pezevenk",
  "pezewenk",
  "kahpe",
  "kaltak",
  "surtuk",
  "fahise",
  "kerhane",
  "gavat",
  "yavsak",
  "ibne",
  "ipne",
  "pust",
  "piclik",
  "gotveren",
  "gotluk",
  "memesi",
  "sakso",
  "oral",
  "anal",
  "fetis",
  "fetish",
  "hentai",
  "nude",
  "nudist",
  "fuck",
  "fuk",
  "shit",
  "bitch",
  "whore",
  "slut",
  "pussy",
  "dick",
  "cock",
  "penis",
  "vajina",
  "vagina",
  "clit",
  "boob",
  "tits",
  "titty",
  "milf",
  "dildo",
  "escort",
  "eskort",
  "jigolo",
  "cuck",
  "nigger",
  "nigga",
  "faggot",
];

/**
 * Kisa kelimeler (yalnizca kelime sinirinda yasak; ornegin "Samsun" veya "ama" engellenmez).
 */
const BANNED_EXACT_WORDS: string[] = [
  "am",
  "aq",
  "oc",
  "oç",
  "pic",
  "got",
  "sik",
  "dol",
  "meme",
  "pipi",
  "mal",
  "salak",
  "aptal",
  "gerizekali",
  "ass",
  "cum",
  "jizz",
  "thot",
  "hoe",
  "gay",
];

function normalizeForProfanity(raw: string, collapseRepeats: boolean): string {
  const lowered = raw.toLocaleLowerCase("tr-TR");
  let mapped = "";
  for (const ch of lowered) {
    mapped += CHAR_MAP[ch] ?? ch;
  }
  const lettersOnly = mapped.replace(/[^a-z]/g, "");
  if (!collapseRepeats) return lettersOnly;
  return lettersOnly.replace(/(.)\1+/g, "$1");
}

function tokenizeWords(raw: string): string[] {
  const lowered = raw.toLocaleLowerCase("tr-TR");
  let mapped = "";
  for (const ch of lowered) {
    mapped += CHAR_MAP[ch] ?? ch;
  }
  return mapped
    .split(/[^a-z]+/)
    .map((w) => w.trim())
    .filter(Boolean);
}

export function pickRandomKhanName(exclude: string[] = []): string {
  const used = new Set(exclude.map((n) => n.toLocaleLowerCase("tr-TR")));
  const pool = RANDOM_KHAN_NAMES.filter((n) => !used.has(n.toLocaleLowerCase("tr-TR")));
  const list = pool.length > 0 ? pool : RANDOM_KHAN_NAMES;
  const pick = list[Math.floor(Math.random() * list.length)];
  if (pool.length === 0) {
    return `${pick} ${10 + Math.floor(Math.random() * 89)}`;
  }
  return pick;
}

export function validatePlayerName(rawName: string): { ok: true; name: string } | { ok: false; error: string } {
  const cleaned = rawName.trim().replace(/\s+/g, " ");
  if (cleaned.length < 2) {
    return { ok: false, error: "İsim en az 2 karakter olmalıdır." };
  }
  if (cleaned.length > 18) {
    return { ok: false, error: "İsim en fazla 18 karakter olabilir." };
  }
  if (!/^[a-zA-ZçğıöşüÇĞİÖŞÜ0-9 _-]+$/.test(cleaned)) {
    return { ok: false, error: "İsimde yalnızca harf, rakam, boşluk, '-' veya '_' kullanılabilir." };
  }

  const compact = normalizeForProfanity(cleaned, false);
  const collapsed = normalizeForProfanity(cleaned, true);

  for (const bad of BANNED_SUBSTRINGS) {
    if (compact.includes(bad) || collapsed.includes(bad)) {
      return { ok: false, error: "Uygunsuz, argo veya cinsel içerikli isimler kullanılamaz." };
    }
  }

  const words = tokenizeWords(cleaned);
  for (const w of words) {
    const wCollapsed = w.replace(/(.)\1+/g, "$1");
    if (BANNED_EXACT_WORDS.includes(w) || BANNED_EXACT_WORDS.includes(wCollapsed)) {
      return { ok: false, error: "Uygunsuz veya argo ifadeler isim olarak kullanılamaz." };
    }
  }

  // Ornegin "s e k s" veya "o c" gibi tek harfleri ayirarak yazma girisimleri
  if (words.length >= 2 && words.every((w) => w.length <= 2)) {
    const joined = words.join("");
    if (BANNED_EXACT_WORDS.includes(joined) || BANNED_SUBSTRINGS.some((b) => joined.includes(b))) {
      return { ok: false, error: "Uygunsuz veya argo ifadeler isim olarak kullanılamaz." };
    }
  }

  return { ok: true, name: cleaned };
}
