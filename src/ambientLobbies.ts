import { AI_ROSTER, type AiDoctrine, type AiProfile } from "./aiEngine";
import { TURKISH_AVATARS } from "./avatarsData";
import { boardData, cityIds, MAX_HAND, type CityState, type Player } from "./boardData";
import type { PublicLobbySummary } from "./multiplayer";

// Sayısız, alt çizgisiz, doğal Türk oyuncu isimleri (~350+)
const SEED_NORMAL_NICKS: string[] = [
  "yusuf", "haydar", "emre", "ahmet", "mehmet", "mustafa", "furkan", "ziya",
  "oguzhan", "omer", "faruk", "burak", "mert", "mertcan", "kerem", "alperen",
  "batuhan", "kadir", "enes", "hasan", "ibrahim", "tolga", "kaan", "berke",
  "arda", "yasin", "tarik", "selim", "selimhan", "emirhan", "serdar", "cengiz",
  "onur", "umut", "umutcan", "volkan", "sinan", "gokhan", "taha", "samet",
  "ramazan", "harun", "ismail", "recep", "hamza", "halil", "yunus", "erdem",
  "oguz", "fatih", "kemal", "zeynep", "elif", "elifnur", "ece", "ayse",
  "melis", "defne", "beyza", "sude", "irem", "berna", "cemre", "gamze",
  "busra", "merve", "kubra", "hilal", "damla", "nisanur", "aslihan", "selin",
  "deniz", "doruk", "dorukhan", "bartu", "poyraz", "tuna", "tunahan", "metehan",
  "kutay", "orkun", "ugur", "ugurcan", "koray", "hakan", "levent", "nihat",
  "osman", "orhan", "murat", "tuncay", "cagatay", "baris", "tayfun", "cenk",
  "ilkay", "ferhat", "cihan", "mahmut", "bekir", "salih", "adem", "eyup",
  "bilal", "talha", "resul", "sabri", "berkay", "dogukan", "batu", "emircan",
  "sefa", "eren", "efe", "boran", "ilker", "serkan", "evren", "ergun",
  "metin", "taner", "suat", "niyazi", "zeki", "fehmi", "sadi", "kazim",
  "necip", "refik", "galip", "selcuk", "bayram", "ozgur", "ozan", "caner",
  "soner", "zafer", "yener", "kubilay", "cemal", "celal", "necat", "vedat",
  "oktay", "alp", "timur", "baybars", "alparslan", "yavuz", "ilteris", "bumin",
  "tarkan", "bamsi", "konuralp", "turgut", "akcakoca", "meliksah", "karahan", "utku",
  "anil", "ege", "emir", "yigit", "kerim", "berat", "ali", "veli",
  "can", "ozkan", "erhan", "ercan", "eylul", "su", "naz", "ipek",
  "derya", "duygu", "esra", "funda", "gizem", "hande", "ilayda", "kardelen",
  "lale", "mine", "neslihan", "ozge", "pelin", "ruya", "seda", "tugba",
  "yagmur", "zehra", "asli", "bahar", "ceren", "dilara", "eda", "fatma",
  "gozde", "hazal", "irmak", "kivilcim", "leyla", "melike", "nihan", "oyku",
  "pinar", "revna", "simge", "tuba", "yaprak", "zerrin", "alpay", "altan",
  "arman", "atahan", "aybars", "berk", "berkant", "birkan", "buğra", "caglar",
  "cankut", "demir", "devrim", "dogan", "efecan", "egemen", "ekrem", "elvan",
  "ender", "enescan", "engin", "eray", "erdinc", "erkan", "erman", "erol",
  "ersin", "ertan", "eray", "ferdi", "firat", "gokalp", "gokberk", "goktug",
  "gorkem", "guven", "hakanhan", "haluk", "hamdi", "hayri", "hidayet", "hikmet",
  "hilmi", "huseyin", "ihsan", "ilhan", "ilyas", "inan", "irfan", "iskender",
  "izzet", "kagan", "kamber", "kamil", "kartal", "kayra", "kenan", "kivanç",
  "korhan", "korkmaz", "korkut", "kudret", "kunt", "kursat", "kutsal", "kutlu",
  "leventhan", "lokman", "lutfi", "mahir", "malik", "mensur", "mertol", "mesut",
  "mikail", "mirac", "mithat", "muammer", "muharrem", "muhsin", "murathan", "musa",
  "muzaffer", "naci", "nadir", "naim", "nazim", "nedim", "necdet", "nejat",
  "nermin", "neset", "nevzat", "nihatcan", "nizam", "nuh", "nurettin", "nuri",
  "nusret", "oguzalp", "okay", "olcay", "omur", "onal", "onurhan", "orçun",
  "orkut", "osmanhan", "ozdemir", "ozkanhan", "polat", "raif", "rahmi", "rasim",
  "recai", "remzi", "resat", "ridvan", "rifat", "rustem", "saadettin", "sabit",
  "sadik", "saffet", "sahin", "sait", "sami", "samih", "sarp", "savas",
  "seckin", "sedat", "sefer", "selahattin", "selimcan", "semih", "senol", "serhat",
  "serpent", "sevket", "sezai", "sezgin", "sinanhan", "suha", "suleyman", "tahir",
  "tahsin", "talat", "tamer", "tarikhan", "taylan", "tekin", "temel", "teoman",
  "tolgahan", "toprak", "toygar", "tufan", "tugay", "tugrul", "tulay", "tunaer",
  "tuncer", "turabi", "turan", "turgay", "turhan", "ufuk", "ulas", "umit",
  "unal", "utkuhan", "vahap", "vehbi", "veysel", "volkanhan", "yahya", "yalcin",
  "yaman", "yaser", "yavuzhan", "yekta", "yilmaz", "yunushan", "zaferhan", "zekeriya",
  "Sahipkıran Timur", "trabzoonnnnn",
  // Nadir nokta/yıldız/stil sahibi gerçekçi kullanıcı adları (~%8 oranında)
  "BAŞQENTLİ0.6", "K*zılKurt", "Gölge*", "Alp.Han", "Yalnız*Efe", "Bozkır*Bey",
  "Mert*K", "Tuna.K", "Börü*", "Aybars*", "Oğuz.Bey", "Timur*", "Selim.Han",
  "Cenk*", "Arda*", "Ziya.Bey", "Burak*", "Poyraz*", "Yusuf*Han", "Emre.Tr",
  "Kaan34", "Furkan61", "Ahmet06", "Mehmet35", "Ege.1903", "Kerem*Bjk",
];

// Gerçek insan beyninden çıkmış doğal / absürt / esprili Türkçe trol nickler (robot kalıpları YOK!)
const SEED_TROLL_NICKS: string[] = [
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
  "hayırlısı be gülüm",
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
  "buzdolabı ışığı",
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
  "kaşarlı simit",
  "açma peynirli",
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
  "kaldırım taşı",
  "radara yakalandık",
  "ehliyet ruhsat",
  "camı aç sıcak",
  "klima bozuk",
  "gece lambası",
  "yorgan savaşı",
  "uyku tutmadı",
  "sabah oldu be",
  "günaydın gençler",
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
  "nereye gidiyoruz",
  "kim kazandı",
  "ben izliyorum",
  "seyirci kalmam",
  "alkışlayın gençler",
  "eyvallah reis",
  "canın sağolsun",
  "hakkını helal et",
  "küsme hemen",
  "şakacı çocuk",
  "pro değilim ama",
  "yeni indirdim",
  "ilk oyunum",
  "nasıl oynanıyor",
  "zar nerden atılıyor",
  "bana bırakın",
  "ben hallederim",
  "rahat ol",
  "kasma bu kadar",
  "maksat muhabbet",
  "çay var mı",
  "demli olsun",
  "iki şekerli",
  "ince belli",
  "kahveci güzeli",
  "okey dörtlüsü",
  "papaz kaçtı",
  "kara bulut",
  "yağmur yağıyor",
  "gök gürlüyor",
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
  "meşale yakan",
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
  "sur ördüm",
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
  "dracula*",
  "kürşad*",
  "tepegöz",
  "deli yürek",
  "polat*",
  "çakır*",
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
  "maraş dondurması",
  "izmir kumrusu",
  "eskişehir çibörek",
  "konya etliekmek",
  "kayseri mantısı",
  "sivas köftesi",
  "erzurum cağ",
  "hatay künefe",
  "mersin tantuni",
  "kars kaşarı",
  "afyon sucuğu",
  "van kahvaltısı",
  "çorum leblebisi",
  "amasya elması",
  "denizli horozu",
  "yozgat testi",
  "aksaray malaklısı",
  "karaman koyunu",
  "ağrı dağı",
  "tencere yuvarlandı",
  "kapak arayan",
  "süt dökmüş kedi",
  "kuyruğu dik tut",
  "ağaçtan düşen",
  "armut piş ağzıma düş",
  "taş yerinde ağır",
  "damlaya damlaya",
  "acele işe şeytan",
  "erken kalkan yol alır",
  "uzaktan davul sesi",
  "komşunun tavuğu kaz",
  "dereyi görmeden paça",
  "minareyi çalan kılıf",
  "sakla samanı",
  "ateş düştüğü yeri",
  "bıçak kemiğe dayandı",
  "sabır taşı çatladı",
  "bardak taştı",
  "ip koptu",
  "kafam attı",
  "sinirlerim bozuk",
  "gülmekten öldüm",
  "karnıma ağrı girdi",
  "nefesim kesildi",
  "soluklanayım bi",
  "su içip geliyom",
  "kapıyı çaldılar",
  "kurye geldi bekle",
  "bi dk afk",
  "geldim devam",
  "hazırım bas",
  "başlat artık",
  "kim bekliyo",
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
  "gece nöbeti",
  "vaktim bol",
  "işsizim bugün",
  "tatil modu",
  "cumartesi akşamı",
  "pazar sendromu",
  "pazartesi kaçışı",
  "kahve molası",
  "sigara molası yok",
  "temiz hava",
  "yağmur kokusu",
  "balkanlardan gelen",
  "siberian soğuk",
  "çöl sıcağı",
  "klima 16 derece",
  "battaniye altı",
  "yastık kavgası",
  "horlama sesi",
  "üst komşu yürüyor",
  "matkap sabah 8",
  "inşaat başladı",
  "elektrik kesildi",
  "mum yaktık",
  "şarj yüzde 4",
  "kablo kısa",
  "priz uzak",
  "kanepe keyfi",
  "halı deseni",
  "çiçek sulayan",
  "kaktüs bakıcısı",
  "balığım boğuldu",
  "kaplumbağam kaçtı",
  "papağan küstü",
  "muhabbet kuşu",
  "kanarya sesi",
  "kargalar güldü",
  "martıya simit",
  "vapurda çay",
  "köprüde rüzgar",
  "trafik kilit",
  "metrobüste yer var",
  "koltuk kapmaca",
  "en arka koltuk",
  "cam kenarı benim",
  "muavin bey su",
  "mola 15 dakika",
  "tesislerde çay",
  "otobüs kalktı",
  "valiz kayboldu",
  "anahtar içeride",
  "kapıda kaldım",
  "balkondan atladım",
  "yangın merdiveni",
  "komşudan tuz",
  "bir fincan şeker",
  "tabak boş dönmez",
  "aşure günü",
  "kısır partisi",
  "altın günü",
  "misafir çocuğu",
  "bilgisayara oturdu",
  "oyununu sildim",
  "anne misafir gitti mi",
  "odadan çıkamıyom",
  "mutfağa sızma",
  "gece baskını yapan",
  "terlik sesi geldi",
  "yorganı çek kafana",
  "uyuyor numarası",
  "yakalandık be",
  "tüh be kardeşim",
  "şansa bak",
  "talihsizim ben",
  "kara kedi geçti",
  "merdiven altından geç",
  "tuz döküldü",
  "ayna kırıldı",
  "yine sıfır çektik",
  "iftara ne var",
  "sahura kalktım",
  "davulcu geçti",
  "bakkal defteri",
  "veresiye yaz abi",
  "maaşı alınca öderim",
  "aybaşında görüşürüz",
  "kredi kartı patladı",
  "ekstre geldi kaç",
  "vergi dairesi",
  "e devlet şifresi",
  "sıra bende abi",
  "banka sırası",
  "vezne 4 lütfen",
  "sistem çöktü",
  "yarın gelin",
  "öğle arası kapalı",
  "imza eksik",
  "fotokopi nerde",
  "kimlik fotokopisi",
  "ikametgah lazım",
  "vesikalık iki adet",
  "arkadan öne bak",
  "gözlük çıkar",
  "saçın kötü çıkmış",
  "biyometrik reis",
  "pasaport kuyruğu",
  "vize reddi yedim",
  "bilet yandı",
  "erken rezervasyon",
  "her şey dahil",
  "açık büfe canavarı",
  "tatlı tabağı",
  "havuz kenarı",
  "şezlong kavgası",
  "güneş kremi sür",
  "amele yanığı",
  "denizanası çarptı",
  "kramp girdi",
  "simitle yüzüyorum",
  "kolluk taktım",
  "dalga geldi kaç",
  "kum kaçtı gözüme",
  "dondurma düştü",
  "külah kırıldı",
  "mısır koçanı",
  "haşlanmış mısır",
  "midye dolma",
  "bir limon daha",
  "sıcak taş fırın",
  "ekmek sırası",
  "ramazan pidesi",
  "susamı döküldü",
  "yumurtalı pide",
  "kavurmalı tost",
  "karışık kumru",
  "patso seven adam",
  "sokak lezzetleri",
  "gece kokoreççisi",
  "çorba içelim gel",
  "kelle paça",
  "işkembe sarımsaklı",
  "mercimek candır",
  "ezogelin kral",
  "domates çorbası kaşar",
  "turşu biberi",
  "limonlu çay",
  "tarçınlı salep",
  "soğuk baklava",
  "kaymaklı ekmek",
  "trileçe karamelli",
  "kazandibi dibi",
  "keşkül bademli",
  "supangle kaşık",
  "puding dibi sıyıran",
];

function buildFilteredPool(items: string[], maxLen = 24): string[] {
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

export const NORMAL_NICKNAMES: string[] = buildFilteredPool(SEED_NORMAL_NICKS);
const normalSet = new Set(NORMAL_NICKNAMES.map((n) => n.toLocaleLowerCase("tr-TR")));
export const TROLL_NICKNAMES: string[] = buildFilteredPool(SEED_TROLL_NICKS).filter(
  (t) => !normalSet.has(t.toLocaleLowerCase("tr-TR")),
);
export const AMBIENT_NICKNAMES: string[] = [...NORMAL_NICKNAMES, ...TROLL_NICKNAMES];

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
  stage: AmbientStage;
  matchRound: number;
  balanceTheme: AmbientBalanceTheme;
  players: AmbientPlayerSlot[];
}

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

function pickBalancedLobbyNicks(maxPlayers: number): { nicks: string[]; vibe: "serious" | "mostly_normal" | "mixed" | "fun" } {
  const roll = Math.random();
  let vibe: "serious" | "mostly_normal" | "mixed" | "fun";
  let trollCount = 0;

  if (roll < 0.28) {
    vibe = "serious";
    trollCount = 0;
  } else if (roll < 0.65) {
    vibe = "mostly_normal";
    trollCount = 1;
  } else if (roll < 0.88) {
    vibe = "mixed";
    trollCount = Math.max(1, Math.floor(maxPlayers / 2));
  } else {
    vibe = "fun";
    trollCount = maxPlayers >= 3 ? maxPlayers - 1 : maxPlayers;
  }

  const normalCount = Math.max(0, maxPlayers - trollCount);
  const pickedNormal = pickUniqueItems(NORMAL_NICKNAMES, normalCount);
  const pickedTroll = pickUniqueItems(TROLL_NICKNAMES, trollCount);
  const nicks = shuffleInPlace([...pickedNormal, ...pickedTroll]);

  return { nicks, vibe };
}

const THEME_DOCTRINES: Record<AmbientBalanceTheme, AiDoctrine[]> = {
  aggressive_clash: ["ultra_aggressive", "otk_hoarder", "bankruptor", "master_strategist"],
  fortress_turtle: ["fortress_master", "staller", "master_strategist", "machiavellian"],
  chaos_schemers: ["machiavellian", "ultra_aggressive", "bankruptor", "clueless"],
  balanced_pro: ["master_strategist", "fortress_master", "ultra_aggressive", "machiavellian", "otk_hoarder"],
};

function pickProfilesByTheme(theme: AmbientBalanceTheme, count: number): AiProfile[] {
  const wantedDoctrines = THEME_DOCTRINES[theme];
  const chosen: AiProfile[] = [];
  const usedIds = new Set<string>();

  for (let i = 0; i < count; i++) {
    const doc = wantedDoctrines[i % wantedDoctrines.length];
    const candidates = AI_ROSTER.filter((p) => p.doctrine === doc && !usedIds.has(p.id));
    const pool = candidates.length > 0 ? candidates : AI_ROSTER.filter((p) => !usedIds.has(p.id));
    const pick = pool[Math.floor(Math.random() * pool.length)] ?? AI_ROSTER[i % AI_ROSTER.length];
    usedIds.add(pick.id);
    chosen.push(pick);
  }
  return chosen;
}

export function createOneAmbientLobby(forceCap?: 2 | 3 | 4 | 5, forceStage?: AmbientStage): AmbientLobbyEntry {
  const capRoll = Math.random();
  const maxPlayers: 2 | 3 | 4 | 5 =
    forceCap ?? (capRoll < 0.2 ? 2 : capRoll < 0.45 ? 3 : capRoll < 0.85 ? 4 : 5);

  const stageRoll = Math.random();
  const stage: AmbientStage =
    forceStage ?? (stageRoll < 0.25 ? "early" : stageRoll < 0.6 ? "mid" : stageRoll < 0.85 ? "late" : "climax");

  const matchRound =
    stage === "early"
      ? 3 + Math.floor(Math.random() * 3)
      : stage === "mid"
        ? 7 + Math.floor(Math.random() * 6)
        : stage === "late"
          ? 13 + Math.floor(Math.random() * 5)
          : 18 + Math.floor(Math.random() * 6);

  const themes: AmbientBalanceTheme[] = ["aggressive_clash", "fortress_turtle", "chaos_schemers", "balanced_pro"];
  const balanceTheme = themes[Math.floor(Math.random() * themes.length)];

  const { nicks, vibe } = pickBalancedLobbyNicks(maxPlayers);
  const avatars = pickUniqueItems(TURKISH_AVATARS, maxPlayers);
  const profiles = pickProfilesByTheme(balanceTheme, maxPlayers);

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

  return {
    code: randomCode(),
    title: titleFn(hostName),
    hostName,
    mode: "normal",
    isPublic: true,
    fillWithAi: false,
    playerCount: maxPlayers,
    maxPlayers,
    started: true,
    spectatorCount: Math.floor(Math.random() * 4),
    createdAt: Date.now() - matchRound * 45_000,
    isAmbient: true,
    stage,
    matchRound,
    balanceTheme,
    players,
  };
}

/**
 * Her zaman 3–11 (çoğunlukla 7–9) arası farklı maç aşamalarında (erken/orta/kızışmış/final) lobiler üretir.
 * Tamamen istemci tarafındadır, Railway sunucusunda sıfır yük oluşturur.
 */
export function refreshAmbientLobbies(prev: AmbientLobbyEntry[]): AmbientLobbyEntry[] {
  if (prev.length === 0) {
    const initialCount = 7 + Math.floor(Math.random() * 3); // 7..9
    const presetCaps: Array<2 | 3 | 4 | 5> = [4, 4, 3, 2, 4, 5, 3, 4, 2, 4, 5];
    const presetStages: AmbientStage[] = ["climax", "mid", "early", "late", "mid", "climax", "early", "late", "mid"];
    return Array.from({ length: initialCount }, (_, i) =>
      createOneAmbientLobby(presetCaps[i % presetCaps.length], presetStages[i % presetStages.length]),
    );
  }

  const r = Math.random();
  const targetCount =
    r < 0.12 ? 3 + Math.floor(Math.random() * 3) : r < 0.85 ? 7 + Math.floor(Math.random() * 3) : 9 + Math.floor(Math.random() * 3);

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
      ? {
          ...item,
          matchRound: item.matchRound + (Math.random() < 0.6 ? 1 : 0),
          spectatorCount: Math.max(0, Math.min(5, (item.spectatorCount ?? 0) + (Math.random() < 0.5 ? 1 : -1))),
        }
      : item,
  );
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
  const activeSeats = ambient.players.map((p) => p.seat);
  const holySet = new Set(holy);
  const normalPool = shuffleInPlace(cityIds.filter((id) => !holySet.has(id)));
  const holyPool = shuffleInPlace([...holy]);

  // 1. Her aktif oyuncuya aşamasına göre 2-5 arası gerçek kart dağıt ve tahtaya yay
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

  // 2. Kutsal Şehirleri ve normal şehirleri maç safhasına göre dağıt (asla 4'e tamamlayıp bitmiş oyun yaratma)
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

  const shuffledSeats = shuffleInPlace([...activeSeats]);
  if (ambient.stage === "early") {
    if (shuffledSeats[0] !== undefined && Math.random() < 0.65) {
      assignHoly(shuffledSeats[0], 1, false);
    }
    for (const s of shuffledSeats) {
      const nCount = 1 + Math.floor(Math.random() * 2); // 1-2 normal şehir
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
    // Örn: 2 oyuncu 2-3 kutsal şehirde yarışıyor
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
    // Climax: 1-2 tur içinde bitmek üzere! 1 veya 2 oyuncu 3/4 Kutsal Şehir eşiğinde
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

  // 3. Gerçekçi önceki Vakayiname geçmişi üret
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
  if (ambient.stage === "climax" || ambient.stage === "late") {
    logs.unshift(`⚔️ ${randName} son hamlelerle 4 Kutsal Şehir hedefine iyice yaklaştı!`);
  } else {
    logs.unshift(`🎲 ${randName} yeni hamle için zar sırasına geçti (Tur ${ambient.matchRound}).`);
  }

  const bankPool =
    ambient.stage === "early"
      ? 2800 + Math.floor(Math.random() * 5) * 100
      : ambient.stage === "mid"
        ? 2100 + Math.floor(Math.random() * 14) * 100
        : 1500 + Math.floor(Math.random() * 24) * 100;

  const turn = activeSeats[Math.floor(Math.random() * activeSeats.length)] ?? activeSeats[0];
  return { round: ambient.matchRound, bankPool, turn, logs };
}
