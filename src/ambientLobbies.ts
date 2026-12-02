import { AI_ROSTER, type AiDoctrine, type AiProfile } from "./aiEngine";
import { TURKISH_AVATARS } from "./avatarsData";
import { boardData, cityIds, MAX_HAND, type CityState, type Player } from "./boardData";
import type { PublicLobbySummary } from "./multiplayer";

// Bel kemigi yüksek kaliteli absürt/trol/oyuncu nickleri (listelerde öncelikli ağırlığa sahip)
const BACKBONE_TROLL_POOL: string[] = [
  "Kamyon Deviren",
  "Enverland",
  "Sahipkıran Timur",
  "Bana bir çay lütfen",
  "Tuna karpuz",
  "Babağğğğğğğğğğğğ",
  "Zengi Utandıran",
  "chamyarması_23_f_ist",
  "Tay Bacağı",
  "varla_yok_arası",
  "affetmedimkendimi",
  "1el sal lütfen",
  "sigarabağımlısı",
  "methiçmekkötüdür",
  "sülodutla çekiyor",
  "jackal161",
  "kaise soze",
  "hığğpuğğğğğ",
  "Donvito",
  "İcardiiiiii",
  "respect+",
  "Ezçerezmayonez",
  "beklemeyapmalan",
  "susçakarım",
  "akın atma lan",
  "hayırlısı be gülüm",
  "abi 1 lira",
  "gel kuçu kuçu",
  "tak tak tak kapıda porro",
  "kızkaçıran",
  "peynirli poğaça",
  "trabzoonnnnn",
  "hopdedingülüm",
  "elmayiyoruuuuuuumm",
  "hackdediteckyedi",
];

// Aynı ruhla gerçek Türk kafe / sesli sohbet / pop-kültür trol nickleri
const EXTRA_TROLL_POOL: string[] = [
  "kardeş bi dur",
  "vurma lan öldüm",
  "zarlarım nerde",
  "hoca bitir",
  "koltuğa yapıştım",
  "elini çabuk tut bro",
  "sal o şehri",
  "o kutsal benimdir",
  "abi bas gaza",
  "freni patladı",
  "kafa bi milyon",
  "çay koy geliyom",
  "kapıda kaldım bro",
  "ping 9000",
  "klavye kırdım",
  "buga soktum",
  "sistem beni sevmiyo",
  "zar hilesi açtım",
  "admin uyuyo mu",
  "polat alemdar*",
  "memati baş",
  "süleyman çakır",
  "pala dayı",
  "laz ziya",
  "testere necmi",
  "maraz ali",
  "ramiz karaeski",
  "kerpeten ali",
  "behlül kaçar",
  "bihter ziyagil",
  "tüpçü fikret",
  "dolmuşçu tahsin",
  "kapıcı cafer",
  "zabıta geldi kaç",
  "maliye peşimde",
  "kamyoncu yusuf",
  "mazot bitti",
  "şanzıman dağıldı",
  "fren tutmuyo",
  "kaldırıma çıktım",
  "radara girdik",
  "ehliyet gitti",
  "osimhen geldi",
  "muslera uçtu",
  "quaresma trivelası",
  "alex de souza",
  "sabri sarıoğlu",
  "sergen yalçın",
  "doksan artı dört",
  "penaltı noktası",
  "kırmızı kart yedi",
  "halı saha adamı",
  "tonysoprano",
  "walterwhite*",
  "jesse pinkman",
  "saul goodman",
  "thomas shelby",
  "don carleone",
  "scarface",
  "john wick tr",
  "neo uyan",
  "pablo escobar*",
  "el chapo",
  "ragnar lothbrok",
  "ivar*",
  "floki",
  "gg ez",
  "ff 15",
  "carry benim",
  "mid sal",
  "feedleme lan",
  "kill çalma",
  "penta attım",
  "rush b durma",
  "flash yedin",
  "bomba kuruldu",
  "nabıyon lan",
  "kaçma gel",
  "dur lan",
  "öldün çık",
  "yat aşşa",
  "ağlama kanka",
  "şaka mısın sen",
  "ciddi olamazsın",
  "hadi ordan",
  "yok artık lebron",
  "ortam fena",
  "şov yapma",
  "artistlik yapma",
  "havaya girme",
  "inen var mı",
  "müsait bi yerde",
  "boş yapma",
  "sus bi dakka",
  "bas artık şu zara",
  "zar at uyuma",
  "süren doldu",
  "donma lan",
  "oyun kasıyo",
  "lag var valla",
  "annem modemi söktü",
  "mavi ekran",
  "alt tab attım",
  "elim çarptı",
  "kuzenim yazmış",
  "kedi bastı",
  "abi yapma gözünü seveyim",
  "anne terliği",
  "kafam güzel dünya güzel",
  "sana ne kardeşim",
  "naber müdür",
  "dayı bir dur",
  "ne bakıyon",
  "sen hayırdır",
  "zarlar hileli",
  "şakam yok ciddiyim",
  "göbekli batman",
  "mahalle muhtarı",
  "bi bitmediniz",
  "yeter artık",
  "banane ya",
  "oldu mu şimdi",
  "böyle iş mi olur",
  "sabaha kadar burdayız",
  "kedim klavyeye bastı",
  "annem çağırıyor",
  "şarjım bitti",
  "prenses berkecan",
  "bize her yer trabzon",
  "nazar değdi",
  "pazarlık sünnettir",
  "ölücü gelmesin",
  "boyasız değişensiz",
  "dörtlüleri yak",
  "korna çalma",
  "akbil basmadım",
  "arka kapıdan in",
  "susamlı simit",
  "tostumu yedim",
  "ayranım döküldü",
  "karpuz kestim gel",
  "erik tuzla",
  "zil çalıp kaçan",
  "uyuyakaldım",
  "büte kaldım",
  "kopya çekme",
  "hoca bakıyor",
  "zar tutma birader",
  "hile yapma",
  "akın atma döverim",
  "saldırma lütfen",
  "barışalım mı",
  "pusuda bekliyorum",
  "dikkat et arkandayım",
  "annem fişi çekti",
  "baba parası",
  "temassız çekmiyor",
  "şifre neydi",
  "kafam karıştı",
  "eyvallah reis",
  "canın sağolsun",
  "küsme hemen",
  "bana bırakın",
  "ben hallederim",
  "rahat ol",
  "kasma bu kadar",
  "okey dörtlüsü",
  "papaz kaçtı",
  "soğuk espri",
  "hakem satılık",
  "ofsayt yok",
  "kale direği taş",
  "atan alır",
  "deli dumrul*",
  "keloğlan",
  "tosun paşa",
  "tulum hayri",
  "gulyabani",
  "hınkır münkür",
  "racon keser",
  "ismail abi",
  "erdal bakkal",
  "terlikli kahraman",
  "kumanda benim",
  "çekmiyor burası",
  "uçak modu",
  "çalışıyorsa dokunma",
  "elleme bozarsın",
  "bi şey denicem",
  "eyvah bozuldu",
  "ben yapmadım",
  "kedi yaptı",
  "su içip geliyom",
  "kapıyı çaldılar",
  "bi dk afk",
  "geldim devam",
  "hazırım bas",
  "uyudun mu kurucu",
  "düşünme bu kadar",
  "satranç mı bu",
  "altı üstü zar",
  "ne kastın be",
  "rahat oyna kanka",
  "ver o şehri",
  "helali hoş olsun",
  "ben öylesine girdim",
  "matkap sabah 8",
  "elektrik kesildi",
  "trafik kilit",
  "cam kenarı benim",
  "anahtar içeride",
  "misafir çocuğu",
  "oyununu sildim",
  "yakalandık be",
  "şansa bak",
  "kara kedi geçti",
  "veresiye yaz abi",
  "kredi kartı patladı",
  "ekstre geldi kaç",
  "sistem çöktü",
  "yarın gelin",
  "vize reddi yedim",
  "açık büfe canavarı",
  "şezlong kavgası",
  "denizanası çarptı",
];

// ~%42 Normal erkek/oyuncu isimleri + Türk komutanlar + nadir stilize tagler (az sayıda kadın/prenses)
const NORMAL_POOL: string[] = [
  "yusuf", "haydar", "emre", "furkan", "ziya", "ahmet", "mehmet", "mustafa",
  "oguzhan", "omer", "faruk", "burak", "mert", "kerem", "alperen", "batuhan",
  "kadir", "enes", "hasan", "ibrahim", "tolga", "kaan", "berke", "arda",
  "yasin", "tarik", "selim", "emirhan", "serdar", "cengiz", "onur", "umut",
  "volkan", "sinan", "gokhan", "taha", "samet", "ramazan", "harun", "ismail",
  "recep", "hamza", "halil", "yunus", "erdem", "oguz", "fatih", "kemal",
  "doruk", "bartu", "poyraz", "tuna", "metehan", "kutay", "orkun", "ugur",
  "koray", "hakan", "levent", "nihat", "osman", "orhan", "murat", "tuncay",
  "cagatay", "baris", "tayfun", "cenk", "ilkay", "ferhat", "cihan", "mahmut",
  "bekir", "salih", "adem", "eyup", "bilal", "talha", "resul", "sabri",
  "berkay", "dogukan", "batu", "sefa", "eren", "efe", "boran", "ilker",
  "serkan", "evren", "metin", "taner", "suat", "zeki", "selcuk", "ozgur",
  "ozan", "caner", "soner", "zafer", "yener", "kubilay", "cemal", "celal",
  "oktay", "alp", "timur", "baybars", "alparslan", "yavuz", "ilteris", "bumin",
  "tarkan", "bamsi", "konuralp", "turgut", "meliksah", "karahan", "utku", "anil",
  "ege", "emir", "yigit", "kerim", "berat", "ali", "can", "erhan",
  "ercan", "alpay", "altan", "arman", "aybars", "berk", "caglar", "demir",
  "dogan", "efecan", "egemen", "ekrem", "ender", "engin", "eray", "erkan",
  "erman", "erol", "ersin", "ferdi", "firat", "gokalp", "gorkem", "guven",
  "haluk", "hamdi", "hayri", "huseyin", "ihsan", "ilhan", "ilyas", "irfan",
  "iskender", "izzet", "kagan", "kartal", "kayra", "kenan", "kivanc", "korhan",
  "korkut", "kudret", "kursat", "mesut", "mikail", "murathan", "musa", "nadir",
  "nedim", "nizam", "nurettin", "nusret", "polat", "ridvan", "rifat", "rustem",
  "sadik", "sahin", "sarp", "savas", "seckin", "sedat", "selimhan", "semih",
  "serhat", "suleyman", "tahir", "tamer", "taylan", "tekin", "teoman", "toprak",
  "tufan", "tugay", "tugrul", "turan", "turgay", "ufuk", "ulas", "umit",
  "veysel", "yahya", "yalcin", "yaman", "yilmaz",
  "Sultan Sancar", "Kılıçarslan", "Ertuğrul", "Süleyman Şah", "Battal Gazi",
  "Çaka Bey", "Piri Reis", "Kürşad", "Börü Han", "Bilge Kağan", "Tonyukuk",
  "BAŞQENTLİ0.6", "K*zılKurt", "Gölge*", "Alp.Han", "Yalnız*Efe", "Bozkır*Bey",
  "Mert*K", "Tuna.K", "Oğuz.Bey", "Timur*", "Prenses", "Prenses*", "AyPrensesi",
  "zeynep", "elif", "defne", "irem", "cemre",
];

// ~%6 Nadir anime isimleri
const RARE_ANIME_POOL: string[] = [
  "ErenJAgger", "Levi", "Mikasa", "Gojo", "Itachi", "Naruto", "ZeroTwo",
  "Sukuna", "Luffy", "Zoro", "Sasuke", "Tanjiro", "Killua", "Kaneki",
];

function cleanUnique(items: string[], maxLen = 26): string[] {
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

export const BACKBONE_TROLL_NICKNAMES: string[] = cleanUnique(BACKBONE_TROLL_POOL);
const backboneSet = new Set(BACKBONE_TROLL_NICKNAMES.map((n) => n.toLocaleLowerCase("tr-TR")));

export const EXTRA_TROLL_NICKNAMES: string[] = cleanUnique(EXTRA_TROLL_POOL).filter(
  (n) => !backboneSet.has(n.toLocaleLowerCase("tr-TR")),
);
export const TROLL_NICKNAMES: string[] = [...BACKBONE_TROLL_NICKNAMES, ...EXTRA_TROLL_NICKNAMES];
const trollSet = new Set(TROLL_NICKNAMES.map((n) => n.toLocaleLowerCase("tr-TR")));

export const NORMAL_NICKNAMES: string[] = cleanUnique(NORMAL_POOL).filter(
  (n) => !trollSet.has(n.toLocaleLowerCase("tr-TR")),
);
const normSet = new Set(NORMAL_NICKNAMES.map((n) => n.toLocaleLowerCase("tr-TR")));

export const ANIME_NICKNAMES: string[] = cleanUnique(RARE_ANIME_POOL).filter(
  (n) => !trollSet.has(n.toLocaleLowerCase("tr-TR")) && !normSet.has(n.toLocaleLowerCase("tr-TR")),
);

export const AMBIENT_NICKNAMES: string[] = [
  ...TROLL_NICKNAMES,
  ...NORMAL_NICKNAMES,
  ...ANIME_NICKNAMES,
];

export type AmbientStage = "early" | "mid" | "late" | "climax";
export type AmbientBalanceTheme = "aggressive_clash" | "fortress_turtle" | "chaos_schemers" | "balanced_pro";

export interface AmbientPlayerSlot {
  seat: number;
  name: string;
  avatarId: string;
  aiProfileId: string;
}

export interface AmbientLobbyEntry extends PublicLobbySummary {
  isAmbient: true;
  spectateLocked: boolean;
  stage: AmbientStage;
  matchRound: number;
  balanceTheme: AmbientBalanceTheme;
  players: AmbientPlayerSlot[];
  seed: number;
  endsAt: number;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createAmbientRng(seed: number): () => number {
  return mulberry32(seed);
}

const BUCKET_MS = 15 * 60 * 1000;
const ROOM_CYCLE_MS = 14 * 60 * 1000;
const ROUND_STEP_MS = 28 * 1000;

export function getAmbientBucket(now = Date.now()): number {
  return Math.floor(now / BUCKET_MS);
}

function getTimeAwareTitleCandidates(host: string, hour: number, cap: number, spectateLocked: boolean): string[] {
  const universal: string[] = [
    "deneme123",
    "satranç mı oynuyonuz hızlı",
    "gel 1 el",
    "arkadaşlarla takılmaca",
    "yeni geldim kural anlatın",
    "hızlı el 25 sn",
    "keyfine masa",
    "bozkırda buluşma",
    "4 kutsal kapmaca",
    "çay içip oynuyoz",
    "sakin akın yok",
    "herkes serbest",
    "gelin bekliyoz",
    "rastgele açtım",
    "2 el atıp çıkıcam",
    "ciddi oynayan gelsin",
    "troll serbest",
    "usta kağanlar masası",
    "bir el daha",
    "bekleme yapma bas",
    "kralına kapışma",
    "deneme odası",
    "kimse kaçmasın",
    "sadece izlemeyin oynayın",
    `${host}'ın Odası`,
    `${host}'ın Seferi`,
    `${host} vs Herkes`,
    `${host} ile 1 El`,
  ];

  if (cap === 2) universal.push("1vs1 gel", "teke tek kapışma");
  if (spectateLocked) universal.push("kapalı arkadaş grubu", "sadece tanıdıklar");

  if (hour >= 22 || hour < 5) {
    universal.push("gece mesaisi 1 el", "uyumayanlar gelsin", "gece nöbeti");
  } else if (hour >= 6 && hour < 12) {
    universal.push("sabah çayı 1 el", "kahvaltı sonrası sefer");
  } else if (hour >= 17 && hour < 22) {
    universal.push("akşam seferi", "iş çıkışı 1 el");
  }
  return universal;
}

function pickUniqueWithRng<T>(arr: readonly T[], count: number, rng: () => number): T[] {
  const copy = [...arr];
  const out: T[] = [];
  const need = Math.min(count, copy.length);
  for (let i = 0; i < need; i++) {
    const idx = Math.floor(rng() * copy.length);
    out.push(copy[idx]);
    copy.splice(idx, 1);
  }
  return out;
}

function shuffleWithRng<T>(arr: T[], rng: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Hedef oranlar:
 * - ~%52 Kaliteli Trol (bel kemigi havuzu yüksek öncelikli)
 * - ~%42 Normal erkek/komutan isimleri (+ çok az sade kadın/prenses)
 * - ~%6 Nadir anime isimleri (ErenJAgger vb.)
 */
function pickHumanMixNicks(maxPlayers: number, usedNames: Set<string>, rng: () => number): string[] {
  const chosen: string[] = [];

  const drawFrom = (pool: string[]): string => {
    for (let tries = 0; tries < 25; tries++) {
      const candidate = pool[Math.floor(rng() * pool.length)];
      if (candidate && !usedNames.has(candidate)) {
        usedNames.add(candidate);
        return candidate;
      }
    }
    const fallback = TROLL_NICKNAMES.find((n) => !usedNames.has(n)) ?? `kagan${usedNames.size}`;
    usedNames.add(fallback);
    return fallback;
  };

  for (let i = 0; i < maxPlayers; i++) {
    const r = rng();
    if (r < 0.52) {
      // Bel kemiği trol isimlerine %45 iç öncelik ver ki her sayfada parlasınlar
      const pickBackbone = rng() < 0.45;
      chosen.push(drawFrom(pickBackbone ? BACKBONE_TROLL_NICKNAMES : EXTRA_TROLL_NICKNAMES));
    } else if (r < 0.94) {
      chosen.push(drawFrom(NORMAL_NICKNAMES));
    } else {
      chosen.push(drawFrom(ANIME_NICKNAMES));
    }
  }

  return shuffleWithRng(chosen, rng);
}

const THEME_DOCTRINES: Record<AmbientBalanceTheme, AiDoctrine[]> = {
  aggressive_clash: ["ultra_aggressive", "otk_hoarder", "bankruptor", "master_strategist"],
  fortress_turtle: ["fortress_master", "staller", "master_strategist", "machiavellian"],
  chaos_schemers: ["machiavellian", "ultra_aggressive", "bankruptor", "clueless"],
  balanced_pro: ["master_strategist", "fortress_master", "ultra_aggressive", "machiavellian", "otk_hoarder"],
};

function pickProfilesByTheme(theme: AmbientBalanceTheme, count: number, rng: () => number): AiProfile[] {
  const wantedDoctrines = THEME_DOCTRINES[theme];
  const chosen: AiProfile[] = [];
  const usedIds = new Set<string>();

  for (let i = 0; i < count; i++) {
    const doc = wantedDoctrines[i % wantedDoctrines.length];
    const candidates = AI_ROSTER.filter((p) => p.doctrine === doc && !usedIds.has(p.id));
    const pool = candidates.length > 0 ? candidates : AI_ROSTER.filter((p) => !usedIds.has(p.id));
    const pick = pool[Math.floor(rng() * pool.length)] ?? AI_ROSTER[i % AI_ROSTER.length];
    usedIds.add(pick.id);
    chosen.push(pick);
  }
  return chosen;
}

function randomCodeWithRng(rng: () => number): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) out += chars[Math.floor(rng() * chars.length)];
  return out;
}

export function generateStableAmbientLobbies(now = Date.now()): AmbientLobbyEntry[] {
  const bucket = getAmbientBucket(now);
  const hour = new Date(now).getHours();
  const macroRng = mulberry32(bucket * 2654435761);

  const countTable = [8, 9, 7, 8, 10, 9, 7, 8, 6, 9, 8, 10];
  const totalCount = countTable[bucket % countTable.length];

  const lockedCount = totalCount >= 9 ? 3 : 2;
  const lockedIndices = new Set<number>();
  while (lockedIndices.size < lockedCount) {
    lockedIndices.add(Math.floor(macroRng() * totalCount));
  }

  const presetCaps: Array<2 | 3 | 4 | 5> = [4, 4, 3, 2, 4, 5, 3, 4, 2, 4, 5];
  const themes: AmbientBalanceTheme[] = ["aggressive_clash", "fortress_turtle", "chaos_schemers", "balanced_pro"];

  const usedTitles = new Set<string>();
  const usedNames = new Set<string>();
  const entries: AmbientLobbyEntry[] = [];

  for (let i = 0; i < totalCount; i++) {
    // Her koltuk slotu kendi senkronize 14 dakikalık maç ömrüne sahiptir (tüm kullanıcılar aynı odanın başlangıç/bitişini aynı anda görür)
    const offset = i * 127_000;
    const roomEpoch = Math.floor((now + offset) / ROOM_CYCLE_MS);
    const elapsedMs = (now + offset) % ROOM_CYCLE_MS;
    const endsAt = now + (ROOM_CYCLE_MS - elapsedMs);
    const seed = ((roomEpoch * 2654435761) ^ ((i + 1) * 2246822519)) >>> 0;
    const roomRng = mulberry32(seed);

    const progress = elapsedMs / ROOM_CYCLE_MS;
    const stage: AmbientStage =
      progress < 0.22 ? "early" : progress < 0.56 ? "mid" : progress < 0.84 ? "late" : "climax";
    const matchRound = Math.max(2, 2 + Math.floor(elapsedMs / ROUND_STEP_MS));

    const cap = presetCaps[(i + roomEpoch) % presetCaps.length];
    const balanceTheme = themes[Math.floor(roomRng() * themes.length)];

    const nicks = pickHumanMixNicks(cap, usedNames, roomRng);
    const avatars = pickUniqueWithRng(TURKISH_AVATARS, cap, roomRng);
    const profiles = pickProfilesByTheme(balanceTheme, cap, roomRng);

    const seatIndices =
      cap === 2 ? [0, 3] : cap === 3 ? [0, 1, 3] : cap === 4 ? [0, 1, 2, 3] : [0, 1, 2, 3, 4];

    const players: AmbientPlayerSlot[] = seatIndices.map((seat, idx) => ({
      seat,
      name: nicks[idx] || `kağan${seat}`,
      avatarId: avatars[idx]?.id ?? "boru-han",
      aiProfileId: profiles[idx]?.id ?? "boru-han",
    }));

    const hostName = players[0].name;
    const spectateLocked = lockedIndices.has(i);
    const candidates = shuffleWithRng(getTimeAwareTitleCandidates(hostName, hour, cap, spectateLocked), roomRng);
    let pickedTitle = candidates.find((t) => !usedTitles.has(t.toLocaleLowerCase("tr-TR")));
    if (!pickedTitle) pickedTitle = `${hostName} Masası #${i + 1}`;
    usedTitles.add(pickedTitle.toLocaleLowerCase("tr-TR"));

    entries.push({
      code: randomCodeWithRng(roomRng),
      title: pickedTitle,
      hostName,
      mode: "normal",
      isPublic: true,
      fillWithAi: false,
      playerCount: cap,
      maxPlayers: cap,
      started: true,
      spectatorCount: spectateLocked ? 0 : Math.floor(roomRng() * 4),
      createdAt: now - elapsedMs,
      isAmbient: true,
      spectateLocked,
      stage,
      matchRound,
      balanceTheme,
      players,
      seed,
      endsAt,
    });
  }

  return entries;
}

export function refreshAmbientLobbies(_prev: AmbientLobbyEntry[]): AmbientLobbyEntry[] {
  return generateStableAmbientLobbies(Date.now());
}

export function applyAmbientMatchStageSnapshot(
  ambient: AmbientLobbyEntry,
  players: Player[],
  owners: Record<number, CityState>,
  holy: number[],
  deck: string[],
): {
  round: number;
  bankPool: number;
  turn: number;
  logs: string[];
} {
  // Temel tahta/şehir sahipliği odaya özgü deterministik seed ile kurulur, pozisyon/asker/tur ilerlemesi matchRound ile senkronize olur
  const baseRng = mulberry32((ambient.seed ^ 0xa53a9e17) >>> 0);
  const tickRng = mulberry32((ambient.seed ^ ((ambient.matchRound + 1) * 0x9e3779b9)) >>> 0);
  const activeSeats = ambient.players.map((p) => p.seat);
  const holySet = new Set(holy);
  const normalPool = shuffleWithRng(cityIds.filter((id) => !holySet.has(id)), baseRng);
  const holyPool = shuffleWithRng([...holy], baseRng);

  for (const seat of activeSeats) {
    const p = players[seat];
    if (!p) continue;
    const minHand = ambient.stage === "early" ? 2 : 3;
    const maxHand = ambient.stage === "early" ? 4 : MAX_HAND;
    const handCount = Math.min(deck.length, minHand + Math.floor(baseRng() * (maxHand - minHand + 1)));
    for (let k = 0; k < handCount; k++) {
      const cid = deck.pop();
      if (cid) p.hand.push(cid);
    }
    p.position = Math.floor(tickRng() * 36);
    if (ambient.stage === "early") {
      p.soldiers = 1850 + Math.floor(tickRng() * 9) * 100;
    } else if (ambient.stage === "mid") {
      p.soldiers = 1050 + Math.floor(tickRng() * 19) * 100;
    } else if (ambient.stage === "late") {
      p.soldiers = 750 + Math.floor(tickRng() * 24) * 100;
    } else {
      p.soldiers = 450 + Math.floor(tickRng() * 28) * 100;
    }
  }

  const assignHoly = (seat: number, count: number, fortify: boolean) => {
    for (let c = 0; c < count; c++) {
      const cid = holyPool.pop();
      if (cid === undefined) break;
      owners[cid].owner = seat;
      if (fortify && baseRng() < 0.65) {
        owners[cid].kale = true;
        owners[cid].kaleBonus = 1;
      }
      if (fortify && baseRng() < 0.35) {
        owners[cid].taht = true;
      }
    }
  };

  const shuffledSeats = shuffleWithRng([...activeSeats], baseRng);
  if (ambient.stage === "early") {
    if (shuffledSeats[0] !== undefined && baseRng() < 0.65) assignHoly(shuffledSeats[0], 1, false);
    for (const s of shuffledSeats) {
      const nCount = 1 + Math.floor(baseRng() * 2);
      for (let i = 0; i < nCount; i++) {
        const nid = normalPool.pop();
        if (nid !== undefined) owners[nid].owner = s;
      }
    }
  } else if (ambient.stage === "mid") {
    assignHoly(shuffledSeats[0], 2, true);
    if (shuffledSeats[1] !== undefined) assignHoly(shuffledSeats[1], 1, false);
    if (shuffledSeats[2] !== undefined && baseRng() < 0.6) assignHoly(shuffledSeats[2], 1, false);
    for (const s of shuffledSeats) {
      const nCount = 1 + Math.floor(baseRng() * 3);
      for (let i = 0; i < nCount; i++) {
        const nid = normalPool.pop();
        if (nid !== undefined) {
          owners[nid].owner = s;
          if (baseRng() < 0.25) {
            owners[nid].kale = true;
            owners[nid].kaleBonus = 1;
          }
        }
      }
    }
  } else if (ambient.stage === "late") {
    assignHoly(shuffledSeats[0], 3, true);
    if (shuffledSeats[1] !== undefined) assignHoly(shuffledSeats[1], 2 + (baseRng() < 0.45 ? 1 : 0), true);
    if (shuffledSeats[2] !== undefined) assignHoly(shuffledSeats[2], 1, false);
    for (const s of shuffledSeats) {
      const nCount = 2 + Math.floor(baseRng() * 2);
      for (let i = 0; i < nCount; i++) {
        const nid = normalPool.pop();
        if (nid !== undefined) {
          owners[nid].owner = s;
          if (baseRng() < 0.35) {
            owners[nid].kale = true;
            owners[nid].kaleBonus = 1;
          }
        }
      }
    }
  } else {
    assignHoly(shuffledSeats[0], 3, true);
    if (shuffledSeats[1] !== undefined) {
      assignHoly(shuffledSeats[1], activeSeats.length >= 3 && baseRng() < 0.6 ? 3 : 2, true);
    }
    if (shuffledSeats[2] !== undefined) assignHoly(shuffledSeats[2], 1, false);
    for (const s of shuffledSeats) {
      const nCount = 1 + Math.floor(baseRng() * 3);
      for (let i = 0; i < nCount; i++) {
        const nid = normalPool.pop();
        if (nid !== undefined) {
          owners[nid].owner = s;
          if (baseRng() < 0.45) {
            owners[nid].kale = true;
            owners[nid].kaleBonus = 1;
          }
        }
      }
    }
  }

  const logs: string[] = [];
  const cityListOwned = cityIds.filter((id) => owners[id].owner !== null);
  for (let i = 0; i < Math.min(6, cityListOwned.length); i++) {
    const cid = cityListOwned[i];
    const oSeat = owners[cid].owner!;
    const plName = players[oSeat]?.name ?? "Kağan";
    const isH = holySet.has(cid);
    logs.push(
      isH
        ? `⭐ ${plName}, Kutsal Şehir ${boardData[cid].name} topraklarını fethetti!`
        : `🏰 ${plName}, ${boardData[cid].name} şehrini sancağına kattı.`,
    );
  }
  const randSeat = activeSeats[Math.floor(tickRng() * activeSeats.length)];
  const randName = players[randSeat]?.name ?? "Kağan";
  logs.unshift(
    ambient.stage === "climax" || ambient.stage === "late"
      ? `⚔️ ${randName} son hamlelerle 4 Kutsal Şehir hedefine iyice yaklaştı!`
      : `🎲 ${randName} yeni hamle için zar sırasına geçti (Tur ${ambient.matchRound}).`,
  );

  const bankPool =
    ambient.stage === "early"
      ? 2800 + Math.floor(tickRng() * 5) * 100
      : ambient.stage === "mid"
        ? 2100 + Math.floor(tickRng() * 14) * 100
        : 1500 + Math.floor(tickRng() * 24) * 100;

  const turn = activeSeats[ambient.matchRound % activeSeats.length] ?? activeSeats[0];
  return { round: ambient.matchRound, bankPool, turn, logs };
}

export interface QuickMatchOpponentSlot {
  seat: number;
  name: string;
  avatarId: string;
  aiProfileId: string;
  isVisibleAi: boolean; // false -> gerçek oyuncu gibi görünür (YZ rozeti gizli), true -> Tengrî YZ olarak görünür
}

/**
 * Hızlı Maç eşleşmesi için gerçekçi rakip kadrosu üretir:
 * - Bazen tamamı gerçek nickli (0 YZ rozeti)
 * - Bazen 1-2 gerçek + 1-2 Tengrî YZ karışımı
 */
export function generateQuickMatchRoster(capacity: 3 | 4 | 5, humanName: string, humanAvatarId: string): QuickMatchOpponentSlot[] {
  const rivalSeats = capacity === 3 ? [0, 1] : capacity === 4 ? [0, 1, 2] : [0, 1, 2, 4];
  const blendRoll = Math.random();

  // Kaç koltuğun açıkça YZ görüneceğini seç (çoğunlukla 0 veya 1, 5 kişilikte bazen 2)
  let visibleAiCount = 0;
  if (blendRoll < 0.45) {
    visibleAiCount = 0; // Tamamı gerçek görünümlü!
  } else if (blendRoll < 0.8) {
    visibleAiCount = 1; // Örn: 2 gerçek + 1 YZ veya 3 gerçek + 1 YZ
  } else {
    visibleAiCount = capacity >= 5 ? 2 : Math.min(2, rivalSeats.length - 1);
  }

  const usedNames = new Set<string>([humanName.trim().toLocaleLowerCase("tr-TR")]);
  const usedAvatars = new Set<string>([humanAvatarId]);
  const aiFlags = rivalSeats.map((_, idx) => idx < visibleAiCount);
  // Karıştır ki YZ her zaman aynı koltukta olmasın
  for (let i = aiFlags.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [aiFlags[i], aiFlags[j]] = [aiFlags[j], aiFlags[i]];
  }

  const slots: QuickMatchOpponentSlot[] = [];
  for (let i = 0; i < rivalSeats.length; i++) {
    const seat = rivalSeats[i];
    const isVisAi = aiFlags[i];

    // Her koltuğa farklı bir AI kişiliği seç
    const profCandidates = AI_ROSTER.filter((p) => !usedAvatars.has(p.avatarId));
    const prof = (profCandidates.length > 0 ? profCandidates : AI_ROSTER)[
      Math.floor(Math.random() * (profCandidates.length > 0 ? profCandidates.length : AI_ROSTER.length))
    ];

    if (isVisAi) {
      usedAvatars.add(prof.avatarId);
      usedNames.add(prof.name.toLocaleLowerCase("tr-TR"));
      slots.push({
        seat,
        name: prof.name,
        avatarId: prof.avatarId,
        aiProfileId: prof.id,
        isVisibleAi: true,
      });
    } else {
      // Gerçekçi oyuncu nicki seç (%52 trol, %42 normal, %6 anime)
      const r = Math.random();
      const pool =
        r < 0.52
          ? Math.random() < 0.45
            ? BACKBONE_TROLL_NICKNAMES
            : EXTRA_TROLL_NICKNAMES
          : r < 0.94
            ? NORMAL_NICKNAMES
            : ANIME_NICKNAMES;

      let nick = pool[Math.floor(Math.random() * pool.length)] || `kağan${seat}`;
      let guard = 0;
      while (usedNames.has(nick.toLocaleLowerCase("tr-TR")) && guard < 20) {
        nick = TROLL_NICKNAMES[Math.floor(Math.random() * TROLL_NICKNAMES.length)] || `oyuncu${seat}${guard}`;
        guard++;
      }
      usedNames.add(nick.toLocaleLowerCase("tr-TR"));

      const avCandidates = TURKISH_AVATARS.filter((a) => !usedAvatars.has(a.id));
      const av = (avCandidates.length > 0 ? avCandidates : TURKISH_AVATARS)[
        Math.floor(Math.random() * (avCandidates.length > 0 ? avCandidates.length : TURKISH_AVATARS.length))
      ];
      usedAvatars.add(av.id);

      slots.push({
        seat,
        name: nick,
        avatarId: av.id,
        aiProfileId: prof.id,
        isVisibleAi: false,
      });
    }
  }

  return slots;
}
