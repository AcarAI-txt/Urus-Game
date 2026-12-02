export interface TurkishAvatar {
  id: string;
  name: string;
  era: string;
  title: string;
  img: string;
}

export const AVATAR_STORAGE_KEY = "urus_preferred_avatar_v1";

/**
 * En az 30 (36 adet) Türk tarihi lideri / savaşçısı avatar kataloğu.
 * 5816 sayılı Kanun gereği Atatürk figürü kesinlikle yer almaz.
 */
export const TURKISH_AVATARS: TurkishAvatar[] = [
  { id: "boru-han", name: "Börü Han", era: "Bozkır", title: "Kurt Akıncısı", img: "/portraits/boruhan.jpg" },
  { id: "tomris-hatun", name: "Tomris Hatun", era: "Saka", title: "Bozkır Kraliçesi", img: "/portraits/tomris.jpg" },
  { id: "alp-er-tunga", name: "Alp Er Tunga", era: "Saka", title: "Turan Hükümdarı", img: "/portraits/alpertunga.jpg" },
  { id: "bilge-kagan", name: "Bilge Kağan", era: "II. Göktürk", title: "Orhun Kağanı", img: "/portraits/bilgekagan.jpg" },
  { id: "mete-han", name: "Mete Han", era: "Büyük Hun", title: "Islıklı Okun Mucidi", img: "/cards_art/10_02_mete_han_oguz_kagan_s.png" },
  { id: "atilla-han", name: "Atilla Han", era: "Avrupa Hun", title: "Bozkırın Kırbacı", img: "/cards_art/06_10_atilla_tanrinin_kirbaci.png" },
  { id: "kursad", name: "Kürşad", era: "Göktürk", title: "40 Çeri'nin Başbuğu", img: "/cards_art/06_09_kursad.png" },
  { id: "bumin-kagan", name: "Bumin Kağan", era: "I. Göktürk", title: "İl Kağanı Kurucu", img: "/cards_art/23_06_bumin_kagan.png" },
  { id: "vezir-tonyukuk", name: "Vezir Tonyukuk", era: "II. Göktürk", title: "Bozkırın Bilge Veziri", img: "/cards_art/23_03_vezir_tonyukuk.png" },
  { id: "sultan-alparslan", name: "Sultan Alparslan", era: "Büyük Selçuklu", title: "Malazgirt Fatihi", img: "/cards_art/23_07_alp_arslan.png" },
  { id: "osman-gazi", name: "Osman Gazi", era: "Osmanlı", title: "Kayı Boyu Beyi", img: "/cards_art/23_04_osman_gazi.png" },
  { id: "fatih-sultan-mehmed", name: "Fatih Sultan Mehmed", era: "Osmanlı", title: "Ebül Feth", img: "/cards_art/04_09_ebul_feth.png" },
  { id: "yavuz-sultan-selim", name: "Yavuz Sultan Selim", era: "Osmanlı", title: "8 Yılda 80 Yıl", img: "/cards_art/10_08_yavuz_sultan_selim_8_yilda_80_yil.png" },
  { id: "kanuni-sultan-suleyman", name: "Kanuni S. Süleyman", era: "Osmanlı", title: "Cihan Padişahı", img: "/cards_art/23_05_kanuni_sultan_suleyman.png" },
  { id: "timur-han", name: "Emir Timur", era: "Timurlu", title: "Sahibkıran Başbuğ", img: "/cards_art/09_01_fillerin_yuruyusu_timur.png" },
  { id: "yildirim-bayezid", name: "Yıldırım Bayezid", era: "Osmanlı", title: "Niğbolu Yıldırımı", img: "/cards_art/15_05_yildirim_bayezidin_surati.png" },
  { id: "kilic-arslan", name: "II. Kılıç Arslan", era: "Anadolu Selçuklu", title: "Miryokefalon Beyi", img: "/cards_art/15_06_ii_kilicarslanin_miryokefalon_gecidi.png" },
  { id: "barbaros-hayreddin", name: "Barbaros Hayreddin", era: "Osmanlı", title: "Kaptan-ı Derya", img: "/cards_art/10_09_barbaros_hayreddin_pasa_preveze_ruzgari.png" },
  { id: "oruc-reis", name: "Oruç Reis", era: "Osmanlı", title: "Akdeniz Aslanı", img: "/cards_art/15_10_oruc_reisin_kizil_sakali.png" },
  { id: "piri-reis", name: "Piri Reis", era: "Osmanlı", title: "Denizler Kâşifi", img: "/cards_art/15_08_piri_reisin_pusulasi.png" },
  { id: "caka-bey", name: "Çaka Bey", era: "İlk Beylik", title: "İlk Türk Denizci", img: "/cards_art/16_02_caka_bey.png" },
  { id: "sultan-baybars", name: "Sultan Baybars", era: "Memlük Türk", title: "Ayn Calut Galibi", img: "/cards_art/10_07_sultan_baybars_ayn_calut_savunmasi.png" },
  { id: "tugrul-bey", name: "Tuğrul Bey", era: "Büyük Selçuklu", title: "Doğu ve Batının Sultanı", img: "/cards_art/20_07_tugrul_bey.png" },
  { id: "teoman-han", name: "Teoman Han", era: "Büyük Hun", title: "İlk Hun Tanhusu", img: "/cards_art/27_03_teoman.png" },
  { id: "balamir-han", name: "Balamir Han", era: "Avrupa Hun", title: "Kavimler Göçü Lideri", img: "/cards_art/10_04_balamir_uldiz_kavimler_gocu.png" },
  { id: "alpamis", name: "Alpâmış Han", era: "Bozkır Destanı", title: "Kongırat Alpı", img: "/cards_art/27_02_alpamis.png" },
  { id: "bamsi-beyrek", name: "Bamsı Beyrek", era: "Oğuz", title: "Çift Kılıçlı Alp", img: "/cards_art/15_09_bamsi_beyrekin_cifte_kilici.png" },
  { id: "salur-kazan", name: "Salur Kazan", era: "Oğuz", title: "Oğuz Beylerbeyi", img: "/cards_art/27_05_salur_kazan.png" },
  { id: "deli-dumrul", name: "Deli Dumrul", era: "Oğuz", title: "Gözü Kara Köprü Beyi", img: "/cards_art/06_07_deli_dumrul.png" },
  { id: "tarkan", name: "Tarkan", era: "Göktürk", title: "Bozkır Muhafızı", img: "/cards_art/27_04_tarkan.png" },
  { id: "nizamulmulk", name: "Nizamülmülk", era: "Büyük Selçuklu", title: "Siyasetname Üstadı", img: "/cards_art/10_10_nizamulmulk_siyasetname.png" },
  { id: "seyit-onbasi", name: "Seyit Onbaşı", era: "Çanakkale", title: "Boğazın Kahramanı", img: "/cards_art/11_03_seyit_onbasinin_mermisi.png" },
  { id: "enver-pasa", name: "Enver Paşa", era: "Türkistan", title: "Turancı Komutan", img: "/cards_art/16_10_enver_pasa.png" },
  { id: "gun-han", name: "Gün Han", era: "Oğuz Kağan", title: "Güneş Sancaklı Han", img: "/cards_art/23_01_gun_han.png" },
  { id: "hukumdar-su", name: "Hükümdar Şu", era: "Saka", title: "Şu Kalesi Kurucusu", img: "/cards_art/27_01_hukumdar_su.png" },
  { id: "mimar-sinan", name: "Mimar Sinan", era: "Osmanlı", title: "Başmimar ve İstihkâm", img: "/cards_art/06_06_mimar_sinan.png" },
];

export const SEAT_DEFAULT_AVATAR_IDS = [
  "boru-han",
  "tomris-hatun",
  "alp-er-tunga",
  "bilge-kagan",
  "mete-han",
];

const AVATAR_MAP = new Map<string, TurkishAvatar>(TURKISH_AVATARS.map((a) => [a.id, a]));

export function getAvatarById(id?: string | null): TurkishAvatar {
  if (id && AVATAR_MAP.has(id)) return AVATAR_MAP.get(id)!;
  return TURKISH_AVATARS[0];
}

export function getSeatAvatar(seatId: number, avatarId?: string | null): TurkishAvatar {
  if (avatarId && AVATAR_MAP.has(avatarId)) return AVATAR_MAP.get(avatarId)!;
  const fallbackId = SEAT_DEFAULT_AVATAR_IDS[seatId] ?? TURKISH_AVATARS[seatId % TURKISH_AVATARS.length].id;
  return getAvatarById(fallbackId);
}

export function loadSavedAvatarId(): string {
  try {
    const saved = localStorage.getItem(AVATAR_STORAGE_KEY);
    if (saved && AVATAR_MAP.has(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return "bilge-kagan";
}

export function saveAvatarId(id: string): void {
  try {
    if (AVATAR_MAP.has(id)) localStorage.setItem(AVATAR_STORAGE_KEY, id);
  } catch {
    // ignore storage errors
  }
}
