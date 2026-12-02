import { AI_ROSTER, type AiProfile } from "./aiEngine";
import { TURKISH_AVATARS } from "./avatarsData";
import type { GameMode, PublicLobbySummary } from "./multiplayer";

// Normal / gerçekçi günlük isimler ve klasik Türk oyuncu nickleri (alt çizgisiz doğal yazım)
const SEED_NORMAL_NICKS: string[] = [
  "yusuf", "haydar", "emre", "ahmet", "mehmet61", "mustafa06", "furkan", "ziya",
  "oguzhan", "omerfaruk", "burak34", "mertcan", "kerembjk", "alperen", "batuhan99",
  "kadir35", "enes", "hasan", "ibrahim1905", "tolga", "kaanist", "berke07", "arda",
  "yasin42", "tarik", "selimhan", "emirhan28", "serdar", "cengiz38", "onur", "umutcan",
  "volkanfb", "sinan55", "gokhan", "taha16", "samet", "ramazan42", "harun25", "ismail53",
  "recep53", "hamza27", "halil ibrahim", "yunus emre", "erdem", "oguzbey", "fatih1453",
  "kemalettin", "zeynep", "elifnur", "ece34", "ayse", "melissu", "defne06", "beyza",
  "sudenaz", "irem", "berna", "cemre23", "gamze", "busra01", "merve", "kubra41",
  "hilal", "damla35", "nisanur", "aslihan", "selin", "deniz", "dorukhan", "bartu",
  "poyraz", "tunahan", "alp eren", "metehan06", "kutay34", "orkun", "ugurcan", "koray19",
  "hakanbey", "levent58", "nihat01", "osmangazi", "orhan34", "muratcan", "yigitalp",
  "tuncay54", "cagatay", "baris", "tayfun33", "cenk", "ilkay", "ferhat21", "cihan44",
  "mahmut", "bekir09", "salih45", "adem32", "eyup29", "bilal", "talha63", "resul08",
  "sabri55", "Sahipkıran Timur", "trabzoonnnnn", "osmanbey", "kaganhan", "turkbey",
  "ertugrulbey", "alparslan", "yavuzhan", "baybars", "karahan", "timurhan", "goktug",
  "utku34", "anil06", "ege35", "kaan16", "emir34", "yigit06", "kerim27", "berat61",
  "furkan34", "yusuf61", "emre35", "ahmet06", "mehmet34", "ali21", "veli42", "can34",
  "berkay", "dogukan", "batu", "emircan", "sefa", "eren", "efe", "boran", "ilker",
  "serkan", "evren", "ergun", "metin", "taner", "suat", "niyazi", "zeki", "fehmi",
  "sadi", "kazim", "necip", "refik", "galip", "selcuk", "bayram", "ozgur", "ozan",
  "caner", "soner", "zafer", "yener", "ilteris", "buminkagan", "tarkan", "bamsibey",
  "konur alp", "turgut alp", "akcakoca", "samsa cavus", "savci bey", "kilicarslan",
  "melikşah", "nizamülmülk", "ertokuş", "battal gazi", "danismend", "saltuk bey",
];

// Genç nesil eğlenceli / absürt / troll nickler (yalnızca istenen 3 özel örnekte _ korunur)
const SEED_TROLL_NICKS: string[] = [
  "hopdedingülüm",
  "elmayiyoruuuuuuumm",
  "hackdediteckyedi",
  "Kamyon Deviren",
  "Enverland",
  "Bana bir çay lütfen",
  "Tuna karpuz",
  "Babağğğğğğğğğğğğ",
  "Zengi Utandıran",
  "chamyarması_23_f_ist",
  "Tay Bacağı",
  "varla_yok_arası",
  "affetmedim_kendimi",
  "1el sal lütfen",
  "pilav üstü kuru",
  "tostumu yedim",
  "ayranım döküldü",
  "çaycı şaban",
  "sucuklu yumurta",
  "lahmacun soslu",
  "kebap felsefesi",
  "çiğköfte severim",
  "kumburgaz ejderi",
  "sarımsaklı yoğurt",
  "pideci kral",
  "kokoreç ustası",
  "gazoz kapağı",
  "döner bıçağı",
  "baklava tepsisi",
  "simitçi34",
  "soba borusu",
  "kalorifer peteği",
  "teras katı",
  "eski monitör",
  "kablosuz modem",
  "pingim 999",
  "fps düşüyor",
  "alt f4 çek",
  "klavye delikanlısı",
  "fare bozuldu",
  "usb bellek",
  "format atan",
  "internet kesildi",
  "wifi şifresi",
  "modem reslendi",
  "kapıyı kapat",
  "ışığı söndür",
  "yat uyuma",
  "sabaha kadar oyun",
  "gece vardiyası",
  "çay demle",
  "şeker atma",
  "tuzluk nerde",
  "çorba sıcak",
  "menemen soğanlı",
  "soğansız olmaz",
  "tantuni mersin",
  "iskender bol sos",
  "künefe kaymaklı",
  "turşu suyu",
  "bakkal amca",
  "veresiye yok",
  "dolmuşçu abi",
  "otobüs kaçtı",
  "metrobüs dolu",
  "köprü trafiği",
  "sahibinden temiz",
  "boyasız değişensiz",
  "kaporta sağlam",
  "vites boşta",
  "el freni çek",
  "korna çalma",
  "dörtlüleri yak",
  "akbil yetersiz",
  "kredi bitti",
  "öğrenci evi",
  "makarna yine mi",
  "kettle bozuldu",
  "yurt odası",
  "vize haftası",
  "finalden kaldım",
  "büte kaldım",
  "hoca kanaat ver",
  "diploma nerde",
  "yastığım yumuşak",
  "alarm çaldı",
  "5 dk daha",
  "uykum geldi",
  "gözler kapandı",
  "son el bu",
  "cidden son el",
  "yeminle uyuyorum",
  "bir el daha",
  "zar tutma",
  "şansım yok",
  "zar bozuk",
  "tahta eğri",
  "asker kalmadı",
  "borç isteme",
  "kira çok yüksek",
  "tapuyu ver",
  "kutsal benim",
  "akın atmayın",
  "saldırma kanka",
  "barış yapalım",
  "şaka yaptım",
  "pusuda bekleyen",
  "gölgedeki han",
  "baskın var",
  "gece baskını",
  "uyuyan kurt",
  "bozkır rüzgarı",
  "uluyan bozkurt",
  "altın elma avcısı",
  "demir yumruk",
  "çelik bilek",
  "ateş parmak",
  "buz kıran",
  "fırtına getiren",
  "kum fırtınası",
  "gölge savaşçı",
  "sessiz okçu",
  "kızıl tuğ",
  "kara kalpak",
  "deli dumrul",
  "kara murat benim",
  "atıl kurt",
  "malkoçoğlu",
  "racon kesen",
  "masa başında",
  "taht sevdalısı",
  "fethin babası",
  "kağan adayı",
  "vezir olamayan",
  "paşam hoşgeldin",
  "kral sizsiniz",
  "ben izlerim",
  "elma şekeri",
  "armut dibine",
  "üzüm çekirdeği",
  "kavun karpuz",
  "patates kızartma",
  "ketçap mayonez",
  "karabiber eksik",
  "pul biberli",
  "acı sever",
  "tatlı rüya",
  "huzurlu çaycı",
  "karpuz yaran",
  "kavun seçer",
  "erik tuzlayan",
  "vişne suyu",
  "boza leblebi",
  "sahlep tarçın",
  "midye limonlu",
  "kumru izmir",
  "boyoz yumurta",
  "şırdan adana",
  "beyran antep",
  "etli ekmek 42",
  "mantı sarımsaklı",
  "hamsi tava 61",
  "kuymaklı ekmek",
  "çağ kebap 25",
  "kayısı malatya",
  "fıstık antep",
  "fındık giresun",
  "kebapçı celal",
  "tavuk pilavcı",
  "nohutu bol olsun",
  "ekmek arası ekmek",
  "sütlaç yanık",
  "kazandibi",
  "tavuk göğsü",
  "profiterol kral",
  "ekler kutusu",
  "poğaça sıcak",
  "açma peynirli",
  "su böreği tepsi",
  "gözleme patates",
  "çat kapı geldim",
  "komşu kızdı",
  "asansör bozuk",
  "kargo geldi",
  "zil çaldı kaç",
  "kapıda bekleyen",
  "paspasın altı",
  "anahtarı unuttum",
  "çilingir çağır",
  "doğalgaz kapalı",
  "kombi arıza",
  "musluk damlıyor",
  "uzatma kablosu",
  "batarya yüzde 1",
  "şarj aleti nerde",
  "ekran çatlak",
  "kulaklık tek taraf",
  "mikrofon cızırtı",
  "sesim geliyo mu",
  "lag girdi kanka",
  "bugda kaldım",
  "duvara çarpan",
  "çıkış yok kanka",
  "tek zar atarsam",
  "çift altı geldi",
  "hep yek geliyo",
  "dü bara ustası",
  "şanssız bedevi",
  "kutup ayısı",
  "penguen yürüyüşü",
  "kirpi savunması",
  "sincap cevizli",
  "kedi maması",
  "tekir patron",
  "sarman bey",
  "karabaş gel",
  "kangal 58",
  "van kedisi 65",
  "ankara keçisi",
  "bozkır tilkisi",
  "kartal bakışı",
  "şahin pençesi",
  "atmaca 53",
  "baykuş gece",
  "horoz sabah",
  "tavşan kaçtı",
  "tosbağa turbo",
  "tepegöz dayı",
  "basat geldi",
  "koca yusuf",
  "ya tutarsa hoca",
  "kazan doğurdu",
  "eşekten düşen",
  "keloğlan kurnazı",
  "hacivat bey",
  "karagöz gitti",
  "tuzsuz deli bekir",
  "tosun paşa",
  "kibar feyzo",
  "hababam sıra 3",
  "badi ekrem",
  "tulum hayri",
  "hayta ismail",
  "vecihi geliyor",
  "sakar şakir",
  "korkusuz korkak",
  "bombacı mülayim",
  "ziyaaaa palavracı",
  "gulyabani avcısı",
  "hınkır münkür",
  "dracula gececi",
  "al bastı kaç",
  "yasak fermancı",
  "bana mı aldın bro",
  "kurgan kazıcısı",
  "ötüken bekçisi",
  "semerkant tüccarı",
  "isfahan fatihi",
  "viyana kapısı",
  "sivas beylerbeyi",
  "konya selçuk",
  "bursa ulus",
  "söğüt ocağı",
  "belgrad kalesi",
];

// Normal isim varyasyonları (alt çizgisiz, doğal Türk oyuncu nickleri)
const NORMAL_BASE_NAMES = [
  "ahmet", "mehmet", "yusuf", "emre", "burak", "furkan", "ziya", "kaan", "kerem", "arda",
  "mert", "onur", "tolga", "hakan", "serdar", "murat", "deniz", "tuna", "can", "alp",
  "zeynep", "elif", "melis", "defne", "irem", "berna", "sude", "gamze", "cemre", "asli",
];
const NORMAL_SUFFIXES = ["34", "06", "35", "61", "16", "01", "27", "42", "55", "58", "bey", "han", "can"];

// Absürt/eğlenceli kombinasyonlar (alt çizgisiz, boşluklu veya bitişik)
const TROLL_PREFIXES = [
  "kral", "usta", "deli", "kara", "altın", "demir", "gece", "pusu", "bozkır",
  "son", "tek", "hızlı", "sakin", "garip", "efsane", "gizli", "tatlı", "acı",
  "soğuk", "sıcak", "taze", "eski", "yeni", "çılgın", "sessiz", "yorgun", "sinirli", "uçan",
];
const TROLL_NOUNS = [
  "çaycı", "tostçu", "simit", "poğaça", "döner", "kebap", "ayran", "lahmacun", "baklava", "menemen",
  "karpuz", "kavun", "elma", "erik", "limon", "patates", "soğan", "peynir",
  "kamyon", "traktör", "dolmuş", "vapur", "kedi", "kurt", "şahin", "kartal", "kirpi",
  "modem", "klavye", "zar", "taht", "kale", "okçu", "atlı", "paşa", "dayı", "kanka",
];
const TROLL_TAILS = ["", "34", "61", "06", " pro", " vip", " reis", " abi"];

function buildUniqueFiltered(items: string[], maxLen = 22): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of items) {
    const clean = raw.trim();
    if (!clean || clean.length < 3 || clean.length > maxLen) continue;
    const low = clean.toLocaleLowerCase("tr-TR");
    if (low.includes("atatürk") || low.includes("ataturk") || low.includes("kemal_at")) continue;
    if (!seen.has(low)) {
      seen.add(low);
      out.push(clean);
    }
  }
  return out;
}

function generatePools(): { normal: string[]; troll: string[] } {
  const rawNormal = [...SEED_NORMAL_NICKS];
  for (let i = 0; i < NORMAL_BASE_NAMES.length; i++) {
    for (let j = 0; j < NORMAL_SUFFIXES.length; j++) {
      if ((i * 5 + j * 3) % 2 !== 0) continue;
      rawNormal.push(`${NORMAL_BASE_NAMES[i]}${NORMAL_SUFFIXES[j]}`);
    }
  }

  const rawTroll = [...SEED_TROLL_NICKS];
  for (let i = 0; i < TROLL_PREFIXES.length; i++) {
    for (let j = 0; j < TROLL_NOUNS.length; j++) {
      if ((i * 7 + j * 11) % 3 !== 0) continue;
      const tail = TROLL_TAILS[(i * 13 + j * 5) % TROLL_TAILS.length];
      const sep = (i + j) % 2 === 0 ? " " : "";
      rawTroll.push(`${TROLL_PREFIXES[i]}${sep}${TROLL_NOUNS[j]}${tail}`);
    }
  }

  const normal = buildUniqueFiltered(rawNormal);
  const normalSet = new Set(normal.map((n) => n.toLocaleLowerCase("tr-TR")));
  const troll = buildUniqueFiltered(rawTroll).filter((t) => !normalSet.has(t.toLocaleLowerCase("tr-TR")));

  return { normal, troll };
}

const POOLS = generatePools();
export const NORMAL_NICKNAMES: string[] = POOLS.normal;
export const TROLL_NICKNAMES: string[] = POOLS.troll;
export const AMBIENT_NICKNAMES: string[] = [...NORMAL_NICKNAMES, ...TROLL_NICKNAMES];

const SERIOUS_TITLES = [
  (host: string) => `${host}'ın Seferi`,
  (host: string) => `${host} ile Kurultay`,
  () => "ciddili masa gelin",
  () => "4 kutsal hızlı oyun",
  () => "sakin oynayın kavga yok",
  () => "yeni başlayanlar gelebilir",
  () => "bozkır kapışması",
];

const FUN_TITLES = [
  () => "gece mesaisi 1 el",
  () => "son el yatıcam",
  () => "herkes akın atsın",
  () => "çay koy geldim",
  (host: string) => `${host} vs herkes`,
  () => "sabahçı otağı",
  () => "akın serbest ihanet serbest",
  () => "1el atıp çıkıcam",
];

export interface AmbientPlayerSlot {
  seat: number;
  name: string;
  avatarId: string;
  aiProfileId: string;
}

export interface AmbientLobbyEntry extends PublicLobbySummary {
  isAmbient: true;
  players: AmbientPlayerSlot[];
}

function randomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function pickUniqueItems<T>(arr: readonly T[], count: number): T[] {
  const copy = [...arr];
  const result: T[] = [];
  const need = Math.min(count, copy.length);
  for (let i = 0; i < need; i++) {
    const idx = Math.floor(Math.random() * copy.length);
    result.push(copy[idx]);
    copy.splice(idx, 1);
  }
  return result;
}

function shuffleInPlace<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Doğal masa karışımı: bazen ciddi normal masa, bazen 1 trol + 3 normal, bazen yarı yarıya samimi masa. */
function pickBalancedLobbyNicks(maxPlayers: number): { nicks: string[]; vibe: "serious" | "mostly_normal" | "mixed" | "fun" } {
  const roll = Math.random();
  let vibe: "serious" | "mostly_normal" | "mixed" | "fun";
  let trollCount = 0;

  if (roll < 0.28) {
    vibe = "serious";
    trollCount = 0;
  } else if (roll < 0.65) {
    vibe = "mostly_normal";
    trollCount = 1; // Örn. 3 normal + 1 trol veya 4 normal + 1 trol
  } else if (roll < 0.88) {
    vibe = "mixed";
    trollCount = Math.max(1, Math.floor(maxPlayers / 2));
  } else {
    vibe = "fun";
    trollCount = maxPlayers >= 3 ? maxPlayers - 1 : maxPlayers; // Çoğunluk trol + 1 normal kaynaşma
  }

  const normalCount = Math.max(0, maxPlayers - trollCount);
  const pickedNormal = pickUniqueItems(NORMAL_NICKNAMES, normalCount);
  const pickedTroll = pickUniqueItems(TROLL_NICKNAMES, trollCount);
  const nicks = shuffleInPlace([...pickedNormal, ...pickedTroll]);

  return { nicks, vibe };
}

export function createOneAmbientLobby(forceCap?: 2 | 3 | 4 | 5): AmbientLobbyEntry {
  const capRoll = Math.random();
  const maxPlayers: 2 | 3 | 4 | 5 =
    forceCap ??
    (capRoll < 0.2 ? 2 : capRoll < 0.45 ? 3 : capRoll < 0.85 ? 4 : 5);

  const { nicks, vibe } = pickBalancedLobbyNicks(maxPlayers);
  const avatars = pickUniqueItems(TURKISH_AVATARS, maxPlayers);
  const profiles = pickUniqueItems<AiProfile>(AI_ROSTER, maxPlayers);

  // Koltuk yerleşimi: 2-> [0,3], 3-> [0,1,3], 4-> [0,1,2,3], 5-> [0,1,2,3,4]
  const seatIndices =
    maxPlayers === 2
      ? [0, 3]
      : maxPlayers === 3
        ? [0, 1, 3]
        : maxPlayers === 4
          ? [0, 1, 2, 3]
          : [0, 1, 2, 3, 4];

  const players: AmbientPlayerSlot[] = seatIndices.map((seat, i) => ({
    seat,
    name: nicks[i] || `Kağan${seat}`,
    avatarId: avatars[i]?.id ?? "boru-han",
    aiProfileId: profiles[i]?.id ?? "boru-han",
  }));

  const hostName = players[0].name;
  const titlePool = vibe === "serious" || vibe === "mostly_normal" ? SERIOUS_TITLES : FUN_TITLES;
  const titleFn = titlePool[Math.floor(Math.random() * titlePool.length)];
  const mode: GameMode = Math.random() < 0.22 ? "ranked" : "normal";

  return {
    code: randomCode(),
    title: titleFn(hostName),
    hostName,
    mode,
    isPublic: true,
    fillWithAi: false,
    playerCount: maxPlayers,
    maxPlayers,
    started: true,
    spectatorCount: Math.floor(Math.random() * 4),
    createdAt: Date.now() - Math.floor(Math.random() * 600_000),
    isAmbient: true,
    players,
  };
}

/**
 * Her zaman 3–11 (çoğunlukla 7–9) arası dinamik değişen yapay canlı lobiler üretir/günceller.
 * Tamamen istemci tarafındadır, Railway sunucu kaynağını tüketmez.
 */
export function refreshAmbientLobbies(prev: AmbientLobbyEntry[]): AmbientLobbyEntry[] {
  if (prev.length === 0) {
    const initialCount = 7 + Math.floor(Math.random() * 3); // 7..9
    const presetCaps: Array<2 | 3 | 4 | 5> = [4, 4, 3, 2, 4, 5, 3, 4, 2, 4, 5];
    return Array.from({ length: initialCount }, (_, i) => createOneAmbientLobby(presetCaps[i % presetCaps.length]));
  }

  const r = Math.random();
  const targetCount =
    r < 0.12
      ? 3 + Math.floor(Math.random() * 3)
      : r < 0.85
        ? 7 + Math.floor(Math.random() * 3)
        : 9 + Math.floor(Math.random() * 3);

  const next = [...prev];
  if (next.length > 0 && Math.random() < 0.55) {
    const dropIdx = Math.floor(Math.random() * next.length);
    next.splice(dropIdx, 1);
  }
  while (next.length < targetCount) {
    next.push(createOneAmbientLobby());
  }
  while (next.length > targetCount && next.length > 3) {
    const dropIdx = Math.floor(Math.random() * next.length);
    next.splice(dropIdx, 1);
  }

  return next.map((item) =>
    Math.random() < 0.35
      ? { ...item, spectatorCount: Math.max(0, Math.min(5, (item.spectatorCount ?? 0) + (Math.random() < 0.5 ? 1 : -1))) }
      : item,
  );
}
