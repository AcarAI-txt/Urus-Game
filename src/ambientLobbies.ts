import { AI_ROSTER, type AiProfile } from "./aiEngine";
import { TURKISH_AVATARS } from "./avatarsData";
import type { GameMode, PublicLobbySummary } from "./multiplayer";

// Kullanıcı tarafından istenen + gerçekçi normal + genç nesil absürt/troll karışık Türkçe nick havuzu (700+)
const SEED_NICKS: string[] = [
  // Kullanıcının özellikle istediği örnekler
  "trabzoonnnnn",
  "hopdedingülüm",
  "elmayiyoruuuuuuumm",
  "hackdediteckyedi",
  "yusuf",
  "haydar",
  "emre",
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
  "affetmedim_kendimi",
  "1el sal lütfen",

  // Normal günlük isimler ve klasik kullanıcı adları
  "ahmet",
  "mehmet61",
  "mustafa_06",
  "furkan",
  "ziya",
  "oguzhan_tr",
  "omerfaruk",
  "burak34",
  "mertcan",
  "kerem_bjk",
  "alperen",
  "batuhan99",
  "kadir35",
  "enes_xd",
  "hasan_karadeniz",
  "ibrahim_1905",
  "tolga",
  "kaan_ist",
  "berke07",
  "arda",
  "yasin42",
  "tarik_ts",
  "selimhan",
  "emirhan28",
  "serdar",
  "cengiz38",
  "onur_ank",
  "umutcan",
  "volkan_fb",
  "sinan55",
  "gokhan_izm",
  "taha_bursa",
  "samet16",
  "ramazan_konya",
  "harun25",
  "ismail_rize",
  "recep53",
  "hamza27",
  "halil_ibrahim",
  "yunus_emre",
  "erdem_tr",
  "oguz_bey",
  "fatih1453",
  "kemalettin",
  "zeynep_k",
  "elifnur",
  "ece_34",
  "ayse_yilmaz",
  "melis_su",
  "defne_06",
  "beyza_k",
  "sude_naz",
  "irem_izm",
  "berna_tr",
  "cemre23",
  "gamze_ts",
  "busra01",
  "merve_gs",
  "kubra41",
  "hilal_ank",
  "damla35",
  "nisa_nur",
  "aslihan",
  "selin_b",
  "deniz_k",
  "dorukhan",
  "bartu",
  "poyraz",
  "tuna_han",
  "alp_eren",
  "metehan_06",
  "kutay_34",
  "orkun_tr",
  "ugurcan",
  "koray19",
  "hakan_bey",
  "levent58",
  "nihat_01",
  "osman_gazi",
  "orhan34",
  "muratcan",
  "yigit_alp",
  "tuncay54",
  "cagatay",
  "baris_ak",
  "tayfun33",
  "cenk_gs",
  "ilkay_de",
  "ferhat21",
  "cihan_44",
  "mahmut_tr",
  "bekir09",
  "salih_45",
  "adem_32",
  "eyup29",
  "bilal_tr",
  "talha_63",
  "resul08",
  "sabri_55",

  // Absürt / komik / kafe-yurt / gececi genç nesil Türk nickleri
  "pilavüstükuru",
  "tostumuyedim",
  "ayranimdokuldu",
  "caycisaban",
  "sucuklu_yumurta",
  "lahmacun_soslu",
  "kebap_felsefesi",
  "cigkofteseverim",
  "kumburgaz_ejderi",
  "sarimsakli_yogurt",
  "pidecikral",
  "kokorec_ustasi",
  "gazoz_kapagi",
  "doner_bicagi",
  "baklava_tepsisi",
  "simitci34",
  "soba_borusu",
  "kalorifer_petegi",
  "teras_kati",
  "eski_monitor",
  "kablosuz_modem",
  "pingim_999",
  "fps_dusuyor",
  "alt_f4_cek",
  "klavye_delikanlisi",
  "fare_bozuldu",
  "usb_bellek",
  "format_atan",
  "internet_kesildi",
  "wifi_sifresi",
  "modem_reslendi",
  "kapiyi_kapat",
  "isigi_sondur",
  "yat_uyuma",
  "sabaha_kadar_oyun",
  "gece_vardiyasi",
  "cay_demle",
  "seker_atma",
  "tuzluk_nerde",
  "corba_sicak",
  "menemen_soganli",
  "sogansiz_olmaz",
  "tantuni_mersin",
  "iskender_bol_sos",
  "kunefe_kaymakli",
  "tursu_suyu",
  "bakkal_amca",
  "veresiye_yok",
  "dolmuscu_abi",
  "otobus_kacti",
  "metrobus_dolu",
  "kopru_trafigi",
  "sahibinden_temiz",
  "boyasiz_degisensiz",
  "kaporta_saglam",
  "vites_bosta",
  "el_freni_cek",
  "korna_calma",
  "dortluleri_yak",
  "akbil_yetersiz",
  "kredi_bitti",
  "ogrenci_evi",
  "makarna_yine_mi",
  "kettle_bozuldu",
  "yurt_odasi",
  "vize_haftasi",
  "finalden_kaldim",
  "bute_kaldim",
  "hoca_kanaat_ver",
  "diploma_nerde",
  "yastigim_yumusak",
  "alarm_caldi",
  "5_dk_daha",
  "uykum_geldi",
  "gozler_kapandi",
  "son_el_bu",
  "cidden_son_el",
  "yeminle_uyuyorum",
  "bir_el_daha",
  "zar_tutma",
  "sansim_yok",
  "zar_bozuk",
  "tahta_egri",
  "asker_kalmadi",
  "borc_isteme",
  "kira_cok_yuksek",
  "tapuyu_ver",
  "kutsal_benim",
  "akin_atmayin",
  "saldirma_kanka",
  "baris_yapalim",
  "saka_yaptim",
  "pusuda_bekleyen",
  "golgedeki_han",
  "baskin_var",
  "gece_baskini",
  "uyuyan_kurt",
  "bozkir_ruzgari",
  "uluyan_bozkurt",
  "altin_elma_avcisi",
  "demir_yumruk",
  "celik_bilek",
  "ates_parmak",
  "buz_kiran",
  "firtina_getiren",
  "kum_firtinasi",
  "golge_savasci",
  "sessiz_okcu",
  "kizil_tug",
  "kara_kalpak",
  "ak_sacli_bilge",
  "deli_dumrul_tr",
  "battal_gazi_61",
  "kara_murat_benim",
  "tarkan_atil_kurt",
  "malkocoglu_xd",
  "racon_kesen",
  "masa_basinda",
  "taht_sevdalisi",
  "fethin_babasi",
  "kagan_adayi",
  "vezir_olamayan",
  "pasam_hosgeldin",
  "kral_sizsiniz",
  "ben_izlerim",
  "elma_sekeri",
  "armut_dibine",
  "uzum_cekirdegi",
  "kavun_karpuz",
  "patates_kizartma",
  "ketcap_mayonez",
  "karabiber_eksik",
  "pul_biberli",
  "aci_sever",
  "tatli_ruya",
  "huzurlu_cayi",
  "karpuz_yaran",
  "kavun_secer",
  "erik_tuzlayan",
  "vişne_suyu",
  "boza_leblebi",
  "sahlep_tarcin",
  "midye_limonlu",
  "kumru_izmir",
  "boyoz_yumurta",
  "sirdan_adana",
  "beyran_antep",
  "etli_ekmek_42",
  "mantı_sarımsaklı",
  "hamsi_tava_61",
  "kuymağa_ekmek",
  "laz_mutfagi",
  "cağ_kebap_25",
  "kayisi_malatya",
  "fistik_27",
  "findik_52",
  "uzum_45",
  "incir_09",
  "muz_07",
  "portakal_01",
  "kebapci_celal",
  "tavuk_pilavci",
  "nohutu_bol_olsun",
  "ekmek_arasi_ekmek",
  "kuru_fasulye_ts",
  "sutlac_yanik",
  "kazandibi_ist",
  "tavuk_gogsu",
  "profiterol_kral",
  "ekler_kutusu",
  "pogaca_sicak",
  "acma_peynirli",
  "borek_su_tepsi",
  "gozleme_patates",
  "cat_kapi_geldim",
  "komsu_kizdi",
  "asansor_bozuk",
  "merdiven_cik",
  "kargo_geldi",
  "zil_caldi_kac",
  "kapida_bekleyen",
  "paspasin_alti",
  "anahtari_unuttum",
  "cilingir_cagir",
  "dogalgaz_kapali",
  "kombi_ariza",
  "musluk_damliyor",
  "priz_carpti",
  "uzatma_kablosu",
  "batarya_yuzde_1",
  "sarj_aleti_nerde",
  "ekran_catlak",
  "kulaklik_tek_taraf",
  "mikrofon_cizirti",
  "discord_sustu",
  "sesim_geliyo_mu",
  "lag_girdi_kanka",
  "bugda_kaldim",
  "duvara_carpan",
  "cikis_yok_kanka",
  "tek_zar_atarsam",
  "cift_alti_geldi",
  "hep_yek_geliyo",
  "du_bara_ustasi",
  "sanssiz_bedevi",
  "kutup_ayisi_01",
  "penguen_yuruyusu",
  "kirpi_savunmasi",
  "sincap_cevizli",
  "kedi_mamasi",
  "tekir_patron",
  "sarman_bey",
  "karabas_gel",
  "kangal_58",
  "van_kedisi_65",
  "ankara_kecisi",
  "bozkir_tilkisi",
  "kartal_bakisi",
  "sahin_pençesi",
  "atmaca_53",
  "baykus_gece",
  "horoz_sabah",
  "ordek_vakvak",
  "tavsan_kacti",
  "kaplumbaga_hizli",
  "salyangoz_turbo",
  "tosbağa_16",
  "ejderha_terbiyeci",
  "simurg_kulu",
  "tepegoz_dayi",
  "basat_geldi",
  "deli_karacay",
  "koca_yusuf_tr",
  "nasreddin_misali",
  "ya_tutarsa_hoca",
  "kazan_dogurdu",
  "esekten_dusen",
  "ince_memed_01",
  "keloglan_kurnazi",
  "hacivat_bey",
  "karagoz_gitti",
  "tuzsuz_deli_bekir",
  "bebe_ruhi_xd",
  "saban_oglu",
  "tosun_pasa_34",
  "kibar_feyzo",
  "hababam_sira_3",
  "inek_saban_vip",
  "guduk_necmi",
  "damat_ferit_k",
  "mahmut_hoca_disiplin",
  "badi_ekrem",
  "tulum_hayri",
  "domdom_ali",
  "hayta_ismail",
  "vecihi_geliyor",
  "sakar_sakir",
  "korkusuz_korkak",
  "bombaci_mulayim",
  "tosun_efendi",
  "ziyaaaa_palavracı",
  "sut_kardesler",
  "gulyabani_avcisi",
  "hinkir_munkur_tr",
  "dracula_gececi",
  "al_basti_kac",
  "cor_laneti_xd",
  "yasak_fermanci",
  "bana_mi_aldin_bro",
  "kurgan_kazicisi",
  "otuken_bekcisi",
  "semenkant_tuccari",
  "isfahan_fatihi",
  "viyana_kapisi",
  "sivas_beylerbeyi",
  "ankara_sehitler",
  "konya_selcuk",
  "istanbul_bizimdir",
  "bursa_ulus",
  "sogut_ocagi",
  "belgrad_kalesi",
  "ahlat_taslari",
  "balasagun_lord",
  "kasgar_yolu",
  "turfan_bey",
  "ordu_balik_han",
  "merv_sehzade",
  "izmir_efesi",
];

// Programatik + yaratıcı Türkçe genç/oyuncu kombinasyonları ile havuzu 720+ benzersiz nick'e çıkar
const PREFIX_PARTS = [
  "kral", "usta", "deli", "kara", "ak", "altin", "demir", "gece", "pusu", "bozkir",
  "son", "tek", "cift", "hizli", "sakin", "garip", "troll", "efsane", "gizli", "buyuk",
  "kucuk", "tatli", "aci", "soguk", "sicak", "taze", "bayat", "eski", "yeni", "cilgin",
  "sessiz", "gurultulu", "yorgun", "dinc", "sinirli", "neseli", "kayip", "bulunmaz", "ucan", "kacan",
];

const NOUN_PARTS = [
  "cayi", "tostu", "simit", "pogaca", "doner", "kebap", "ayran", "lahmacun", "baklava", "menemen",
  "karpuz", "kavun", "elma", "erik", "limon", "patates", "sogan", "biber", "peynir", "zeytin",
  "kamyon", "traktor", "dolmus", "vapur", "tramvay", "kedi", "kurt", "sahin", "kartal", "kirpi",
  "modem", "klavye", "fare", "zar", "taht", "kale", "okcu", "atli", "kagan", "han",
  "bey", "pasa", "dayi", "amca", "kanka", "bro", "reis", "baba", "aga", "efendi",
];

const SUFFIX_PARTS = [
  "", "_tr", "34", "06", "35", "61", "16", "01", "27", "42", "55", "58",
  "_vip", "_xd", "_07", "99", "00", "_bey", "_pro",
];

function buildExpandedPool(): string[] {
  const seen = new Set<string>();
  const out: string[] = [];

  const pushUnique = (raw: string) => {
    const clean = raw.trim();
    if (!clean || clean.length < 3 || clean.length > 22) return;
    // Hukuki/isim filtresi: kesinlikle uygunsuz ifade içermez
    const low = clean.toLocaleLowerCase("tr-TR");
    if (low.includes("atatürk") || low.includes("ataturk") || low.includes("kemal_at")) return;
    if (!seen.has(low)) {
      seen.add(low);
      out.push(clean);
    }
  };

  for (const s of SEED_NICKS) pushUnique(s);

  // Deterministik ve çeşitli ikili birleşimlerle 750+ eşsiz kullanıcı adı üret
  for (let i = 0; i < PREFIX_PARTS.length; i++) {
    for (let j = 0; j < NOUN_PARTS.length; j++) {
      if (out.length >= 760) break;
      // Her ikiliyi alma, atlayarak doğal dağılım yap
      if ((i * 7 + j * 13) % 3 !== 0) continue;
      const suf = SUFFIX_PARTS[(i * 11 + j * 5) % SUFFIX_PARTS.length];
      const sep = (i + j) % 3 === 0 ? "_" : (i + j) % 3 === 1 ? "" : " ";
      const raw = `${PREFIX_PARTS[i]}${sep}${NOUN_PARTS[j]}${suf}`;
      pushUnique(raw);
    }
    if (out.length >= 760) break;
  }

  return out;
}

export const AMBIENT_NICKNAMES: string[] = buildExpandedPool();

const ROOM_TITLE_PATTERNS = [
  (host: string) => `${host}'ın Seferi`,
  (host: string) => `${host} ile Kurultay`,
  () => "ciddili masa gelin",
  () => "gece mesaisi 1 el",
  () => "4 kutsal hızlı oyun",
  () => "sakin oynayın kavga yok",
  () => "son el yatıcam",
  () => "herkes akın atsın",
  () => "çay koy geldim",
  (host: string) => `${host} vs herkes`,
  () => "sabahcı otağı",
  () => "yeni başlayanlar gelebilir",
  () => "bozkır kapışması",
  () => "troll serbest ciddiyet yok",
  () => "akın serbest ihanet serbest",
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

export function createOneAmbientLobby(forceCap?: 2 | 3 | 4 | 5): AmbientLobbyEntry {
  const capRoll = Math.random();
  const maxPlayers: 2 | 3 | 4 | 5 =
    forceCap ??
    (capRoll < 0.2 ? 2 : capRoll < 0.45 ? 3 : capRoll < 0.85 ? 4 : 5);

  const nicks = pickUniqueItems(AMBIENT_NICKNAMES, maxPlayers);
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
  const titleFn = ROOM_TITLE_PATTERNS[Math.floor(Math.random() * ROOM_TITLE_PATTERNS.length)];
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
    // İlk açılışta genellikle 7-9 arası karışık 2/3/4/5 kişilik masalar oluştur
    const initialCount = 7 + Math.floor(Math.random() * 3); // 7..9
    const presetCaps: Array<2 | 3 | 4 | 5> = [4, 4, 3, 2, 4, 5, 3, 4, 2, 4, 5];
    return Array.from({ length: initialCount }, (_, i) => createOneAmbientLobby(presetCaps[i % presetCaps.length]));
  }

  // Zamanla gerçekçi şekilde bazı maçlar biter (çıkar), bazıları açılır; toplam sayı 3..11 arası dalgalanır
  const r = Math.random();
  const targetCount =
    r < 0.12
      ? 3 + Math.floor(Math.random() * 3) // nadiren 3-5
      : r < 0.85
        ? 7 + Math.floor(Math.random() * 3) // çoğunlukla 7-9
        : 9 + Math.floor(Math.random() * 3); // bazen 9-11

  const next = [...prev];
  // 1-2 rastgele masada izleyici sayısını oynat veya eski masayı kapatıp yenisini aç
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
