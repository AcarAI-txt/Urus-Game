import { AI_ROSTER, type AiDoctrine, type AiProfile } from "./aiEngine";
import { TURKISH_AVATARS } from "./avatarsData";
import { boardData, cityIds, MAX_HAND, type CityState, type Player } from "./boardData";
import type { PublicLobbySummary } from "./multiplayer";

// ~%35 Erkek ağırlıklı normal isimler + Türk komutanlar (az sayıda sıradan kadın ismi, abartı rakam yok)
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
  "ercan", "alpay", "altan", "arman", "aybars", "berk", "berkant", "caglar",
  "demir", "dogan", "efecan", "egemen", "ekrem", "ender", "engin", "eray",
  "erkan", "erman", "erol", "ersin", "ferdi", "firat", "gokalp", "gorkem",
  "guven", "haluk", "hamdi", "hayri", "hikmet", "huseyin", "ihsan", "ilhan",
  "ilyas", "irfan", "iskender", "izzet", "kagan", "kamil", "kartal", "kayra",
  "kenan", "kivanc", "korhan", "korkmaz", "korkut", "kudret", "kursat", "kutlu",
  "mesut", "mikail", "mirac", "muhsin", "murathan", "musa", "muzaffer", "nadir",
  "nedim", "necdet", "nevzat", "nizam", "nurettin", "nusret", "okay", "olcay",
  "orçun", "polat", "rasim", "recai", "ridvan", "rifat", "rustem", "sadik",
  "sahin", "sami", "sarp", "savas", "seckin", "sedat", "selimhan", "semih",
  "serhat", "sinanhan", "suleyman", "tahir", "tamer", "taylan", "tekin", "teoman",
  "toprak", "toygar", "tufan", "tugay", "tugrul", "turan", "turgay", "turhan",
  "ufuk", "ulas", "umit", "unal", "veysel", "yahya", "yalcin", "yaman",
  "yilmaz", "Sahipkıran Timur", "trabzoonnnnn", "Sultan Sancar", "Kılıçarslan",
  "Ertuğrul", "Süleyman Şah", "Battal Gazi", "Çaka Bey", "Piri Reis", "Kürşad",
  "Börü Han", "Bilge Kağan", "Tonyukuk", "Oğuz Kağan", "Attila", "Balamir",
  // Çok az sayıda sade kadın ismi
  "zeynep", "elif", "defne", "irem", "cemre", "melis", "selin",
];

// ~%20 Prenses / Anime / Stilize Oyuncu İsimleri (nadiren * veya nokta/rakam)
const ANIME_STYLISH_POOL: string[] = [
  "Prenses", "Prenses*", "AyPrensesi", "Kraliçe", "Prenses Naz", "KediKız",
  "Mikasa", "ZeroTwo", "Nezuko", "Sakura", "Asuna", "Hinata", "Yor", "Nami",
  "Robin", "Akame", "Tsunade", "Violet", "Rem", "MaiSakurajima",
  "Levi", "Itachi", "Gojo", "Sasuke", "Naruto", "Goku", "Luffy", "Zoro",
  "Eren", "Tanjiro", "Killua", "Kaneki", "Madara", "Sukuna", "Saitama",
  "Kakashi", "Minato", "Shanks", "Ace", "Vegeta", "Gohan", "Inosuke",
  "Zenitsu", "Giyu", "Rengoku", "Aizen", "Ichigo", "Ulquiorra", "Byakuya",
  "Kenpachi", "Lelouch", "LightYagami", "Ryuk", "Alucard", "Guts", "Thorfinn",
  "Baki", "Yujiro", "Hisoka", "Kurapika", "Chrollo", "RoyMustang", "EdwardElric",
  "Spike", "Senku", "Asta", "Yuno", "Sukuna*", "Gojo*", "Itachi*", "Levi*",
  "BAŞQENTLİ0.6", "K*zılKurt", "Gölge*", "Alp.Han", "Yalnız*Efe", "Bozkır*Bey",
  "Mert*K", "Tuna.K", "Börü*", "Aybars*", "Oğuz.Bey", "Timur*", "Selim.Han",
  "Cenk*", "Arda*", "Ziya.Bey", "Burak*", "Poyraz*", "Kaan34", "Furkan61",
];

// ~%45 Gerçekçi İnsan Beyni Trol / Espri / Sokak Nickleri
const TROLL_POOL: string[] = [
  "susçakarım",
  "akın atma lan",
  "hayırlısı be gülüm",
  "abi 1 lira",
  "gel kuçu kuçu",
  "tak tak tak kapıda porro",
  "kızkaçıran",
  "peynirli poğaça",
  "susamlı simit",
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
  "abi yapma gözünü seveyim",
  "anne terliği",
  "kafam güzel dünya güzel",
  "salça ekmek",
  "sokak lambası",
  "durakta bekleyen",
  "sana ne kardeşim",
  "naber müdür",
  "dayı bir dur",
  "ne bakıyon",
  "sen hayırdır",
  "zarlar hileli",
  "bu el benim",
  "şakam yok ciddiyim",
  "göbekli batman",
  "mahalle muhtarı",
  "kahveci çırağı",
  "çeyrek altın",
  "bi bitmediniz",
  "yeter artık",
  "banane ya",
  "oldu mu şimdi",
  "böyle iş mi olur",
  "iki ekmek bir süt",
  "sabaha kadar burdayız",
  "düğün pilavı",
  "tavuk döner ayran",
  "halay başı",
  "köyün delisi",
  "bakkal çırağı",
  "tüpgazcı",
  "otopark mafyası",
  "apartman yöneticisi",
  "aidat ödenmedi",
  "kargo şubede kaldı",
  "kedim klavyeye bastı",
  "annem çağırıyor",
  "şarjım bitti",
  "uyumam lazım",
  "nerdesin aşkım",
  "prenses berkecan",
  "çaydanlık",
  "limon kolonyası",
  "uzun yol şoförü",
  "çekirdek çitleyen",
  "kapıcı veysel",
  "manav rıza",
  "kasap haydar",
  "berber kemal",
  "taksici osman",
  "kaldırım mühendisi",
  "akbil basmadım",
  "arka kapıdan in",
  "orta kapı lütfen",
  "kaptan müsait bi yerde",
  "kendi düşen ağlamaz",
  "bize her yer trabzon",
  "mantı açtım gel",
  "börek soğumasın",
  "çay soğudu be",
  "kahve köpüksüz",
  "şekersiz türk kahvesi",
  "falda ne çıktı",
  "nazar değdi",
  "tahtaya vur",
  "aman nazar değmesin",
  "elma şekeri",
  "pamuk şeker",
  "leblebi tozu",
  "gazozuna",
  "taso koleksiyoncusu",
  "yarım saat daha",
  "sürem bitti abi",
  "yazıcı bozuk",
  "patron kızacak",
  "pazarlık sünnettir",
  "son fiyat ne olur",
  "ciddi alıcıyım",
  "ölücü gelmesin",
  "sahibinden tertemiz",
  "boyasız değişensiz",
  "vites boşta",
  "el freni çek",
  "dörtlüleri yak",
  "korna çalma",
  "sağa çek dayı",
  "kettle yine bozuldu",
  "makarna haşlayan",
  "ketçap sık",
  "mayonez yok mu",
  "turşu suyunu iç",
  "limon sıksana",
  "nar ekşili",
  "ayranım döküldü",
  "tostumu yedim",
  "pilav üstü kuru",
  "kokoreççi",
  "şırdancı",
  "ciğerci ahmet",
  "çiğköfteci ali",
  "dürümcü emmi",
  "lahmacun arası",
  "künefe fırında",
  "sütlaç yanmış",
  "menemen soğanlı",
  "soğansız yiyen",
  "karpuz kestim gel",
  "erik tuzla",
  "vişneli soda",
  "gazoz kapağı",
  "soba üstü kestane",
  "kalorifer peteği",
  "balkonda mangal",
  "apartman teyzesi",
  "perdeyi çeken",
  "asansörde kalan",
  "zil çalıp kaçan",
  "kapıdaki kedi",
  "süt içen tekir",
  "kangal saldım",
  "horoz öttü",
  "alarmı erteledim",
  "uyuyakaldım",
  "sınavdan kaldım",
  "büte kaldım",
  "kanaat notu",
  "arka beşli",
  "kopya çekme",
  "hoca bakıyor",
  "zil çalsın artık",
  "kantinden tost",
  "suyu ver kanka",
  "kira zamanı",
  "fatura geldi",
  "internet kesik",
  "modem fişini çek",
  "ping 999",
  "fps 12",
  "dondu kaldı",
  "fare pili bitti",
  "kulaklık bozuk",
  "sesim geliyomu",
  "mikrofon açık kalmış",
  "pardon kanka",
  "yanlış tuşa bastım",
  "el kaydı",
  "zar tutma birader",
  "hile yapma",
  "bu el şanssızım",
  "çift altı atarım",
  "hep yek geldi",
  "şanssız bedevi",
  "kutup ayısı",
  "kutsalı bırak",
  "akın atma döverim",
  "saldırma lütfen",
  "barışalım mı",
  "şaka yaptım",
  "pusuda bekliyorum",
  "dikkat et arkandayım",
  "vergi memuru",
  "maliye geldi",
  "tapu kadastro",
  "belediye çalışıyor",
  "yol çalışması var",
  "radara yakalandık",
  "ehliyet ruhsat",
  "camı aç sıcak",
  "klima bozuk",
  "yorgan savaşı",
  "uyku tutmadı",
  "son bir el",
  "cidden yatıyorum",
  "annem fişi çekti",
  "baba parası",
  "maaş yattı mı",
  "cüzdan boş",
  "temassız çekmiyor",
  "şifre neydi",
  "unuttum valla",
  "kafam karıştı",
  "hangisi ben",
  "kim kazandı",
  "ben izliyorum",
  "seyirci kalmam",
  "alkışlayın gençler",
  "eyvallah reis",
  "canın sağolsun",
  "hakkını helal et",
  "küsme hemen",
  "yeni indirdim",
  "ilk oyunum",
  "nasıl oynanıyor",
  "zar nerden atılıyor",
  "bana bırakın",
  "ben hallederim",
  "rahat ol",
  "kasma bu kadar",
  "çay var mı",
  "demli olsun",
  "iki şekerli",
  "ince belli",
  "okey dörtlüsü",
  "papaz kaçtı",
  "kış geldi",
  "ayaz vurdu",
  "soğuk espri",
  "komik misin sen",
  "ciddiyet lütfen",
  "sessiz olun",
  "odaklandım",
  "doksandan astı",
  "ofsayt yok",
  "hakem satılık",
  "penaltı değil",
  "sarı kart",
  "davulcu vedat",
  "zurnacı kemal",
  "oyun bozan",
  "küsen çocuk",
  "topunu alıp giden",
  "mahalle maçı",
  "kale direği taş",
  "atan alır",
  "kaleci değiş",
  "defans yapın",
  "kaleyi kilitle",
  "duvar gibi adam",
  "deli dumrul*",
  "keloğlan",
  "nasreddin hoca",
  "tuzsuz bekir",
  "tosun paşa",
  "badi ekrem",
  "tulum hayri",
  "mahmut hoca",
  "gulyabani",
  "hınkır münkür",
  "al bastı",
  "racon keser",
  "ismail abi",
  "erdal bakkal",
  "terlikli kahraman",
  "pijamalı savaşçı",
  "kumanda benim",
  "televizyon bozuk",
  "çekmiyor burası",
  "şebeke gitti",
  "uçak modu",
  "sessize al",
  "japon yapıştırıcısı",
  "tesisatçı geldi",
  "çekiç getir",
  "tornavida nerde",
  "vida arttı",
  "çalışıyorsa dokunma",
  "elleme bozarsın",
  "bi şey denicem",
  "eyvah bozuldu",
  "ben yapmadım",
  "kedi yaptı",
  "masum köylü",
  "kahraman manav",
  "uçan tüpçü",
  "hızlı kurye",
  "sıcak pizza",
  "soğumuş lahmacun",
  "ekstra acılı",
  "bol sarımsaklı",
  "tuzsuz çekirdek",
  "kabuklu fıstık",
  "tencere yuvarlandı",
  "süt dökmüş kedi",
  "kuyruğu dik tut",
  "armut piş ağzıma düş",
  "bıçak kemiğe dayandı",
  "sabır taşı çatladı",
  "bardak taştı",
  "kafam attı",
  "gülmekten öldüm",
  "karnıma ağrı girdi",
  "nefesim kesildi",
  "su içip geliyom",
  "kapıyı çaldılar",
  "kurye geldi bekle",
  "bi dk afk",
  "geldim devam",
  "hazırım bas",
  "başlat artık",
  "hadi seri",
  "uyudun mu kurucu",
  "elini çabuk tut",
  "düşünme bu kadar",
  "satranç mı bu",
  "altı üstü zar",
  "ne kastın be",
  "rahat oyna kanka",
  "sal şurayı",
  "ver o şehri",
  "al senin olsun",
  "helali hoş olsun",
  "gözüm yok valla",
  "ben öylesine girdim",
  "vakit öldürmece",
  "vaktim bol",
  "işsizim bugün",
  "tatil modu",
  "pazar sendromu",
  "kahve molası",
  "klima 16 derece",
  "battaniye altı",
  "yastık kavgası",
  "matkap sabah 8",
  "elektrik kesildi",
  "mum yaktık",
  "şarj yüzde 4",
  "kanepe keyfi",
  "kaktüs bakıcısı",
  "balığım boğuldu",
  "kaplumbağam kaçtı",
  "papağan küstü",
  "martıya simit",
  "vapurda çay",
  "trafik kilit",
  "metrobüste yer var",
  "koltuk kapmaca",
  "cam kenarı benim",
  "muavin bey su",
  "mola 15 dakika",
  "otobüs kalktı",
  "valiz kayboldu",
  "anahtar içeride",
  "kapıda kaldım",
  "yangın merdiveni",
  "komşudan tuz",
  "misafir çocuğu",
  "oyununu sildim",
  "terlik sesi geldi",
  "uyuyor numarası",
  "yakalandık be",
  "tüh be kardeşim",
  "şansa bak",
  "talihsizim ben",
  "kara kedi geçti",
  "tuz döküldü",
  "ayna kırıldı",
  "yine sıfır çektik",
  "bakkal defteri",
  "veresiye yaz abi",
  "kredi kartı patladı",
  "ekstre geldi kaç",
  "vergi dairesi",
  "sıra bende abi",
  "vezne 4 lütfen",
  "sistem çöktü",
  "yarın gelin",
  "öğle arası kapalı",
  "imza eksik",
  "fotokopi nerde",
  "ikametgah lazım",
  "saçın kötü çıkmış",
  "vize reddi yedim",
  "bilet yandı",
  "açık büfe canavarı",
  "şezlong kavgası",
  "amele yanığı",
  "denizanası çarptı",
  "simitle yüzüyorum",
  "kolluk taktım",
  "dalga geldi kaç",
  "dondurma düştü",
  "külah kırıldı",
  "haşlanmış mısır",
  "midye dolma",
  "ramazan pidesi",
  "kavurmalı tost",
  "karışık kumru",
  "patso seven adam",
  "kelle paça",
  "işkembe sarımsaklı",
  "mercimek candır",
  "tarçınlı salep",
  "soğuk baklava",
  "puding dibi sıyıran",
];

function cleanUnique(items: string[], maxLen = 24): string[] {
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

export const NORMAL_NICKNAMES: string[] = cleanUnique(NORMAL_POOL);
const normSet = new Set(NORMAL_NICKNAMES.map((n) => n.toLocaleLowerCase("tr-TR")));
export const ANIME_STYLISH_NICKNAMES: string[] = cleanUnique(ANIME_STYLISH_POOL).filter(
  (n) => !normSet.has(n.toLocaleLowerCase("tr-TR")),
);
const styleSet = new Set(ANIME_STYLISH_NICKNAMES.map((n) => n.toLocaleLowerCase("tr-TR")));
export const TROLL_NICKNAMES: string[] = cleanUnique(TROLL_POOL).filter(
  (n) => !normSet.has(n.toLocaleLowerCase("tr-TR")) && !styleSet.has(n.toLocaleLowerCase("tr-TR")),
);
export const AMBIENT_NICKNAMES: string[] = [
  ...NORMAL_NICKNAMES,
  ...ANIME_STYLISH_NICKNAMES,
  ...TROLL_NICKNAMES,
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
}

/** Deterministik PRNG: Her 15 dakikalık zaman diliminde aynı stabil lobi listesini üretir. */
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

const BUCKET_MS = 15 * 60 * 1000; // Her 15 dakikada yavaş, gerçekçi değişim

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

/** Hedef oranlar: ~%45 trol, ~%35 normal/komutan, ~%20 anime/prenses/stil */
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
    const fallback = NORMAL_NICKNAMES.find((n) => !usedNames.has(n)) ?? `kagan${usedNames.size}`;
    usedNames.add(fallback);
    return fallback;
  };

  // Odaların bir kısmı ciddi normal, çoğu karma (%45 trol + %35 normal + %20 anime/prenses)
  const roomTypeRoll = rng();
  for (let i = 0; i < maxPlayers; i++) {
    const r = rng();
    if (roomTypeRoll < 0.22) {
      // Ciddi normal + bazen 1 anime
      chosen.push(drawFrom(r < 0.8 ? NORMAL_POOL : ANIME_STYLISH_POOL));
    } else {
      if (r < 0.45) chosen.push(drawFrom(TROLL_NICKNAMES));
      else if (r < 0.8) chosen.push(drawFrom(NORMAL_NICKNAMES));
      else chosen.push(drawFrom(ANIME_STYLISH_NICKNAMES));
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

/**
 * Her zaman saate uygun özgün başlıklarla 7–10 (bazen ±1) arası stabil lobi üretir.
 * Aynı sayfada aynı oda adı asla iki kez çıkmaz; 2-3 oda izlemeye kapalı (🔒) görünür.
 */
export function generateStableAmbientLobbies(now = Date.now()): AmbientLobbyEntry[] {
  const bucket = getAmbientBucket(now);
  const hour = new Date(now).getHours();
  const rng = mulberry32(bucket * 2654435761);

  // Zaman penceresine göre yavaş dalgalanan lobi sayısı (7..10 arası, nadir 6 veya 11)
  const countTable = [8, 9, 7, 8, 10, 9, 7, 8, 6, 9, 8, 10];
  const totalCount = countTable[bucket % countTable.length];

  // Her listede 2 veya 3 oda izlemeye kapalı ("Kapalı Oda")
  const lockedCount = totalCount >= 9 ? 3 : 2;
  const lockedIndices = new Set<number>();
  while (lockedIndices.size < lockedCount) {
    lockedIndices.add(Math.floor(rng() * totalCount));
  }

  const presetCaps: Array<2 | 3 | 4 | 5> = [4, 4, 3, 2, 4, 5, 3, 4, 2, 4, 5];
  const presetStages: AmbientStage[] = ["climax", "mid", "early", "late", "mid", "climax", "early", "late", "mid", "late"];
  const themes: AmbientBalanceTheme[] = ["aggressive_clash", "fortress_turtle", "chaos_schemers", "balanced_pro"];

  const usedTitles = new Set<string>();
  const usedNames = new Set<string>();
  const entries: AmbientLobbyEntry[] = [];

  for (let i = 0; i < totalCount; i++) {
    const cap = presetCaps[(i + bucket) % presetCaps.length];
    const stage = presetStages[(i + bucket * 3) % presetStages.length];
    const balanceTheme = themes[Math.floor(rng() * themes.length)];
    const matchRound =
      stage === "early"
        ? 3 + Math.floor(rng() * 3)
        : stage === "mid"
          ? 7 + Math.floor(rng() * 6)
          : stage === "late"
            ? 13 + Math.floor(rng() * 5)
            : 18 + Math.floor(rng() * 6);

    const nicks = pickHumanMixNicks(cap, usedNames, rng);
    const avatars = pickUniqueWithRng(TURKISH_AVATARS, cap, rng);
    const profiles = pickProfilesByTheme(balanceTheme, cap, rng);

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
    const candidates = shuffleWithRng(getTimeAwareTitleCandidates(hostName, hour, cap, spectateLocked), rng);
    let pickedTitle = candidates.find((t) => !usedTitles.has(t.toLocaleLowerCase("tr-TR")));
    if (!pickedTitle) pickedTitle = `${hostName} Masası #${i + 1}`;
    usedTitles.add(pickedTitle.toLocaleLowerCase("tr-TR"));

    entries.push({
      code: randomCodeWithRng(rng),
      title: pickedTitle,
      hostName,
      mode: "normal",
      isPublic: true,
      fillWithAi: false,
      playerCount: cap,
      maxPlayers: cap,
      started: true,
      spectatorCount: spectateLocked ? 0 : Math.floor(rng() * 4),
      createdAt: bucket * BUCKET_MS - matchRound * 42_000,
      isAmbient: true,
      spectateLocked,
      stage,
      matchRound,
      balanceTheme,
      players,
    });
  }

  return entries;
}

/** Geriye dönük sarmalayıcı: sayfa içinde sadece zaman dilimi değişince güncellenir, zıplamaz. */
export function refreshAmbientLobbies(_prev: AmbientLobbyEntry[]): AmbientLobbyEntry[] {
  return generateStableAmbientLobbies(Date.now());
}

/**
 * İzlemeye girilen ortam lobisi için aşamasına göre (erken/orta/son düzlük/final eşiği)
 * gerçekçi başlangıç el kartları, Kutsal Şehir dağılımı, askerler ve Vakayiname geçmişi hazırlar.
 */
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
  const rng = () => Math.random();
  const activeSeats = ambient.players.map((p) => p.seat);
  const holySet = new Set(holy);
  const normalPool = shuffleWithRng(cityIds.filter((id) => !holySet.has(id)), rng);
  const holyPool = shuffleWithRng([...holy], rng);

  for (const seat of activeSeats) {
    const p = players[seat];
    if (!p) continue;
    const minHand = ambient.stage === "early" ? 2 : 3;
    const maxHand = ambient.stage === "early" ? 4 : MAX_HAND;
    const handCount = Math.min(deck.length, minHand + Math.floor(Math.random() * (maxHand - minHand + 1)));
    for (let k = 0; k < handCount; k++) {
      const cid = deck.pop();
      if (cid) p.hand.push(cid);
    }
    p.position = Math.floor(Math.random() * 36);
    if (ambient.stage === "early") {
      p.soldiers = 1850 + Math.floor(Math.random() * 9) * 100;
    } else if (ambient.stage === "mid") {
      p.soldiers = 1050 + Math.floor(Math.random() * 19) * 100;
    } else if (ambient.stage === "late") {
      p.soldiers = 750 + Math.floor(Math.random() * 24) * 100;
    } else {
      p.soldiers = 450 + Math.floor(Math.random() * 28) * 100;
    }
  }

  const assignHoly = (seat: number, count: number, fortify: boolean) => {
    for (let c = 0; c < count; c++) {
      const cid = holyPool.pop();
      if (cid === undefined) break;
      owners[cid].owner = seat;
      if (fortify && Math.random() < 0.65) {
        owners[cid].kale = true;
        owners[cid].kaleBonus = 1;
      }
      if (fortify && Math.random() < 0.35) {
        owners[cid].taht = true;
      }
    }
  };

  const shuffledSeats = shuffleWithRng([...activeSeats], rng);
  if (ambient.stage === "early") {
    if (shuffledSeats[0] !== undefined && Math.random() < 0.65) assignHoly(shuffledSeats[0], 1, false);
    for (const s of shuffledSeats) {
      const nCount = 1 + Math.floor(Math.random() * 2);
      for (let i = 0; i < nCount; i++) {
        const nid = normalPool.pop();
        if (nid !== undefined) owners[nid].owner = s;
      }
    }
  } else if (ambient.stage === "mid") {
    assignHoly(shuffledSeats[0], 2, true);
    if (shuffledSeats[1] !== undefined) assignHoly(shuffledSeats[1], 1, false);
    if (shuffledSeats[2] !== undefined && Math.random() < 0.6) assignHoly(shuffledSeats[2], 1, false);
    for (const s of shuffledSeats) {
      const nCount = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < nCount; i++) {
        const nid = normalPool.pop();
        if (nid !== undefined) {
          owners[nid].owner = s;
          if (Math.random() < 0.25) {
            owners[nid].kale = true;
            owners[nid].kaleBonus = 1;
          }
        }
      }
    }
  } else if (ambient.stage === "late") {
    assignHoly(shuffledSeats[0], 3, true);
    if (shuffledSeats[1] !== undefined) assignHoly(shuffledSeats[1], 2 + (Math.random() < 0.45 ? 1 : 0), true);
    if (shuffledSeats[2] !== undefined) assignHoly(shuffledSeats[2], 1, false);
    for (const s of shuffledSeats) {
      const nCount = 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < nCount; i++) {
        const nid = normalPool.pop();
        if (nid !== undefined) {
          owners[nid].owner = s;
          if (Math.random() < 0.35) {
            owners[nid].kale = true;
            owners[nid].kaleBonus = 1;
          }
        }
      }
    }
  } else {
    assignHoly(shuffledSeats[0], 3, true);
    if (shuffledSeats[1] !== undefined) {
      assignHoly(shuffledSeats[1], activeSeats.length >= 3 && Math.random() < 0.6 ? 3 : 2, true);
    }
    if (shuffledSeats[2] !== undefined) assignHoly(shuffledSeats[2], 1, false);
    for (const s of shuffledSeats) {
      const nCount = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < nCount; i++) {
        const nid = normalPool.pop();
        if (nid !== undefined) {
          owners[nid].owner = s;
          if (Math.random() < 0.45) {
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
  const randSeat = activeSeats[Math.floor(Math.random() * activeSeats.length)];
  const randName = players[randSeat]?.name ?? "Kağan";
  logs.unshift(
    ambient.stage === "climax" || ambient.stage === "late"
      ? `⚔️ ${randName} son hamlelerle 4 Kutsal Şehir hedefine iyice yaklaştı!`
      : `🎲 ${randName} yeni hamle için zar sırasına geçti (Tur ${ambient.matchRound}).`,
  );

  const bankPool =
    ambient.stage === "early"
      ? 2800 + Math.floor(Math.random() * 5) * 100
      : ambient.stage === "mid"
        ? 2100 + Math.floor(Math.random() * 14) * 100
        : 1500 + Math.floor(Math.random() * 24) * 100;

  const turn = activeSeats[Math.floor(Math.random() * activeSeats.length)] ?? activeSeats[0];
  return { round: ambient.matchRound, bankPool, turn, logs };
}
