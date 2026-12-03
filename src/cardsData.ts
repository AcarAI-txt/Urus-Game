// URUŞ — tüm kart kataloğu (tek dosya, son sürüm)
// Akın kuralı: "Akını kazanırsan" = akını başlatan kazanır. "Akını kaybedersen" = akını başlatan kaybeder.
// Akın cezası kartta alıcı yazmıyorsa savunana ödenir. Kıyı şehirleri normal şehir sayılır.

export type Trigger =
  | "sira_bende"
  | "sira_bende_zar_oncesi"
  | "sira_bende_zar_sonrasi"
  | "rakip_hamlesi"
  | "akin_icinde"
  | "aninda"
  | "pasif";

export interface CardEffectEntry {
  t: string;
  [k: string]: unknown;
}

export interface CardDef {
  id: string;
  name: string;
  image: string;
  set: string;
  text: string;
  trigger: Trigger;
  olay?: string; // rakip_hamlesi ve akin_icinde için olay adı
  effect: CardEffectEntry[];
  status: "hazir" | "bekliyor" | "karar_gerekli";
  note?: string;
}

const zar = (hedef: "kendi" | "rakip", miktar: number): CardEffectEntry => ({ t: "zar", hedef, miktar });

// ---------------------------------------------------------------
// Parti 1: zar kartları (10)
// ---------------------------------------------------------------
const CARDS_PART1: CardDef[] = [
  { id: "zar-ak-ana", name: "Ak Ana", image: "/cards_art/26_01_ak_ana.png", set: "Zar A",
    text: "Kendi zarına 2 puan ekle. Rakibin zarından 1 puan düşür.", trigger: "sira_bende_zar_oncesi",
    effect: [zar("kendi", 2), zar("rakip", -1)], status: "hazir" },
  { id: "zar-yildiz-han", name: "Yıldız Han", image: "/cards_art/26_02_yildiz_han.png", set: "Zar A",
    text: "Kendi zarına 3 puan ekle.", trigger: "sira_bende_zar_oncesi",
    effect: [zar("kendi", 3)], status: "hazir" },
  { id: "zar-azmic", name: "Azmıç", image: "/cards_art/26_03_azmic.png", set: "Zar A",
    text: "Rakibin zarından 3 puan düşür.", trigger: "sira_bende_zar_oncesi",
    effect: [zar("rakip", -3)], status: "hazir" },
  { id: "zar-gok-han", name: "Gök Han", image: "/cards_art/26_04_gok_han.png", set: "Zar A",
    text: "Kendi zarına 1 puan ekle. Rakibin zarından 2 puan düşür.", trigger: "sira_bende_zar_oncesi",
    effect: [zar("kendi", 1), zar("rakip", -2)], status: "hazir" },
  { id: "zar-karakoncolos", name: "Karakoncolos", image: "/cards_art/26_05_karakoncolos.png", set: "Zar A",
    text: "Rakibin zarından 2 puan düşür.", trigger: "sira_bende_zar_oncesi",
    effect: [zar("rakip", -2)], status: "hazir" },
  { id: "zar-dag-han", name: "Dağ Han", image: "/cards_art/26_06_dag_han.png", set: "Zar A",
    text: "Kendi zarına 2 puan ekle.", trigger: "sira_bende_zar_oncesi",
    effect: [zar("kendi", 2)], status: "hazir" },
  { id: "zar-mangus", name: "Mangus", image: "/cards_art/26_07_mangus.png", set: "Zar A",
    text: "Kendi zarına 2 puan ekle. Rakibin zarından 1 puan düşür.", trigger: "sira_bende_zar_oncesi",
    effect: [zar("kendi", 2), zar("rakip", -1)], status: "hazir" },
  { id: "zar-basti", name: "Bastı", image: "/cards_art/26_08_basti.png", set: "Zar A",
    text: "Kendi zarına 1 puan ekle. Rakibin zarından 2 puan düşür.", trigger: "sira_bende_zar_oncesi",
    effect: [zar("kendi", 1), zar("rakip", -2)], status: "hazir" },
  { id: "zar-deniz-han", name: "Deniz Han", image: "/cards_art/26_09_deniz_han.png", set: "Zar A",
    text: "Kendi zarına 1 puan ekle. Rakibin zarından 1 puan düşür.", trigger: "sira_bende_zar_oncesi",
    effect: [zar("kendi", 1), zar("rakip", -1)], status: "hazir" },
  { id: "zar-pura", name: "Pura", image: "/cards_art/26_10_pura.png", set: "Zar A",
    text: "Kendi zarına 3 puan ekle.", trigger: "sira_bende_zar_oncesi",
    effect: [zar("kendi", 3)], status: "hazir" },
];

// ---------------------------------------------------------------
// Parti 2: ekonomi (9)
// ---------------------------------------------------------------
const CARDS_PART2: CardDef[] = [
  { id: "eko-kahraman", name: "Kahraman", image: "/cards_art/03_02_kahraman.png", set: "Ekonomi",
    text: "Şehrinde doğum oranları yükseldi. 200 asker al.", trigger: "sira_bende",
    effect: [{ t: "asker", hedef: "kendi", miktar: 200 }], status: "hazir" },
  { id: "eko-dugun", name: "Düğün", image: "/cards_art/01_09_dugun.png", set: "Ekonomi",
    text: "Evlendin. Her oyuncudan 100 asker al.", trigger: "sira_bende",
    effect: [{ t: "asker", hedef: "tum_rakipler", miktar: 100 }], status: "hazir" },
  { id: "eko-hukumdar", name: "Hükümdar", image: "/cards_art/02_01_hukumdar.png", set: "Ekonomi",
    text: "Bankadan 400 asker borç al. En geç 4 tur sonra 600 asker olarak öde.", trigger: "sira_bende",
    effect: [{ t: "borc", alan: 400, geri_odeme: 600, sure_tur: 4 }], status: "bekliyor",
    note: "Borç takibi için tur sayacı gerekiyor." },
  { id: "eko-napolyon", name: "Napolyon", image: "/cards_art/01_02_napolyon.png", set: "Ekonomi",
    text: "İstediğin sahipsiz şehri 300 askerle satın al. Şehir doluysa sahibinden 600 askerle zorla al.", trigger: "sira_bende",
    effect: [{ t: "sehir_satin_al", bos: 300, dolu: 600 }], status: "hazir",
    note: "'Napolyon Bonapart' ayrı kart; ileride ayrıca değiştirilecek." },
  { id: "eko-iskan", name: "İskan Politikası", image: "/cards_art/09_06_iskan_politikasi_gelisim.png", set: "Ekonomi",
    text: "Sahipsiz bir şehri bedavaya al. Kartı kim çekerse çeksin, o anda en az şehri olan oyuncu alır.", trigger: "sira_bende",
    effect: [{ t: "sehir_bedava", sadece_sahipsiz: true }], status: "hazir",
    note: "Eşitlikte kartı çeken seçer." },
  { id: "eko-kitlik", name: "Kıtlık", image: "/cards_art/04_06_kitlik_s.png", set: "Ekonomi",
    text: "Haritadaki tüm oyuncular bankaya 50 asker vermek zorundadır.", trigger: "sira_bende",
    effect: [{ t: "asker", hedef: "tum_oyuncular_banka", miktar: 50 }], status: "hazir" },
  { id: "eko-vergi", name: "Vergi", image: "/cards_art/01_08_vergi_s.png", set: "Ekonomi",
    text: "Savaş çıktı. Askerlerinin %10'una devlet el koydu.", trigger: "sira_bende",
    effect: [{ t: "asker_yuzde", hedef: "tum_oyuncular", yuzde: 10, nereye: "banka" }], status: "hazir" },
  { id: "eko-kervan-soygunu", name: "Kervan Soygunu", image: "/cards_art/09_07_kervan_soygunu.png", set: "Ekonomi",
    text: "Bir rakip Er Meydanı'ndan geçip 200 asker maaşı alacağı an bu kartı oynarsın. O 200 askeri sen alırsın.", trigger: "rakip_hamlesi", olay: "er_meydani_gecis",
    effect: [{ t: "maas_calma", miktar: 200 }], status: "bekliyor",
    note: "Tepki penceresi gerekiyor." },
  { id: "eko-sahte-ferman", name: "Sahte Ferman", image: "/cards_art/09_09_sahte_ferman_mulke_el_koyma.png", set: "Ekonomi",
    text: "Birisi senin akın ya da kira yüzünden kasandan çok büyük asker alacağı an oynarsın. Asker ödemezsin; sahip olduğun en ucuz şehri ona verirsin ve borç silinir.", trigger: "rakip_hamlesi", olay: "kira_odenecek",
    effect: [{ t: "borc_iptal_sehir_devri" }], status: "bekliyor",
    note: "Tepki penceresi gerekiyor. Eşit değerde 'en ucuz şehir'i sen seçersin." },
];

// ---------------------------------------------------------------
// Parti 3: iptal, müdahale, olay, taht (15)
// ---------------------------------------------------------------
const CARDS_PART3: CardDef[] = [
  { id: "iptal-red", name: "Red", image: "/cards_art/07_01_red.png", set: "İptal",
    text: "Oynanan herhangi bir kartı iptal eder.", trigger: "rakip_hamlesi", olay: "kart_oynandi",
    effect: [{ t: "kart_iptal" }], status: "bekliyor" },
  { id: "iptal-x", name: "X", image: "/cards_art/07_03_x.png", set: "İptal",
    text: "Oynanan kartı siler.", trigger: "rakip_hamlesi", olay: "kart_oynandi",
    effect: [{ t: "kart_sil" }], status: "bekliyor" },
  { id: "iptal-gok-demir", name: "Gök Demir", image: "/cards_art/27_06_gok_demir.png", set: "İptal",
    text: "Sana yapılan akını iptal edersin. Akını başlatan oyuncu bankaya 100 asker öder.", trigger: "rakip_hamlesi", olay: "akin_ilan",
    effect: [{ t: "akin_iptal", saldiran_oder: 100 }], status: "bekliyor" },
  { id: "iptal-kara-kis", name: "Kara Kış", image: "/cards_art/27_07_kara_kis.png", set: "İptal",
    text: "Sana yapılan akını iptal edersin. Akını başlatan oyuncu bir sonraki sırasını kaybeder.", trigger: "rakip_hamlesi", olay: "akin_ilan",
    effect: [{ t: "akin_iptal", saldiran_sira_kaybi: 1 }], status: "bekliyor" },
  { id: "iptal-saman-gozu", name: "Şamanın Gözü", image: "/cards_art/27_08_samanin_gozu.png", set: "İptal",
    text: "Sana yapılan akını iptal edersin. Akını başlatan oyuncu elinden kendi seçeceği 1 kartı çöpe atar.", trigger: "rakip_hamlesi", olay: "akin_ilan",
    effect: [{ t: "akin_iptal", saldiran_kart_at: 1 }], status: "bekliyor" },
  { id: "iptal-aynali-kalkan", name: "Aynalı Kalkan", image: "/cards_art/27_09_aynali_kalkan.png", set: "İptal",
    text: "Sana yapılan akını iptal edersin. Akını başlatan oyuncu bankaya 200 asker öder.", trigger: "rakip_hamlesi", olay: "akin_ilan",
    effect: [{ t: "akin_iptal", saldiran_oder: 200 }], status: "bekliyor" },
  { id: "iptal-bilgenin-ogudu", name: "Bilgenin Öğüdü", image: "/cards_art/27_10_bilgenin_ogudu.png", set: "İptal",
    text: "Sana yapılan akını iptal edersin. Desteden 2 kart çekersin.", trigger: "rakip_hamlesi", olay: "akin_ilan",
    effect: [{ t: "akin_iptal", kendine_kart: 2 }], status: "bekliyor" },

  { id: "mudahale-machiavelli", name: "Machiavelli", image: "/cards_art/29_06_machiavelli.png", set: "Müdahale",
    text: "İki oyuncunun savaşına dışarıdan karışırsın. Desteklediğin tarafın zar toplamına +3 eklersin.", trigger: "akin_icinde", olay: "zar_sonrasi",
    effect: [{ t: "zar_destek", miktar: 3 }], status: "bekliyor" },
  { id: "mudahale-hasan-sabbah", name: "Hasan Sabbah", image: "/cards_art/29_01_hasan_sabbah.png", set: "Müdahale",
    text: "İki oyuncunun savaşına karışırsın. Hedef seçtiğin tarafın zar toplamından 3 düşürürsün.", trigger: "akin_icinde", olay: "zar_sonrasi",
    effect: [{ t: "zar_rakip", miktar: -3 }], status: "bekliyor" },
  { id: "mudahale-rasputin", name: "Rasputin", image: "/cards_art/29_02_rasputin.png", set: "Müdahale",
    text: "Desteklediğin tarafın zar toplamına 3 ekler.", trigger: "akin_icinde", olay: "zar_sonrasi",
    effect: [{ t: "zar_destek", miktar: 3 }], status: "bekliyor" },
  { id: "mudahale-kosem-sultan", name: "Kösem Sultan", image: "/cards_art/29_03_kosem_sultan.png", set: "Müdahale",
    text: "Desteklediğin tarafın zar toplamına 2 ekler. Diğer tarafın zar toplamından 1 düşürürsün.", trigger: "akin_icinde", olay: "zar_sonrasi",
    effect: [{ t: "zar_destek", miktar: 2 }, { t: "zar_rakip", miktar: -1 }], status: "bekliyor" },
  { id: "mudahale-guy-fawkes", name: "Guy Fawkes", image: "/cards_art/29_07_guy_fawkes.png", set: "Müdahale",
    text: "Akını başlatan tarafın zar toplamından 3 düşürürsün.", trigger: "akin_icinde", olay: "zar_sonrasi",
    effect: [{ t: "zar_rakip", miktar: -3, hedef_saldiran: true }], status: "bekliyor" },
  { id: "mudahale-cromwell", name: "Thomas Cromwell", image: "/cards_art/29_09_thomas_cromwell.png", set: "Müdahale",
    text: "Savunan tarafın zar toplamından 3 düşürürsün.", trigger: "akin_icinde", olay: "zar_sonrasi",
    effect: [{ t: "zar_rakip", miktar: -3, hedef_savunan: true }], status: "bekliyor" },

  { id: "veba", name: "Veba", image: "/cards_art/03_01_veba_s.png", set: "Olay",
    text: "Seçtiğin oyuncunun şehrinde veba salgını patlak verir. Üç tur boyunca o şehrin kirası yarıya düşer.", trigger: "sira_bende",
    effect: [{ t: "sehir_kira_yari", sure_tur: 3 }], status: "karar_gerekli",
    note: "Süreli etki için tur sayacı gerekiyor." },
  { id: "taht-kavgasi", name: "Taht Kavgası", image: "/cards_art/04_03_taht_kavgasi.png", set: "Taht",
    text: "Taht kurulu bir şehre el at. Sahibi tahtı tutmak için bankaya 400 asker öder; ödemezse Taht yıkılır.", trigger: "sira_bende",
    effect: [{ t: "taht_hedef", odeme: 400 }], status: "bekliyor" },
];

// ---------------------------------------------------------------
// Parti 4a: Akın başlatan (10)
// ---------------------------------------------------------------
const CARDS_PART4A: CardDef[] = [
  { id: "akin-kusatma-kuleleri", name: "Yürüyen Kuşatma Kuleleri", image: "/cards_art/21_01_yuruyen_kusatma_kuleleri.png", set: "Akın",
    text: "Bir akın başlatırsın. Hedef şehirde Kale varsa kuleler surları aşar; Kale savunması bu akında geçersiz olur.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "kale_yok_say" }], status: "bekliyor" },
  { id: "akin-zemberek", name: "Zemberek", image: "/cards_art/21_02_zemberek.png", set: "Akın",
    text: "Bir akın başlatırsın. Oklar o kadar delici ki savunan bu akına karşı sadece 1 savunma kartı oynayabilir.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "savunma_kart_siniri", sayi: 1 }], status: "bekliyor" },
  { id: "akin-humbaracilar", name: "Humbaracılar", image: "/cards_art/21_03_humbaracilar.png", set: "Akın",
    text: "Bir akın başlatırsın. Akını kaybetsen bile şehri yakan ateş yüzünden, şehrin sahibi bir tur kira alamaz.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "kira_iptal", sure_tur: 1 }], status: "bekliyor" },
  { id: "akin-calkaloz-topu", name: "Çalkaloz Topu", image: "/cards_art/21_04_calkaloz_topu.png", set: "Akın",
    text: "Bir akın başlatırsın. Zar atılmadan önce savunan bankaya 100 asker öder. Ödeyemezse şehri savaşmadan teslim eder.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "on_odeme", miktar: 100, hedef: "banka", yoksa: "teslim" }], status: "bekliyor" },
  { id: "akin-karabinalar", name: "Karabinalar", image: "/cards_art/21_05_karabinalar.png", set: "Akın",
    text: "Savunanın kasasından 100 asker alıp bankaya verirsin, sonra akın başlar. Eşitlikte akını başlatan kazanır.", trigger: "sira_bende",
    effect: [{ t: "savunan_kasa_banka", miktar: 100 }, { t: "akin_baslat" }, { t: "esitlikte", kazanan: "saldiran" }], status: "bekliyor" },
  { id: "akin-kompozit-yayi", name: "Kompozit Yayı", image: "/cards_art/21_06_kompozit_yayi.png", set: "Akın",
    text: "Bir akın başlatırsın. Uzaktan atılan oklar yüzünden savunan, zarını değiştiren kartları bu akında oynayamaz.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "savunan_zar_karti_yasak" }], status: "bekliyor" },
  { id: "akin-yatagan-kilici", name: "Yatağan Kılıcı", image: "/cards_art/21_07_yatagan_kilici.png", set: "Akın",
    text: "Bir akın başlatırsın. Akında çift zar atarsan (2-2, 4-4 vb.) şehri alırsın ve rakibin kasasından 100 asker ganimet alırsın.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "cift_zar_bonus", kasadan: 100 }], status: "bekliyor",
    note: "Savunan çift atarsa bu etki yok." },
  { id: "akin-sipahi", name: "Sipahi", image: "/cards_art/21_08_sipahi.png", set: "Akın",
    text: "Bir akın başlatırsın. Akını kazanırsan, sıran bitmeden bedava bir kez daha zar atıp ilerleyebilirsin.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "kazaninca_bedava_ilerle", zar: 1 }], status: "bekliyor" },
  { id: "akin-kadirga", name: "Kadırga ve Çekdirikler", image: "/cards_art/21_09_kadirga_ve_cekdirikler.png", set: "Akın",
    text: "Bir şehre akın başlatırsın. Akını kazanırsan bankadan 200 asker ganimet alırsın.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "kazaninca_banka", miktar: 200 }], status: "bekliyor" },
  { id: "akin-zirhli-develer", name: "Zırhlı Develer", image: "/cards_art/21_10_zirhli_develer.png", set: "Akın",
    text: "Bir akın başlatırsın. Develerin kaos yaratır; savunan bu akında destek ya da yandaş kartı oynayamaz.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "savunan_destek_yasak" }], status: "bekliyor" },
];

// ---------------------------------------------------------------
// Parti 4b: Akın başlatan (10)
// ---------------------------------------------------------------
const CARDS_PART4B: CardDef[] = [
  { id: "akin-hukumdar-su", name: "Hükümdar Şu", image: "/cards_art/27_01_hukumdar_su.png", set: "Akın",
    text: "Bir akın başlatırsın. Akını kazanırsan rakip, bankaya ödeyeceği 200 askerlik cezayı senin kasana da öder.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "kazaninca_ceza_kasana", miktar: 200 }], status: "bekliyor" },
  { id: "akin-alpamis", name: "Alpamış", image: "/cards_art/27_02_alpamis.png", set: "Akın",
    text: "Bir akın başlatırsın. Akını kazanıp şehri ele geçirirsen, rakibin elindeki kartlardan rastgele 1 tanesini alırsın.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "fethedince_kart_al", miktar: 1 }], status: "bekliyor" },
  { id: "akin-teoman", name: "Teoman", image: "/cards_art/27_03_teoman.png", set: "Akın",
    text: "Bir akın başlatırsın. Zarlar atılmadan önce rakip sana 100 asker haraç öder.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "harac", miktar: 100 }], status: "bekliyor" },
  { id: "akin-tarkan", name: "Tarkan", image: "/cards_art/27_04_tarkan.png", set: "Akın",
    text: "Bir akın başlatırsın. Zarlarına +2 eklersin. Akını kaybedersen kaçtığın için bankaya ceza ödemezsin.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, zar("kendi", 2), { t: "kaybedince_ceza_yok" }], status: "bekliyor" },
  { id: "akin-salur-kazan", name: "Salur Kazan", image: "/cards_art/27_05_salur_kazan.png", set: "Akın",
    text: "Bir akın başlatırsın. Rakip hazırlıksız yakalanır; elindeki zar düşürme kartlarını kullanamaz, sadece çıplak zarıyla karşılık verir.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "savunan_zar_karti_yasak" }], status: "bekliyor" },
  { id: "akin-tepegoz-magarasi", name: "Tepegöz'ün Mağarası", image: "/cards_art/09_10_tepegozun_magarasi.png", set: "Akın",
    text: "Tepegözü çatışmaya ikna ettin. En yakın rakip şehrine +2 zar puanıyla akın başlatırsın.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat", hedef: "en_yakin_rakip" }, zar("kendi", 2)], status: "bekliyor",
    note: "En yakın şehir için kare mesafesi gerekiyor." },
  { id: "akin-subedey", name: "Sübedey", image: "/cards_art/10_06_subedey_kizil_suvari.png", set: "Akın",
    text: "Aynı turda iki farklı şehre üst üste akın başlatabilirsin. Bu akınlarda zarlarına +1 eklenir. Akınlardan birini kaybedersen 250, ikisini de kaybedersen 700 asker bankaya ödersin.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "cift_akin", zar_bonus: 1, ceza_bir: 250, ceza_iki: 700 }], status: "bekliyor" },
  { id: "akin-jack-the-ripper", name: "Jack the Ripper", image: "/cards_art/22_01_jack_the_ripper.png", set: "Akın",
    text: "200 asker bankaya öde ve bir akın başlat.", trigger: "sira_bende",
    effect: [{ t: "on_odeme", miktar: 200, hedef: "banka" }, { t: "akin_baslat" }], status: "bekliyor" },
  { id: "akin-mete-han", name: "Mete Han (Oğuz Kağan)", image: "/cards_art/10_02_mete_han_oguz_kagan_s.png", set: "Akın",
    text: "Düzenli bir ordu kurdun. En yakın düşman şehrine akın başlatırsın; akını kazanırsan orduna 100 asker alırsın.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat", hedef: "en_yakin_rakip" }, { t: "kazaninca_kasa", miktar: 100 }], status: "bekliyor",
    note: "'Islıklı Ok (Mete Han)' ayrı kart." },
  { id: "akin-bozkir-atesi", name: "Bozkır Ateşi", image: "/cards_art/16_04_bozkir_atesi.png", set: "Akın",
    text: "Sürpriz bir baskınla, en az askeri olan oyuncunun herhangi bir şehrine akın başlatırsın.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat", hedef: "en_az_asker_oyuncu" }], status: "bekliyor" },
];

// ---------------------------------------------------------------
// Parti 5: Akın başlatan (10)
// ---------------------------------------------------------------
const CARDS_PART5: CardDef[] = [
  { id: "akin-tulpar", name: "Tulpar (Göklerin Kanatları)", image: "/cards_art/16_03_tulparin_kanatlari.png", set: "Akın",
    text: "Piyonunu haritadaki herhangi bir oyuncunun şehrine doğrudan uçurur ve anında akın başlatırsın.", trigger: "sira_bende",
    effect: [{ t: "piyon_isinla", hedef: "rakip_sehir" }, { t: "akin_baslat" }], status: "bekliyor",
    note: "'Göklerin Sadık Kanadı' ayrı kart." },
  { id: "akin-deliler-ocagi", name: "Deliler Ocağı", image: "/cards_art/16_01_deliler_ocagi.png", set: "Akın",
    text: "İstediğin oyuncuya akın başlatırsın. Hedefte Kale yoksa, savunan zar atmadan önce bankaya 100 asker öder.", trigger: "sira_bende",
    effect: [{ t: "kale_yoksa_on_odeme", miktar: 100, hedef: "banka" }, { t: "akin_baslat" }], status: "bekliyor" },
  { id: "akin-yildirim-baskini", name: "Yıldırım Baskını", image: "/cards_art/30_01_yildirim_baskini.png", set: "Akın",
    text: "Tur sırasında ilerleme zarların toplamı 7'den büyük gelirse, +1 zar avantajıyla anında bir akın başlatırsın.", trigger: "sira_bende_zar_sonrasi",
    effect: [{ t: "ilerleme_7_ustu_ise" }, { t: "akin_baslat" }, zar("kendi", 1)], status: "bekliyor" },
  { id: "akin-kanuni-tugra", name: "Kanuni'nin Tuğrası", image: "/cards_art/16_05_kanuninin_tugrasi.png", set: "Akın",
    text: "Masanın en çok askeri olan oyuncusuna doğrudan akın başlatırsın. Akını kazanırsan şehri almazsın; bunun yerine 450 asker tazminat alırsın.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat", hedef: "en_cok_asker_oyuncu" }, { t: "kazaninca_sehir_yerine_tazminat", miktar: 450 }], status: "bekliyor" },
  { id: "akin-huma", name: "Hüma (Devlet Kuşu)", image: "/cards_art/17_01_huma.png", set: "Akın",
    text: "Taht kurulu ya da +3 Kaleli en güçlü şehirlerden birine doğrudan akın başlatırsın. Zayıf şehirlerde kullanılamaz. Akını kaybedersen bankaya 500 asker ödersin.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat", hedef: "guclu_sehir" }, { t: "kaybedince_banka", miktar: 500 }], status: "bekliyor",
    note: "'Güçlü şehir': Taht var veya Kale +3." },
  { id: "akin-abra", name: "Abra (Yeraltı Ejderi)", image: "/cards_art/17_02_abra.png", set: "Akın",
    text: "Akın başlatırken zarlarına +2 eklersin. Akını kaybedersen piyonun 2 kare geri gider.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, zar("kendi", 2), { t: "kaybedince_geri", kare: 2 }], status: "bekliyor" },
  { id: "akin-wendigo", name: "Wendigo (Açlık Oyunları)", image: "/cards_art/18_01_wendigo.png", set: "Akın",
    text: "Hedefe zar atmadan akın başlatırsın. Taraflar sırayla 50'şer asker bankaya öder; ilk askeri biten ya da çekilen akını kaybeder ve şehri kaybeder.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "aclik_oyunlari", adim: 50 }], status: "bekliyor",
    note: "Özel alt motor gerekiyor: zarsız sıralı ödeme döngüsü." },
  { id: "akin-yildirim-bayezid", name: "Yıldırım Bayezid'in Sürati", image: "/cards_art/15_05_yildirim_bayezidin_surati.png", set: "Akın",
    text: "Bir rakip turunu bitirdiğinde araya girersin ve istediğin bir oyuncuya akın başlatırsın.", trigger: "rakip_hamlesi", olay: "tur_bitti",
    effect: [{ t: "tur_bitince_araya_gir" }, { t: "akin_baslat" }], status: "bekliyor" },
  { id: "akin-mutlak-kudret", name: "Mutlak Kudret (Attila)", image: "/cards_art/30_10_mutlak_kudret_attila.png", set: "Akın",
    text: "Bir akın başlatırsın. Bu akında, haritada sahip olduğun her şehir için zarlarına +1 eklenir.", trigger: "sira_bende_zar_oncesi",
    effect: [{ t: "akin_baslat" }, { t: "sehir_basina_zar", miktar: 1 }], status: "bekliyor",
    note: "'Atilla (Tanrının Kırbacı)' ayrı kart." },
  { id: "akin-caka-bey", name: "Çaka Bey (Donanma Çıkarması)", image: "/cards_art/16_02_caka_bey.png", set: "Akın",
    text: "Masadaki bir oyuncunun sana en uzak şehrine doğrudan akın başlatırsın. Akını kaybedersen 200 yerine sadece 50 asker bankaya ödersin.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat", hedef: "en_uzak_sehir" }, { t: "kaybedince_banka", miktar: 50 }], status: "bekliyor",
    note: "'En uzak şehir' için kare mesafesi gerekiyor." },
];

// ---------------------------------------------------------------
// Parti 6: Akına karşı savunma (10)
// ---------------------------------------------------------------
const CARDS_PART6: CardDef[] = [
  { id: "savunma-derbent", name: "Derbent Muhafızları", image: "/cards_art/12_01_derbent_muhafizlari.png", set: "Savunma",
    text: "Sana yapılan akına karşı oynarsın. Zar atılmaz, akın anında başarısız sayılır. Akını başlatan 300 asker bankaya öder.", trigger: "rakip_hamlesi", olay: "akin_ilan",
    effect: [{ t: "akin_iptal", saldiran_oder: 300 }], status: "bekliyor" },
  { id: "savunma-kurt-kapani", name: "Kurt Kapanı", image: "/cards_art/12_02_kurt_kapani.png", set: "Savunma",
    text: "Sana akın yapıldığında gizlice oynarsın. Akını kazanırsan akını başlatan 200 asker öder ve şehir sende kalır.", trigger: "rakip_hamlesi", olay: "akin_ilan",
    effect: [{ t: "savunma_kazaninca", saldiran_oder: 200 }], status: "bekliyor" },
  { id: "savunma-yakip-yikma", name: "Yakıp Yıkma", image: "/cards_art/12_03_yakip_yikma.png", set: "Savunma",
    text: "Sana yapılan akını kaybedip şehri teslim etmek zorunda kaldığında oynarsın. Şehrin kaynaklarını yakarsın; şehri alan oyuncu o turda kira alamaz.", trigger: "rakip_hamlesi", olay: "akin_kaybi",
    effect: [{ t: "kaybedince_kira_yok", sure_tur: 1 }], status: "bekliyor" },
  { id: "savunma-agir-kis", name: "Ağır Kış", image: "/cards_art/12_04_agir_kis.png", set: "Savunma",
    text: "Bir oyuncu şehrine akın başlattığında, zar atılmadan önce oynarsın. Akını başlatanın zarına -3 uygulanır.", trigger: "akin_icinde", olay: "zar_oncesi",
    effect: [zar("rakip", -3)], status: "bekliyor" },
  { id: "savunma-orada-dur", name: "Orada Dur", image: "/cards_art/12_05_orada_dur.png", set: "Savunma",
    text: "Sana yapılan akını kaybettiğinde oynarsın. Şehri teslim etmezsin; 500 asker bankaya öder ya da şehri 250'ye bankaya satarsın.", trigger: "rakip_hamlesi", olay: "akin_kaybi",
    effect: [{ t: "kaybedince_secim", odeme: 500, satis_bedeli: 250 }], status: "bekliyor" },
  { id: "savunma-plevne-ruhu", name: "Plevne Ruhu", image: "/cards_art/12_06_plevne_ruhu.png", set: "Savunma",
    text: "Sana akın yapıldığında oynarsın. Bankaya 300 asker öderse akın devam eder; ödemezse akın başlamaz ve tur biter.", trigger: "rakip_hamlesi", olay: "akin_ilan",
    effect: [{ t: "on_odeme", miktar: 300, hedef: "banka", yoksa: "akin_iptal_tur_biter" }], status: "bekliyor" },
  { id: "savunma-kursad-yemini", name: "Kürşad'ın Yemini", image: "/cards_art/12_07_kursadin_yemini.png", set: "Savunma",
    text: "Sana akın yapan rakibin toplam askeri senin askerinden en az 500 fazlaysa oynayabilirsin. Zarın otomatik 12 (6-6) sayılır.", trigger: "rakip_hamlesi", olay: "akin_ilan",
    effect: [{ t: "asker_farki_sart", fark: 500 }, { t: "zar_sabit", deger: 12 }], status: "bekliyor" },
  { id: "savunma-col-kaplani", name: "Çöl Kaplanı", image: "/cards_art/12_08_col_kaplani.png", set: "Savunma",
    text: "Kasan tamamen sıfırlandığında ya da derebeyi olmak üzereyken kullanabilirsin. Şehrin düşmez; masadaki her oyuncu sana 200 asker yardım eder.", trigger: "pasif",
    effect: [{ t: "kasa_sifir_koruma" }, { t: "herkesten_asker", miktar: 200 }], status: "bekliyor",
    note: "Derebeyi sistemi eklenmedi; sadece kasa sıfır koşulu uygulanır." },
  { id: "savunma-mohac-tuzagi", name: "Mohaç Tuzağı", image: "/cards_art/12_09_mohac_tuzagi.png", set: "Savunma",
    text: "Sana akın başlatan rakip zarlarını attıktan sonra oynarsın. Rakip çok yüksek atarsa (örn. 5-5) akın iptal olur ve rakibin sana en yakın şehri boşa düşer.", trigger: "akin_icinde", olay: "zar_sonrasi",
    effect: [{ t: "yuksek_zar_iptal", esik: 10 }, { t: "rakip_en_yakin_sehir_bosalt" }], status: "karar_gerekli",
    note: "'Çok yüksek' eşiği ve en yakın şehir hesabı teyit bekliyor." },
  { id: "savunma-lagertha", name: "Lagertha (Kalkan Duvarı)", image: "/cards_art/13_06_lagertha.png", set: "Savunma",
    text: "Sana yapılan akında zarları kaybetsen bile oynarsın. Savaş berabere sayılır: şehri kaybetmezsin, ceza ödemezsin.", trigger: "rakip_hamlesi", olay: "akin_kaybi",
    effect: [{ t: "kaybedince_berabere" }], status: "bekliyor" },
];

// ---------------------------------------------------------------
// Parti 7: etki ve tepki kartları (6)
// ---------------------------------------------------------------
const CARDS_PART7: CardDef[] = [
  { id: "etki-ricat", name: "Taktiksel Ricat", image: "/cards_art/11_02_taktikal_ricat.png", set: "Etki",
    text: "Sana yapılan akını kaybedersen oynarsın. Şehri teslim etmezsin; akını başlatandan 200 asker tazminat alırsın.", trigger: "rakip_hamlesi", olay: "akin_kaybi",
    effect: [{ t: "kaybedince_secim", tazminat_alir: 200, sehir_teslim_yok: true }], status: "bekliyor" },
  { id: "etki-brutus", name: "Sende mi Brutus", image: "/cards_art/09_05_sende_mi_brutus.png", set: "Etki",
    text: "Bir rakip pahalı bir şehrine düştüğünde oynarsın. O anki kirayı ödemez. Ama o rakip bir dahaki sefer senin bir şehrine düşerse, ödemesi gereken kiranın 2 katını sana öder.", trigger: "rakip_hamlesi", olay: "kira_odenecek",
    effect: [{ t: "kira_muafiyet" }, { t: "gelecek_kira_iki_kat" }], status: "bekliyor",
    note: "'Pahalı' eşiği teyit bekliyor. Gelecek kira için durum takibi gerekiyor." },
  { id: "etki-umay-ana", name: "Umay Ana'nın Şefkati", image: "/cards_art/09_03_umay_ananin_sefkati.png", set: "Etki",
    text: "İflas ettiğin ya da son şehrini kaybetmek üzere olduğun anda oynarsın. Bankadan 400 asker alırsın ve iflas etmezsin.", trigger: "rakip_hamlesi", olay: "iflas_ani",
    effect: [{ t: "iflas_engel", bankadan: 400 }], status: "bekliyor" },
  { id: "etki-devsirme", name: "Devşirme Sistemi", image: "/cards_art/09_04_devsirme_sistemi.png", set: "Etki",
    text: "Birine akın yapmadan hemen önce oynarsın. Rakipten 200 asker zorla kendi kasana alırsın. Rakipte 100 asker yoksa akın otomatik kazanılır ve şehir sana geçer.", trigger: "sira_bende",
    effect: [{ t: "rakipten_asker_al", miktar: 200 }, { t: "yetersizse_otomatik_kazan", esik: 100 }], status: "bekliyor" },
  { id: "etki-kan-dolu-fici", name: "Kan Dolu Fıçı", image: "/cards_art/09_02_kan_dolu_fici_tomris_hatun.png", set: "Etki",
    text: "Sana yapılan akını kazandığında oynarsın. Akını başlatan normal 200 yerine 400 asker öder: 150'si bankaya, 250'si senin kasana.", trigger: "rakip_hamlesi", olay: "akin_kazanildi",
    effect: [{ t: "kazaninca_ceza", toplam: 400, banka: 150, kasa: 250 }], status: "hazir" },
  { id: "etki-timur-fil", name: "Fillerin Yürüyüşü (Timur)", image: "/cards_art/09_01_fillerin_yuruyusu_timur.png", set: "Etki",
    text: "Akın yaptığında zarlar atılır. Zar sonucunda kaybediyorsan bu kartı oynarsın; zarlar iptal olur ve akını kazanırsın. Şehri alırsan bankaya 250 asker ödersin.", trigger: "akin_icinde", olay: "zar_sonrasi",
    effect: [{ t: "zar_iptal_kazan" }, { t: "fethedince_banka", miktar: 250 }], status: "bekliyor" },
];

// ---------------------------------------------------------------
// Parti 8: özel Akın kartları (10)
// ---------------------------------------------------------------
const CARDS_PART8: CardDef[] = [
  { id: "akin-gun-han", name: "Gün Han (Güneşin Yakıcı Yüzü)", image: "/cards_art/23_01_gun_han.png", set: "Akın",
    text: "Bir akın başlatırsın. Savunan elindeki kapalı kartları masaya açar ve akın bitene kadar açık oynar.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "savunan_kartlari_acar" }], status: "bekliyor" },
  { id: "akin-dracula", name: "Dracula (Kan Arzusu)", image: "/cards_art/23_02_dracula.png", set: "Akın",
    text: "Bir akın başlatırsın. Akını kazanırsan şehri alırsın ve rakibin kasasından 200 asker zorla kendi kasana geçer.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "kazaninca_sehir_ve_asker", miktar: 200 }], status: "bekliyor" },
  { id: "akin-vezir-tonyukuk", name: "Vezir Tonyukuk", image: "/cards_art/23_03_vezir_tonyukuk.png", set: "Akın",
    text: "Bir akın başlatırsın. Akını kaybedersen bu yenilgi sayılmaz, taktiksel geri çekilme olur; bankaya ceza ödemezsin.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "kaybedince_ceza_yok" }], status: "bekliyor" },
  { id: "akin-osman-gazi", name: "Osman Gazi", image: "/cards_art/23_04_osman_gazi.png", set: "Akın",
    text: "Taht kurulmamış herhangi bir rakip şehrine akın başlatırsın. Akını kazanırsan, bankaya taht bedeli (200) ödemeden o şehirde anında Taht kurarsın.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat", hedef: "taht_olmayan_rakip" }, { t: "kazaninca_bedava_taht" }], status: "bekliyor" },
  { id: "akin-kanuni-sultan", name: "Kanuni Sultan Süleyman", image: "/cards_art/23_05_kanuni_sultan_suleyman.png", set: "Akın",
    text: "Masadaki en pahalı (ya da kirası en yüksek) rakip şehrine akın başlatırsın. Bu akın ilan edildiğinde rakip RED ya da X ile akını iptal edemez.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat", hedef: "en_pahali_rakip_sehir" }, { t: "red_x_yasak" }], status: "bekliyor",
    note: "Şehirler eşit değerde (500); kira en yüksek olan şehir alınır." },
  { id: "akin-bumin-kagan", name: "Bumin Kağan", image: "/cards_art/23_06_bumin_kagan.png", set: "Akın",
    text: "Bir akın başlatırsın. Zar atmadan önce diğer oyuncular isterse kasana 100 asker hibe edebilir. Akını kazanırsan bankadan 200 ganimet alırsın.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "gonullu_hibe", miktar: 100 }, { t: "kazaninca_banka", miktar: 200 }], status: "bekliyor" },
  { id: "akin-alp-arslan", name: "Alp Arslan (Malazgirt Aslanı)", image: "/cards_art/23_07_alp_arslan.png", set: "Akın",
    text: "Bir akın başlatırsın. Akını kazanırsan şehri alır ve rakip lideri esir alırsın; rakip esir bedeli ödemek zorunda kalır.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "esir_al" }], status: "karar_gerekli",
    note: "Esir bedeli tutarı teyit bekliyor. 'Arena' haritada yok." },
  { id: "akin-hirtik", name: "Hırtık", image: "/cards_art/23_08_hirtik.png", set: "Akın",
    text: "Bir akın başlatırsın. Rakibe 400 asker karşılığında akından vazgeçmeyi önerirsin. Kabul etmezse rakipten 100 asker alırsın ve zar atılır.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "vazgecme_teklifi", bedel: 400 }, { t: "reddederse_asker_al", miktar: 100 }], status: "bekliyor" },
  { id: "akin-ubir", name: "Ubır (Doymak Bilmez Hortlak)", image: "/cards_art/23_09_ubir.png", set: "Akın",
    text: "Bir akın başlatırsın. Akını kazanırsan masadaki en zengin oyuncu sana 100 asker verir.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "kazaninca_mukafat", miktar: 100, kimden: "en_zengin_oyuncu" }], status: "bekliyor" },
  { id: "akin-alp-er-tunga", name: "Alp Er Tunga (Destansı Saka Hükümdarı)", image: "/cards_art/23_10_alp_er_tunga.png", set: "Akın",
    text: "Bir akın başlatırsın. Akında zar farkını kazanırsan fark başına 50 asker kazanırsın; kaybedersen fark başına 50 asker ödersin.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "fark_basina_asker", miktar: 50 }], status: "bekliyor" },
];

// ---- Parti 9: eksik kartlar (+2 kart, kutsal ve büyü) ----
const CARDS_PART9: CardDef[] = [
  { id: "cek-odin-kuzgunlari", name: "Odin'in Kuzguları (Hugin ve Munin)", image: "/cards_art/29b_01_odinin_kuzgunlari.png", set: "Ek",
    text: "Desteden 2 kart çekersin.", trigger: "sira_bende",
    effect: [{ t: "kart_cek", miktar: 2 }], status: "hazir" },
  { id: "cek-ulu-kam-transi", name: "Ulu Kam'ın Transı", image: "/cards_art/29b_02_ulu_kamin_transi.png", set: "Ek",
    text: "Desteden 2 kart çekersin.", trigger: "sira_bende",
    effect: [{ t: "kart_cek", miktar: 2 }], status: "hazir" },
  { id: "cek-delphi-kahini", name: "Delphi Kahini'nin Görüleri", image: "/cards_art/29b_03_delphi_kahininin_goruleri.png", set: "Ek",
    text: "Desteden 2 kart çekersin.", trigger: "sira_bende",
    effect: [{ t: "kart_cek", miktar: 2 }], status: "hazir" },
  { id: "cek-golge-ulaklar", name: "Gölge Ulaklar", image: "/cards_art/29b_04_golge_ulaklar.png", set: "Ek",
    text: "Desteden 2 kart çekersin.", trigger: "sira_bende",
    effect: [{ t: "kart_cek", miktar: 2 }], status: "hazir" },
  { id: "cek-volva-runleri", name: "Völva'nın Kanlı Rünleri", image: "/cards_art/29b_05_volvanin_kanli_runleri.png", set: "Ek",
    text: "Desteden 2 kart çekersin.", trigger: "sira_bende",
    effect: [{ t: "kart_cek", miktar: 2 }], status: "hazir" },
  { id: "cek-atalarin-mirasi", name: "Ataların Mirası (Kutadgu Bilig)", image: "/cards_art/29b_06_atalarin_mirasi.png", set: "Ek",
    text: "Desteden 2 kart çekersin.", trigger: "sira_bende",
    effect: [{ t: "kart_cek", miktar: 2 }], status: "hazir" },
  { id: "cek-iskenderiye-kulleri", name: "İskenderiye'nin Külleri", image: "/cards_art/29b_07_iskenderiyenin_kulleri.png", set: "Ek",
    text: "Desteden 2 kart çekersin.", trigger: "sira_bende",
    effect: [{ t: "kart_cek", miktar: 2 }], status: "hazir" },
  { id: "cek-saray-muneccimi", name: "Saray Müneccimi", image: "/cards_art/29b_08_saray_muneccimi.png", set: "Ek",
    text: "Desteden 2 kart çekersin.", trigger: "sira_bende",
    effect: [{ t: "kart_cek", miktar: 2 }], status: "hazir" },
  { id: "cek-karanlik-ahit", name: "Karanlık Ahit", image: "/cards_art/29b_09_karanlik_ahit.png", set: "Ek",
    text: "Desteden 2 kart çekersin.", trigger: "sira_bende",
    effect: [{ t: "kart_cek", miktar: 2 }], status: "hazir" },
  { id: "cek-sehrazat-kurnazligi", name: "Şehrazat'ın Kurnazlığı", image: "/cards_art/29b_10_sehrazatin_kurnazligi.png", set: "Ek",
    text: "Desteden 2 kart çekersin.", trigger: "sira_bende",
    effect: [{ t: "kart_cek", miktar: 2 }], status: "hazir" },
  { id: "kutsal-ittifak", name: "Kutsal İttifak (Haçlı Seferi)", image: "/cards_art/31_01_kutsal_ittifak.png", set: "Ek",
    text: "Bir oyuncu 4 Kutsal Şehre ulaşmak üzereyken oynanır. Ona bir akın başlatırsın (+2 zar). Diğer oyuncular kişi başı 600 asker karşılığında birer akın yapabilir.", trigger: "rakip_hamlesi", olay: "kutsal_sehir_hedefi",
    effect: [{ t: "kutsal_hedef_engel", sehir: 3 }, { t: "akin_baslat", zar_bonus: 2 }], status: "karar_gerekli",
    note: "Kişi başı 600 ödemenin kime gideceği teyit bekliyor." },
  { id: "karanlik-tilsim", name: "Karanlık Tılsım (Kaderi Çalmak)", image: "/cards_art/31_02_karanlik_tilsim.png", set: "Ek",
    text: "Akın başlatan rakip zar değiştiren bir kart oynarsa devreye girersin. Rakibin o kartın etkisi tersine döner: verilen + puanlar sana, - puanlar rakibe gider.", trigger: "rakip_hamlesi", olay: "kart_oynandi",
    effect: [{ t: "kart_etkisi_ters" }], status: "bekliyor" },
  { id: "yikilan-kibir", name: "Yıkılan Kibir (Utanç Yürüyüşü)", image: "/cards_art/31_03_yikilan_kibir.png", set: "Ek",
    text: "Akın başlatılan rakip zar değiştiren bir kart oynarsa devreye girer. Savunan avantaja rağmen akını kaybederse, rakibin elinden açıkça seçtiğin 1 kartı alırsın.", trigger: "rakip_hamlesi", olay: "akin_kaybi",
    effect: [{ t: "kaybedince_kart_al", miktar: 1 }], status: "bekliyor" },
  { id: "celik-ayna", name: "Çelik Ayna (Gorgon Kalkanı)", image: "/cards_art/31_04_celik_ayna.png", set: "Ek",
    text: "Kullanılan bir kartın etkisini doğrudan o kartı kullanan kişiye yönlendirirsin.", trigger: "rakip_hamlesi", olay: "kart_oynandi",
    effect: [{ t: "etki_yonlendir" }], status: "bekliyor" },
  { id: "kan-sarhosluğu", name: "Kan Sarhoşluğu (Durdurulamaz İhtiras)", image: "/cards_art/31_05_kan_sarhoslugu.png", set: "Ek",
    text: "400 asker karşılığında bir akın başlatırsın. Akını kazandığın sürece akın yapmaya devam edersin. Kaybedersen 500 asker verip tekrar deneyebilirsin. Masadaki bir oyuncu, ancak 800 asker ödeyerek bu kartı iptal edebilir.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "on_odeme", miktar: 400, hedef: "banka" }, { t: "tekrar_akin", kaybedince_odeme: 500 }, { t: "iptal_bedeli", miktar: 800 }], status: "hazir" },
  { id: "son-sahne", name: "Son Sahne (Pusudan Çıkış)", image: "/cards_art/31_07_son_sahne.png", set: "Ek",
    text: "Bir oyuncu kart iptali ya da akın iptali yaptığında aniden devreye girersin. İstediğin bir oyuncuya akın başlatırsın.", trigger: "rakip_hamlesi", olay: "kart_iptali",
    effect: [{ t: "iptal_aninda_akin" }], status: "bekliyor" },
  { id: "bana-mi-aldin", name: "Bana mı Aldın (Taht Gaspı)", image: "/cards_art/31_08_bana_mi_aldin.png", set: "Ek",
    text: "Bir oyuncu bir şehri satın aldığında ya da akınla fethettiğinde oynarsın. O şehir anında senin olur.", trigger: "rakip_hamlesi", olay: "sehir_satin_alma",
    effect: [{ t: "satin_alma_gasp" }], status: "bekliyor" },
  { id: "degis-tokus", name: "Değiş Tokuş (Kader Bağları)", image: "/cards_art/31_09_degis_tokus.png", set: "Ek",
    text: "Elinde olan kartların sayısı önemsiz. Rakibe bakmadan, istediğin bir oyuncunun elindeki tüm kartlarla zorla takas edersin.", trigger: "sira_bende",
    effect: [{ t: "el_takasi" }], status: "bekliyor" },
  { id: "viyana-savunmasi", name: "Viyana Savunması", image: "/cards_art/31_10_viyana_savunmasi.png", set: "Ek",
    text: "İstediğin iki şehre 300 asker karşılığında +2 Kale savunması eklersin.", trigger: "sira_bende",
    effect: [{ t: "kale_savunma_ekle", sehir_sayisi: 2, bedel: 300 }], status: "bekliyor" },
];

// ---- Parti 10: eksik kartlar (kara kış, ekonomi, olay, akın) ----
const CARDS_PART10: CardDef[] = [
  { id: "kara-kis-dondur", name: "Kara Kış (Dondurucu Soğuk)", image: "/cards_art/31_06_kara_kis.png", set: "Ek",
    text: "Hedeflediğin oyuncuyu 1 tam tur boyunca dondurursun. Donan oyuncu pas geçer.", trigger: "sira_bende",
    effect: [{ t: "oyuncu_dondur", sure_tur: 1 }], status: "hazir" },
  { id: "ekn-imparatorluk-fermani", name: "İmparatorluk Fermanı", image: "/cards_art/30_02_imparatorluk_fermani.png", set: "Ek",
    text: "Kasada 1000 asker varken oynanır. Haritada boştaki bir şehri 800 asker karşılığında doğrudan satın alırsın.", trigger: "sira_bende",
    effect: [{ t: "kasa_kosulu", esik: 1000 }, { t: "sehir_satin_al_sabit", bedel: 800 }], status: "hazir" },
  { id: "ekn-seytanin-pazarligi", name: "Şeytanın Pazarlığı", image: "/cards_art/30_03_seytanin_pazarligi.png", set: "Ek",
    text: "300 asker ödersin. Elindeki bir şehri, istediğin bir rakibin şehriyle zorla takas edersin.", trigger: "sira_bende",
    effect: [{ t: "asker_ode", miktar: 300 }, { t: "sehir_takas_zorla" }], status: "bekliyor" },
  { id: "ekn-kor-kin", name: "Kör Kin", image: "/cards_art/30_04_kor_kin.png", set: "Ek",
    text: "Bu tur masada yapılacak tüm akınları, seçeceğin tek bir oyuncuya yönlendirirsin.", trigger: "rakip_hamlesi", olay: "akin_ilan",
    effect: [{ t: "tur_akinlari_yonlendir" }], status: "bekliyor" },
  { id: "ekn-kaderin-bedeli", name: "Kaderin Bedeli (Samanik Avinler)", image: "/cards_art/30_05_kaderin_bedeli.png", set: "Ek",
    text: "Kendi turunda 300 asker ödeyip desteden 2 yeni kart çekersin.", trigger: "sira_bende",
    effect: [{ t: "asker_ode", miktar: 300 }, { t: "kart_cek", miktar: 2 }], status: "hazir" },
  { id: "ekn-kulleriden-dogus", name: "Küllerinden Doğuş (Anka)", image: "/cards_art/30_06_kullerinden_dogus.png", set: "Ek",
    text: "Elinde bulunan tüm kartları çöpe atıp, attığın sayı kadar desteden yeni kart çekersin.", trigger: "sira_bende",
    effect: [{ t: "el_cop_yeniden_cek" }], status: "bekliyor",
    note: "Atılan kart sayısı kadar çekme için el sayısı girişi gerekir." },
  { id: "ekn-buyuk-kumpas", name: "Büyük Kumpas", image: "/cards_art/30_07_buyuk_kumpas.png", set: "Ek",
    text: "Hedeflediğin bir oyuncunun elindeki tüm kartları çöpe atırsın. O oyuncu, masadaki diğer her oyuncudan rastgele kapalı birer kart almak zorunda kalır.", trigger: "sira_bende",
    effect: [{ t: "hedef_el_cop" }, { t: "rastgele_kapali_kart_al" }], status: "bekliyor" },
  { id: "ekn-parghalinin-kibri", name: "Pargalı'nın Kibri", image: "/cards_art/30_08_pargalinin_kibri.png", set: "Ek",
    text: "Bir akın başlatırsın. Bu akında zarların toplamı çift sayıysa, hemen peş peşe bir akın daha yapma hakkı kazanırsın.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "cift_toplam_tekrar_akin" }], status: "bekliyor" },
  { id: "ekn-golge-oyunlari", name: "Gölge Oyunları", image: "/cards_art/30_09_golge_oyunlari.png", set: "Ek",
    text: "Sana yapılan bir akında hedeflenen şehri kaybedersen, kaybettiğin şehri elinde bulunan daha değerli bir şehirle değiştirip rakibe onu verirsin.", trigger: "rakip_hamlesi", olay: "akin_kaybi",
    effect: [{ t: "kayip_sehir_degis" }], status: "bekliyor" },
  { id: "ekn-mutlak-kudret-attila", name: "Atilla (Tanrının Kırbacı)", image: "/cards_art/06_10_atilla_tanrinin_kirbaci.png", set: "Ek",
    text: "Masadaki en çok askeri olan oyuncuya akın başlatırsın. Zarları atıp sonuca göre karar verirsin; zarın istediğin gibi gelmezse ceza ödemezsin.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat", hedef: "en_cok_asker_oyuncu" }, { t: "istenmeyen_zar_ceza_yok" }], status: "bekliyor",
    note: "Mutlak Kudret (Attila) ile ayrı kart." },
  { id: "ekn-kut-kaybi", name: "Kut'un Kaybı", image: "/cards_art/04_07_kutun_kaybi_s.png", set: "Ek",
    text: "O an oyunda en çok askeri olan oyuncu askerlerinin %25'ini kaybeder ve bu askerler bankaya atılır.", trigger: "aninda",
    effect: [{ t: "en_cok_asker_yuzde_kayip", yuzde: 25, nereye: "banka" }], status: "hazir" },
  { id: "ekn-ihanet-cemberi", name: "İhanet Çemberi", image: "/cards_art/04_08_ihanet_cemberi.png", set: "Ek",
    text: "Bir oyuncu Taht ya da Kalesini inşa ettiği anda bu kartı oynarsın. O yapı aslında senin adına yapılmış sayılır.", trigger: "rakip_hamlesi", olay: "insa",
    effect: [{ t: "insa_devral" }], status: "bekliyor" },
  { id: "ekn-ebul-feth", name: "Ebû'l-Feth", image: "/cards_art/04_09_ebul_feth.png", set: "Ek",
    text: "Kart senin eline geçtiği anda, yapılan tüm akınlardan 50 asker kazanırsın.", trigger: "pasif",
    effect: [{ t: "her_akin_bonus", miktar: 50 }], status: "bekliyor" },
  { id: "ekn-gumus-akce", name: "Gümüş Akçe", image: "/cards_art/04_10_gumus_akce.png", set: "Ek",
    text: "Bir oyuncu sana karşı bir kader kartı oynadığında, 150 asker karşılığında onu başka bir oyuncuya yönlendirirsin.", trigger: "rakip_hamlesi", olay: "kader_karti",
    effect: [{ t: "kader_yonlendir", bedel: 150 }], status: "bekliyor" },
  { id: "ekn-gok-tengri-kudreti", name: "Gök Tengri'nin Kudreti (İlahi Gazap)", image: "/cards_art/16_08_gok_tengrinin_kudreti.png", set: "Ek",
    text: "Zarlar atılmadan oynanır. Kendi zar toplamına +3 eklersin. Akını kazanırsan şehri almazsın: şehir sahipsiz kalır ve üzerindeki Taht ile Kale yıkılır.", trigger: "sira_bende_zar_oncesi",
    effect: [zar("kendi", 3), { t: "kazaninca_sehir_sahipsiz", yikilir: ["taht", "kale"] }], status: "bekliyor",
    note: "Sahipsiz şehir, Tapu ya da Napolyon ile yeniden alınabilir." },
  { id: "ekn-kor-eden-kum", name: "Kör Eden Kum Fırtınası", image: "/cards_art/16_09_kor_eden_kum_firtinasi.png", set: "Ek",
    text: "Zarlar atıldıktan hemen sonra oynanır. Savunanın zar toplamından 3 düşürürsün. Ancak rakip bu cezaya rağmen akını kazanırsa, 400 asker bankaya ödersin.", trigger: "akin_icinde", olay: "zar_sonrasi",
    effect: [{ t: "savunan_zar_kayip", miktar: 3 }, { t: "rakip_kazanirsa_banka", miktar: 400 }], status: "bekliyor" },
  { id: "ekn-enver-pasa", name: "Enver Paşa (Bir Şehrin Özgürlüğü)", image: "/cards_art/16_10_enver_pasa.png", set: "Ek",
    text: "Geçen tur fethedilmiş bir şehre akın yapıp kazanırsan, şehri sahibine geri verirsin. Karşılığında sahip sana şehir bedelinin yarısını (250 asker) öder.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat", hedef: "gecen_tur_fethedilen_sehir" }, { t: "kazaninca_sahibine_geri_ver" }, { t: "sahipten_asker_al", miktar: 250 }], status: "bekliyor",
    note: "Geçen tur fethedilen şehirlerin takibi gerekiyor. Sahip şehri geri alırsa şehir sahibinde kalır." },
];

// ---- Parti 11: tepki ve iptal kartları (20) ----
const CARDS_PART11: CardDef[] = [
  { id: "tepki-fitne-atesi", name: "Fitne Ateşi (Kardeş Kanı)", image: "/cards_art/11_01_fitne_atesi.png", set: "Ek",
    text: "Sana bir akın ilan edildiği an oynarsın. Akını başlatan oyuncu saldırmaktan vazgeçmek zorunda kalır. Bunun yerine, sen seçtiğin başka bir oyuncuya zorla saldırtırsın.", trigger: "rakip_hamlesi", olay: "akin_ilan",
    effect: [{ t: "akin_yonlendir", secim: "oyuncu_sec" }], status: "bekliyor" },
  { id: "tepki-seyit-onbasi", name: "Seyit Onbaşı'nın Mermisi", image: "/cards_art/11_03_seyit_onbasinin_mermisi.png", set: "Ek",
    text: "Masanın en zengin (ya da en çok şehri olan) oyuncusu sana akın yaptığında oynarsın. Zar atılmaz. Akın anında püskürtülür ve akını başlatan oyuncunun piyonu Cenk Meydanı'na fırlatılır.", trigger: "rakip_hamlesi", olay: "akin_ilan",
    effect: [{ t: "akin_iptal" }, { t: "piyon_cenk_meydani" }], status: "karar_gerekli",
    note: "Cenk Meydanı haritada yok; teyit bekliyor." },
  { id: "tepki-itbarak-istilasi", name: "İtbarak İstilası", image: "/cards_art/11_04_itbarak_istilasi_s.png", set: "Ek",
    text: "Bu kart çekildiği an masaya hemen oynanır. Herkes sahip olduğu her şehir için bankaya 50 asker öder. Ödeyemediği şehri sahipsiz bırakır.", trigger: "aninda",
    effect: [{ t: "her_sehir_banka", miktar: 50 }, { t: "odeyemeyen_sehri_birak" }], status: "bekliyor" },
  { id: "tepki-bayulgen-merhameti", name: "Bayülgen'in Merhameti", image: "/cards_art/11_05_bayulgenin_merhameti.png", set: "Ek",
    text: "Derebeyi olmak zorunda kaldığın karanlık anda oynayabilirsin. Hükümdara olan 1200 askerlik borcunun yarısını (600 asker) bankadan İlahi Yardım olarak alırsın.", trigger: "aninda",
    effect: [{ t: "borc_yari_banka", miktar: 600 }], status: "karar_gerekli",
    note: "Derebeyi sistemi eklenmedi; derebeyi gelene kadar uygulanmaz." },
  { id: "tepki-kizagan-hiddeti", name: "Kızağan'ın Hiddeti", image: "/cards_art/11_06_kizaganin_hiddeti.png", set: "Ek",
    text: "Birine akın yapmadan hemen önce oynarsın ve Ölümüne Savaş ilan edersin. Akını kazanırsan şehri almakla kalmaz, rakibin kasasından 200 asker ganimet alırsın. Akını kaybedersen normal ceza yerine 400 asker bankaya ödersin.", trigger: "sira_bende",
    effect: [{ t: "kazaninca_kasa_ganimet", miktar: 200 }, { t: "kaybedince_banka", miktar: 400 }], status: "bekliyor" },
  { id: "tepki-mergen-oku", name: "Mergen'in Oku", image: "/cards_art/11_07_mergenin_oku.png", set: "Ek",
    text: "Kendi turunda oynarsın. Haritadaki oyunculardan 1 kart seçersin ve elindeki kapalı kartlara bakarsın. Seçtiğin kart Red, X ya da Suikast gibi çok değerli bir kartsa, o oyuncu kartını kaybetmemek için sana 100 asker öder. Değilse kart çöpe gider.", trigger: "sira_bende",
    effect: [{ t: "rakip_kart_bak" }, { t: "degerli_kart_ise_ode", miktar: 100 }], status: "bekliyor" },
  { id: "tepki-arcura-kahkahasi", name: "Arçura'nın Kahkahası", image: "/cards_art/11_08_arcuranin_kahkahasi.png", set: "Ek",
    text: "Bir rakip senin şehrine akın ilan ettiğinde bu kartı açarsın. Arçura düşman ordusunun aklını karıştırır; akın sana değil, senin seçeceğin başka bir oyuncunun en yakın şehrine yönlenir.", trigger: "rakip_hamlesi", olay: "akin_ilan",
    effect: [{ t: "akin_yonlendir", secim: "en_yakin_sehir" }], status: "bekliyor" },
  { id: "tepki-abasi-surusu", name: "Abası Sürüsü (Yeraltı Şeytanları)", image: "/cards_art/11_09_abasi_surusu_s.png", set: "Ek",
    text: "Bu kart çekildiği an masaya oynanır. En zengin oyuncu 400 asker bankaya öder. Ödeyemezse en değerli şehrini kaybeder.", trigger: "aninda",
    effect: [{ t: "en_zengin_banka", miktar: 400 }, { t: "odeyemezse_sehir_kaybi" }], status: "bekliyor" },
  { id: "tepki-yel-ana-nefesi", name: "Yel Ana'nın Nefesi", image: "/cards_art/11_10_yel_ananin_nefesi.png", set: "Ek",
    text: "Zarı kaybedip rakibe akın cezası (200 asker) ödediğin an oynarsın. Fırtına kopar; rakibin piyonunu haritadan kaldırıp Cenk Meydanı'na fırlatırsın.", trigger: "rakip_hamlesi", olay: "akin_cezasi",
    effect: [{ t: "piyon_cenk_meydani" }], status: "karar_gerekli",
    note: "Cenk Meydanı haritada yok; teyit bekliyor." },
  { id: "kendi-suikast", name: "Suikast", image: "/cards_art/07_04_suikast.png", set: "Ek",
    text: "Masadaki bir oyuncuya suikast düzenlersin. O 3 zar atar, sen 1 zar atarsın. Onun 3 zarının toplamından fazla atarsan, askerlerinin yarısına el koyarsın.", trigger: "sira_bende",
    effect: [{ t: "suikast_zar", hedef_zar: 3, senin_zar: 1 }, { t: "asker_yarisi_el_koy" }], status: "bekliyor" },
  { id: "kendi-deprem", name: "Deprem", image: "/cards_art/07_05_deprem.png", set: "Ek",
    text: "Seçtiğin bir şehri yok edersin. Şehir sahipsiz olur, Taht ve Kale yıkılır ve oyun sonuna kadar satın alınamaz.", trigger: "sira_bende",
    effect: [{ t: "sehir_yok_et" }], status: "hazir" },
  { id: "kendi-pazarlik", name: "Pazarlık", image: "/cards_art/07_06_pazarlik.png", set: "Ek",
    text: "Gittiğin bir şehirde bu tur ödeyeceğin kirayı %50 daha az ödersin.", trigger: "sira_bende",
    effect: [{ t: "kira_yuzde_indirim", yuzde: 50 }], status: "hazir" },
  { id: "kendi-biat-et", name: "Biat Et", image: "/cards_art/07_07_biat_et.png", set: "Ek",
    text: "Rakiplerinden seçtiğin birinin 1 kartını çöpe atarsın. Kartlar kapalı seçilir.", trigger: "sira_bende",
    effect: [{ t: "rakip_kapali_kart_at", adet: 1 }], status: "bekliyor" },
  { id: "kendi-esitlik", name: "Eşitlik", image: "/cards_art/02_02_esitlik.png", set: "Ek",
    text: "Ne olursa olsun sana gelen ya da senin gittiğin oyuncu, eşit şekilde 2 zar atar.", trigger: "akin_icinde", olay: "zar_oncesi",
    effect: [{ t: "esit_zar", adet: 2 }], status: "bekliyor" },
  { id: "kendi-gokborunun-izi", name: "Gökbörü'nün İzi", image: "/cards_art/14_01_gokborunun_izi.png", set: "Ek",
    text: "Haritadaki herhangi iki oyuncunun (kendin dahil olabilirsin) piyonlarının yerini anında birbiriyle değiştirirsin. Bu değişim sonucunda ayakbastı (kira) ödenmez.", trigger: "sira_bende",
    effect: [{ t: "piyon_takas" }, { t: "kira_muafiyet" }], status: "bekliyor" },
  { id: "tepki-ganimet-paylasimi", name: "Ganimet Paylaşımı", image: "/cards_art/14_02_ganimet_paylasimi.png", set: "Ek",
    text: "Kendi turunda, kazandığın başarılı bir akının hemen ardından oynarsın. Şehrini ele geçirdiğin rakibinin elinden rastgele 1 kart çekip kendi eline alırsın.", trigger: "sira_bende",
    effect: [{ t: "rakipten_rastgele_kart_al", miktar: 1 }], status: "bekliyor" },
  { id: "kendi-bozkir-firtinasi", name: "Bozkırın Fırtınası", image: "/cards_art/14_03_bozkirin_firtinasi.png", set: "Ek",
    text: "İstediğin bir oyuncunun piyonunu alıp doğrudan Er Meydanı'na koyarsın. Oyuncu bu geçiş için Er Meydanı ödülünü (200 asker ve 1 kart) almaz.", trigger: "sira_bende",
    effect: [{ t: "piyon_er_meydani" }], status: "bekliyor" },
  { id: "kendi-toy-kurultay", name: "Toy / Kurultay Çağrısı", image: "/cards_art/14_04_toy_kurultay_cagrisi.png", set: "Ek",
    text: "Masadaki tüm oyuncular, o an en az askere sahip oyuncuya 150 asker vermek zorundadır. En az askeri olan kişi sensen, herkes sana verir.", trigger: "sira_bende",
    effect: [{ t: "en_az_askere_herkes_ode", miktar: 150 }], status: "bekliyor" },
  { id: "kendi-kan-kardesligi", name: "Kan Kardeşliği", image: "/cards_art/14_06_kan_kardesligi.png", set: "Ek",
    text: "Bir oyuncu seçersin. İkiniz de askerlerinizin tamamını ortak havuza koyarsınız, toplamı ikiye bölüp eşit olarak geri alırsınız. Bunu reddetmek isteyen taraf bankaya 400 asker öder.", trigger: "sira_bende",
    effect: [{ t: "ortak_havuz_bol" }, { t: "reddederse_banka", miktar: 400 }], status: "bekliyor" },
  { id: "tepki-ters-pusat", name: "Ters Pusat", image: "/cards_art/14_08_ters_pusat_s.png", set: "Ek",
    text: "Bir akın sırasında zarlar atılmadan hemen önce oynanır. Bu akında 'Yüksek atan kazanır' kuralı iptal olur; 'Düşük zar atan savaşı kazanır' kuralı devreye girer.", trigger: "akin_icinde", olay: "zar_oncesi",
    effect: [{ t: "zar_kurali_ters" }], status: "bekliyor" },
];

// ---- Parti 12: tepki ve iptal kartları devamı (20) ----
const CARDS_PART12: CardDef[] = [
  { id: "tepki-gok-tanri-lutfu", name: "Gök Tanrı'nın Lütfu (Kut)", image: "/cards_art/05_05_gok_tanrinin_lutfu_s.png", set: "Ek",
    text: "Bu kartı çeken kişi Kut (İlahi Liderlik) ile kutsanır. Masadaki diğer tüm oyuncular saygı göstergesi olarak bu oyuncuya kendi kasalarından 100'er asker vermek zorundadır.", trigger: "aninda",
    effect: [{ t: "kut_kutsama" }, { t: "herkesten_asker", miktar: 100 }], status: "bekliyor" },
  { id: "tepki-ganimet-avcisi", name: "Ganimet Avcısı", image: "/cards_art/05_01_ganimet_avcisi.png", set: "Ek",
    text: "Bir oyuncu başka bir oyuncunun şehrine düşüp yüklü kira ödeyeceği zaman bu kartı oynarsın. O oyuncunun ödediği kiranın yarısını sen alırsın; mülk sahibi diğer yarısını alır.", trigger: "rakip_hamlesi", olay: "kira_odenecek",
    effect: [{ t: "kira_bolunur", oran: 0.5 }], status: "bekliyor" },
  { id: "kendi-ulak", name: "Ulak", image: "/cards_art/05_03_ulak.png", set: "Ek",
    text: "İstediğin bir oyuncuyu zorla 2 tur Cenk Meydanı'na gönderirsin ya da kendi sahip olduğun en pahalı şehre gönderirsin.", trigger: "sira_bende",
    effect: [{ t: "oyuncu_gonder", sure_tur: 2 }], status: "karar_gerekli",
    note: "Cenk Meydanı haritada yok; teyit bekliyor." },
  { id: "kendi-yenicer-isyani", name: "Yeniçeri İsyanı", image: "/cards_art/05_04_yeniceri_isyani.png", set: "Ek",
    text: "Seçtiğin bir oyuncunun şehrinde isyan çıkar. Şehir sahipsiz kalır; Taht ve Kale yıkılır.", trigger: "sira_bende",
    effect: [{ t: "sehir_isyan_sahipsiz", yikilir: ["taht", "kale"] }], status: "hazir" },
  { id: "tepki-yasak-ferman", name: "Yasak Ferman", image: "/cards_art/14_10_yasak_ferman.png", set: "Ek",
    text: "Rakibinin oynadığı herhangi bir kartı, oynadığı anda iptal eder ve çöpe gönderirsin.", trigger: "rakip_hamlesi", olay: "kart_oynandi",
    effect: [{ t: "kart_iptal_aninda" }], status: "bekliyor" },
  { id: "tepki-ipek-yolu", name: "İpek Yolu", image: "/cards_art/05_02_ipek_yolu.png", set: "Ek",
    text: "Er Meydanı'ndan geçerken oynarsın. Bankadan normal 200 asker maaş almak yerine, o tur 350 asker alırsın.", trigger: "rakip_hamlesi", olay: "er_meydani_gecis",
    effect: [{ t: "maas_degistir", miktar: 350 }], status: "bekliyor" },
  { id: "kendi-kan-davasi", name: "Kan Davası", image: "/cards_art/05_06_kan_davasi.png", set: "Ek",
    text: "Kendin dışındaki iki oyuncuyu seçersin. İkisi anında Cenk Meydanı kurallarına göre zar savaşına girer. Kazanan, kaybedenin kasasından 200 asker alır.", trigger: "sira_bende",
    effect: [{ t: "iki_oyuncu_zar_savasi" }, { t: "kazanan_kasadan_al", miktar: 200 }], status: "karar_gerekli",
    note: "Cenk Meydanı haritada yok; teyit bekliyor." },
  { id: "kendi-olum-fermani", name: "Ölüm Fermanı", image: "/cards_art/05_07_olum_fermani.png", set: "Ek",
    text: "Seçtiğin bir oyuncunun üzerine Ferman pulu koyarsın. Bu andan itibaren o oyuncunun bir şehrine akın yapıp zarda kazanan ilk kişi, şehri almakla kalmaz, bankadan 300 asker ödül alır.", trigger: "sira_bende",
    effect: [{ t: "ferman_puli", hedef: "oyuncu_sec" }, { t: "ilk_kazanan_banka", miktar: 300 }], status: "bekliyor" },
  { id: "tepki-truva-ati", name: "Truva Atı", image: "/cards_art/05_08_truva_ati.png", set: "Ek",
    text: "İki oyuncu kendi aralarında zarla akın savaşı yaparken, zarlar tam atılmadan önce oynarsın. Savaşan taraflardan birinin zarına +2 eklersin ya da diğerinin zarından -2 düşürürsün.", trigger: "akin_icinde", olay: "zar_oncesi",
    effect: [{ t: "zar_tarafa_ekle", miktar: 2 }, { t: "zar_tarafa_dus", miktar: -2 }], status: "bekliyor" },
  { id: "kendi-bol-ve-yonet", name: "Böl ve Yönet", image: "/cards_art/05_09_bol_ve_yonet.png", set: "Ek",
    text: "Bu kart çekildiğinde bankadaki askerlerin yarısını sen alırsın. Diğer yarısını ise masada seçtiğin tek bir oyuncuya vermek zorundasın.", trigger: "aninda",
    effect: [{ t: "bankadan_yari_al" }, { t: "yari_oyuncuya_ver" }], status: "bekliyor" },
  { id: "kendi-saman-ongorusu", name: "Şamanın Öngörüsü", image: "/cards_art/06_01_samanin_ongorusu.png", set: "Ek",
    text: "Rakipten rastgele kapalı bir kart çekersin ve kendi eline alırsın.", trigger: "sira_bende",
    effect: [{ t: "rakipten_rastgele_kart_al", miktar: 1 }], status: "bekliyor" },
  { id: "kendi-kuyu-zehirlenmesi", name: "Kuyu Zehirlenmesi", image: "/cards_art/06_02_kuyu_zehirlenmesi.png", set: "Ek",
    text: "Bir şehrin 2 tur boyunca hiçbir kazanç kazanamamasını sağlarsın.", trigger: "sira_bende",
    effect: [{ t: "sehir_kazanc_kapat", sure_tur: 2 }], status: "karar_gerekli",
    note: "'Kazanç' kira ve ödül anlamında; teyit bekliyor." },
  { id: "tepki-fatihin-ruyasi", name: "Fatihin Rüyası", image: "/cards_art/06_03_fatihin_ruyasi.png", set: "Ek",
    text: "Bir akın sırasında saldıran ya da savunan taraf zarı attıktan sonra oynanır. Rakibin attığı zardan 2 düşer, senin zarına 2 puan eklenir.", trigger: "akin_icinde", olay: "zar_sonrasi",
    effect: [{ t: "rakip_zar_dus", miktar: 2 }, { t: "kendi_zar_ekle", miktar: 2 }], status: "bekliyor" },
  { id: "kendi-ahit", name: "Ahit", image: "/cards_art/06_04_ahit.png", set: "Ek",
    text: "Seçtiğin bir oyuncuyla 2 tur boyunca birbirinize akın yapmayacağınıza dair bir antlaşma imzalarsınız. Taraflardan biri bu kuralı bozarsa diğerine 300 asker borçlanır.", trigger: "sira_bende",
    effect: [{ t: "karsilikli_akin_yasak", sure_tur: 2 }, { t: "bozan_borc", miktar: 300 }], status: "karar_gerekli",
    note: "Borç takibi ve tur sayacı gerekiyor." },
  { id: "kendi-saray-darbesi", name: "Saray Darbesi (S)", image: "/cards_art/06_05_saray_darbesi_s.png", set: "Ek",
    text: "O an haritada en çok şehri olan oyuncu, en değerli şehrini sağındaki oyuncuya devretmek zorunda kalır.", trigger: "aninda",
    effect: [{ t: "en_cok_sehir_devret" }], status: "karar_gerekli",
    note: "'Sağındaki' oyuncunun sıra yönüne göre belirlenir; teyit bekliyor." },
  { id: "pasif-mimar-sinan", name: "Mimar Sinan", image: "/cards_art/06_06_mimar_sinan.png", set: "Ek",
    text: "Kule yapma maliyetleri kalıcı olarak 20 düşer.", trigger: "pasif",
    effect: [{ t: "kule_maliyet_dusur", miktar: 20 }], status: "karar_gerekli",
    note: "Oyunda kule yapısı yok; Kale ya da Sur karşılığı teyit bekliyor." },
  { id: "kendi-deli-dumrul", name: "Deli Dumrul", image: "/cards_art/06_07_deli_dumrul.png", set: "Ek",
    text: "Attığın zarın kuralını uymazsın; 2 kare ileri ya da geri gidebilirsin.", trigger: "sira_bende",
    effect: [{ t: "zar_kurali_yok" }, { t: "ilerle_veya_geri", kare: 2 }], status: "bekliyor" },
  { id: "kendi-erlik-han", name: "Erlik Han", image: "/cards_art/06_08_erlik_han.png", set: "Ek",
    text: "Erlik senden kurban bekliyor. 300 asker bankaya öder, sonraki 2 akınına +2 zar puanı ekleyebilirsin.", trigger: "sira_bende",
    effect: [{ t: "on_odeme", miktar: 300, hedef: "banka" }, { t: "sonraki_akina_zar", miktar: 2, adet: 2 }], status: "bekliyor" },
  { id: "tepki-salgin-2", name: "Salgın 2", image: "/cards_art/08_01_salgin_2.png", set: "Ek",
    text: "Vebanın yerini değiştir ya da iptal et.", trigger: "rakip_hamlesi", olay: "veba_olayi",
    effect: [{ t: "veba_tasi_veya_iptal" }], status: "bekliyor" },
  { id: "kendi-hibe", name: "Hibe", image: "/cards_art/08_03_hibe.png", set: "Ek",
    text: "Bankadan 300 asker kazanırsın.", trigger: "sira_bende",
    effect: [{ t: "bankadan_asker_al", miktar: 300 }], status: "hazir" },
];

// ---- Parti 13: kalan kartlar ----
const CARDS_PART13: CardDef[] = [
  { id: "yeni-sahi-topu", name: "Şahi Topu", image: "/cards_art/04_01_sahi_topu.png", set: "Yeni",
    text: "Bir oyuncunun şehrine akın yaparken, Kale'nin verdiği +3 savunma puanını yok sayarsın.", trigger: "sira_bende",
    effect: [{ t: "kale_bonusu_yok", miktar: 3 }], status: "bekliyor" },
  { id: "yeni-turan-taktigi", name: "Turan Taktiği", image: "/cards_art/04_02_turan_taktigi.png", set: "Yeni",
    text: "Bir oyuncu sana akın yaptığında iki zar atılır. Akını kaybedersen şehri verirsin; ama akını başlatan oyuncu bankaya 300 asker öder.", trigger: "rakip_hamlesi", olay: "akin_ilan",
    effect: [{ t: "iki_zar_savasi" }, { t: "kaybedince_banka", miktar: 300 }], status: "bekliyor" },
  { id: "yeni-kavim-gocu", name: "Kavim Göçü", image: "/cards_art/04_04_kavim_gocu.png", set: "Yeni",
    text: "Sıra sana geldiğinde zar atmak yerine bu kartı kullanırsın. Haritada sahipsiz bir şehre doğrudan uçar ve satın alma bedelini ödeyerek o şehri alırsın.", trigger: "sira_bende",
    effect: [{ t: "zar_yerine_kullan" }, { t: "sahipsiz_sehri_satin_al" }], status: "bekliyor" },
  { id: "yeni-gece-baskini", name: "Gece Baskını", image: "/cards_art/09_08_gece_baskini.png", set: "Yeni",
    text: "Kendi sıranda zar atmak yerine bu kartı oynarsın. Her oyuncu 1 zar atar; en az atan rakibin bir şehrini seçersin ve o şehrin kirasının yarısı kadar askeri rakipten alırsın.", trigger: "sira_bende",
    effect: [{ t: "zar_yerine_kullan" }, { t: "en_dusuk_zar_rakip_sehir_kira_yari" }], status: "bekliyor" },
  { id: "yeni-ragnar-lothbrok", name: "Ragnar Lothbrok (Kuzeyin Kralı)", image: "/cards_art/13_01_ragnar_lothbrok.png", set: "Yeni",
    text: "Bir Yağma karesine düştüğünde oynarsın. 100 asker bırakmak yerine bankadan 400 askeri anında kasana alırsın.", trigger: "sira_bende",
    effect: [{ t: "yagma_karesi_banka", miktar: 400 }], status: "bekliyor" },
  { id: "yeni-kemiksiz-ivar", name: "Kemiksiz Ivar (Zeka ve Sakatlık)", image: "/cards_art/13_02_kemiksiz_ivar.png", set: "Yeni",
    text: "Bir rakip sana akın yaptığında oynarsın. Zarlar atılmaz, saldırı otomatik olarak başarısız sayılır. Rakip piyonunu 3 kare geri çeker ve sana 150 asker tazminat öder.", trigger: "rakip_hamlesi", olay: "akin_ilan",
    effect: [{ t: "akin_otomatik_basarisiz" }, { t: "piyon_geri", kare: 3 }, { t: "tazminat_al", miktar: 150 }], status: "bekliyor" },
  { id: "yeni-bjorn-ironside", name: "Bjorn Ironside (Zırhlı ve Yenilmez)", image: "/cards_art/13_03_bjorn_ironside.png", set: "Yeni",
    text: "Bu kartı bir şehre bağlarsın. Şehir sendeyken herhangi bir sebeple (akın, suikast, kart etkisi) kaybedeceğin asker miktarının sadece yarısını ödersin.", trigger: "pasif",
    effect: [{ t: "kayip_yarisi", sehre_bagli: true }], status: "bekliyor" },
  { id: "yeni-normandiyali-rollo", name: "Normandiyalı Rollo (İhanet ve Yeni Toprak)", image: "/cards_art/13_04_normandiyali_rollo.png", set: "Yeni",
    text: "Başka bir oyuncunun sahip olduğu bir şehre ayak bastığında oynarsın. O oyuncuya şehrin satın alma bedeli kadar asker ödeyerek şehri zorla satın alırsın.", trigger: "rakip_hamlesi", olay: "rakip_sehrine_giris",
    effect: [{ t: "sehri_zorla_satin_al" }], status: "bekliyor" },
  { id: "yeni-floki", name: "Floki (Gemi Yapımcısı ve Kaos)", image: "/cards_art/13_05_floki.png", set: "Yeni",
    text: "Haritadaki herhangi bir oyuncunun piyonunu seçersin ve haritanın tam zıt tarafındaki herhangi bir kareye ışınlarsın.", trigger: "sira_bende",
    effect: [{ t: "piyon_isinla", hedef: "zit_kare" }], status: "bekliyor" },
  { id: "yeni-buyuk-iskender", name: "Büyük İskender (Dünyanın Hakimi)", image: "/cards_art/13_07_buyuk_iskender.png", set: "Yeni",
    text: "Bu kartı kullandığın tur boyunca her zarın ardından ilk alacağın boş şehri %50 indirimle alırsın.", trigger: "sira_bende",
    effect: [{ t: "tur_boyunca_indirim", yuzde: 50 }], status: "bekliyor",
    note: "Sadece kullanıldığı tur geçerlidir." },
  { id: "yeni-spartacus", name: "Spartacus (İsyanı)", image: "/cards_art/13_08_spartacus.png", set: "Yeni",
    text: "Herhangi bir oyuncu bir şehir almaya ya da akın etmeye çalıştığında bu kartı oynarsın. Savaşçılar isyan eder ve o şehri ele geçiremez.", trigger: "rakip_hamlesi", olay: "sehir_alma_veya_akin",
    effect: [{ t: "sehir_alma_engel" }], status: "bekliyor" },
  { id: "yeni-selahaddin-eyyubi", name: "Selahaddin Eyyubi (Kudüs Fatihi)", image: "/cards_art/13_09_selahaddin_eyyubi.png", set: "Yeni",
    text: "Bu kart çekildiğinde masadaki tüm oyuncular ellerindeki 1 kapalı kartı çöpe atmak zorundadır.", trigger: "aninda",
    effect: [{ t: "herkes_kapali_kart_at", adet: 1 }], status: "bekliyor" },
  { id: "yeni-elbis-han", name: "Elbis Han (Savaş Tanrısı)", image: "/cards_art/13_10_elbis_han_s.png", set: "Yeni",
    text: "Bir oyuncuya iki kez akın yaptıktan sonra oynanır. Bu oyuncuya yapılan sonraki akın başarısız olur.", trigger: "rakip_hamlesi", olay: "iki_akin_sonrasi",
    effect: [{ t: "sonraki_akin_basarisiz" }], status: "bekliyor" },
  { id: "yeni-savas-ganimet", name: "Savaş Ganimeti (Gazilik Akçesi)", image: "/cards_art/15_01_savas_ganimet.png", set: "Yeni",
    text: "Başarılı bir akın gerçekleştirdiğinde bu kartı oynarsın. Fethettiğin şehrin satın alma bedelinin yarısı kadar askeri bankadan ganimet olarak alırsın.", trigger: "sira_bende",
    effect: [{ t: "fetih_sonrasi_banka", oran: 0.5 }], status: "bekliyor" },
  { id: "yeni-yagma-ve-talan", name: "Yağma ve Talan", image: "/cards_art/15_02_yagma_ve_talan.png", set: "Yeni",
    text: "Bir akın kazandığında bu kartı oynarsın. Şehri ele geçirmek yerine rakibin kasasından doğrudan 300 asker çalıp kendi kasana eklersin.", trigger: "sira_bende",
    effect: [{ t: "kasadan_calma", miktar: 300 }], status: "bekliyor" },
  { id: "yeni-parali-askerler", name: "Paralı Askerler (Geri Ödemeli Akın)", image: "/cards_art/15_03_parali_askerler.png", set: "Yeni",
    text: "Bu tur yapacağın akında galip gelirsen 150 asker bonus kazanırsın.", trigger: "sira_bende",
    effect: [{ t: "kazaninca_bonus", miktar: 150 }], status: "bekliyor" },
  { id: "yeni-alparslan-pususu", name: "Sultan Alparslan'ın Pususu", image: "/cards_art/15_04_sultan_alparslanin_pususu.png", set: "Yeni",
    text: "Sana bir akın yapıldığında, zarlar atılmadan önce oynarsın. 3 zar atar ve yüksek olan 2'sini seçebilirsin. Akını kazanırsan rakip kaçamaz; ona bedava bir Karşı Akın başlatırsın.", trigger: "akin_icinde", olay: "zar_oncesi",
    effect: [{ t: "savunan_uc_zar_yuksek_iki" }, { t: "kazaninca_karsi_akin" }], status: "bekliyor" },
  { id: "yeni-bilge-kagan-ogudu", name: "Bilge Kağan'ın Öğüdü (Akıl Oyunları)", image: "/cards_art/15_07_bilge_kaganin_ogudu.png", set: "Yeni",
    text: "Rakibin sana karşı bir akın savaşını kazandığı anda oynarsın. Şehri kaybetmezsin; bunun yerine rakip senden 2 kart çeker.", trigger: "rakip_hamlesi", olay: "akin_kazanildi",
    effect: [{ t: "sehir_korunur" }, { t: "rakip_kart_cek", adet: 2 }], status: "bekliyor" },
  { id: "yeni-piri-reis", name: "Piri Reis'in Pusulası (Rüzgarı Arkana Al)", image: "/cards_art/15_08_piri_reisin_pusulasi.png", set: "Yeni",
    text: "Zar atmadan önce oynarsın. Attığın zarın tam tersini kullanma hakkı verir.", trigger: "sira_bende_zar_oncesi",
    effect: [{ t: "zar_ters_kullan" }], status: "bekliyor" },
  { id: "yeni-bamsi-beyrek", name: "Bamsı Beyrek'in Çifte Kılıcı (Riskli Akın)", image: "/cards_art/15_09_bamsi_beyrekin_cifte_kilici.png", set: "Yeni",
    text: "Akın yaparken kullanılır. 3 zar atarsın ve en düşük olanı çöpe atarsın. Ancak savaşı kaybedersen ödeyeceğin ceza 200 değil 400 asker olur.", trigger: "akin_icinde", olay: "zar_oncesi",
    effect: [{ t: "uc_zar_en_dusuk_at" }, { t: "kaybedince_banka", miktar: 400 }], status: "bekliyor" },
  { id: "yeni-oruc-reis", name: "Oruç Reis'in Kızıl Sakalı (Denizden Gelen Destek)", image: "/cards_art/15_10_oruc_reisin_kizil_sakali.png", set: "Yeni",
    text: "Kasandaki asker sayısı 200'ün altına düştüğü an oynanabilir. Deniz ganimeti olarak bankadan anında 250 asker alırsın.", trigger: "aninda",
    effect: [{ t: "kasa_200_alti_kosulu" }, { t: "bankadan_asker_al", miktar: 250 }], status: "bekliyor",
    note: "Koşul: kasa 200'ün altında olmalı." },
];

// ---- Parti 14: kalan kartlar ----
const CARDS_PART14: CardDef[] = [
  { id: "yeni-bukrek", name: "Bükrek (İyilik Ejderhası)", image: "/cards_art/17_03_bukrek.png", set: "Yeni",
    text: "Zarlar atıldıktan hemen sonra oynanır. Kendi attığın zara anında +2 puan eklersin.", trigger: "akin_icinde", olay: "zar_sonrasi",
    effect: [{ t: "zar_kendi", miktar: 2 }], status: "bekliyor" },
  { id: "yeni-ayihilar", name: "Ayıhılar (Işıltılı Kutsama)", image: "/cards_art/17_04_ayihilar.png", set: "Yeni",
    text: "Zar atılmadan oynanır. Zarına +1 eklersin. Bu akını kazanırsan bankadan anında 100 asker Kutsama Ödülü alırsın.", trigger: "sira_bende_zar_oncesi",
    effect: [{ t: "zar_kendi", miktar: 1 }, { t: "kazaninca_banka", miktar: 100 }], status: "bekliyor" },
  { id: "yeni-emegenler", name: "Emegenler (Yenilmez Dev Anaları)", image: "/cards_art/17_05_emegenler.png", set: "Yeni",
    text: "Taht kurduğun ya da +3 Kaleli şehirlerinden birine akın yapıldığında oynanır. Bu tur o şehre yapılan saldırı zarlar atılmadan otomatik iptal olur ve saldırganın kartları çöpe gider.", trigger: "rakip_hamlesi", olay: "akin_ilan",
    effect: [{ t: "akin_iptal_otomatik" }], status: "bekliyor" },
  { id: "yeni-demirkiynak", name: "Demirkıynak (Demir Pençeli Kabus)", image: "/cards_art/17_06_demirkiynak.png", set: "Yeni",
    text: "Sana bir akın yapıldığında zarlar atılmadan önce oynarsın. Rakibin zarından doğrudan 2 puan düşürürsün.", trigger: "akin_icinde", olay: "zar_oncesi",
    effect: [{ t: "zar_rakip", miktar: -2 }], status: "bekliyor" },
  { id: "yeni-yuvha", name: "Yuvha (Suyun Gazabı)", image: "/cards_art/17_07_yuvha.png", set: "Yeni",
    text: "Rakip sana saldırırken zar atılmadan önce bir destek kartı (Şahi Topu, Abra, Lağımcılar gibi) oynarsa, bu kart oynanır. O destek kartı iptal olur ve savaş saf zarlarla devam eder.", trigger: "rakip_hamlesi", olay: "zar_oncesi_destek",
    effect: [{ t: "destek_karti_iptal" }], status: "bekliyor" },
  { id: "yeni-gulyabani", name: "Gulyabani (Dehşetengiz Silüet)", image: "/cards_art/17_09_gulyabani.png", set: "Yeni",
    text: "Rakip zarları eline almadan önce, ordusunu cesaretlendirmek için bankaya 200 asker Korku Bedeli öder. Parası yoksa ya da ödemezse saldırı iptal olur.", trigger: "akin_icinde", olay: "zar_oncesi",
    effect: [{ t: "on_odeme", miktar: 200, hedef: "banka", yoksa: "akin_iptal" }], status: "bekliyor" },
  { id: "yeni-arakne", name: "Arakne (Ölümcül Ağ)", image: "/cards_art/18_02_arakne.png", set: "Yeni",
    text: "Kendi turunda oynarsın. Hedeflediğin bir oyuncunun rastgele 2 kartını seçer ve onları Ağa sararsın (masaya kapalı koyarsın). O oyuncu bir tam tur boyunca bu 2 kartı ne kullanabilir ne çöpe atıp yerine yenisini çekebilir.", trigger: "sira_bende",
    effect: [{ t: "rakipten_rastgele_2_kart_kilitle", sure_tur: 1 }], status: "bekliyor" },
  { id: "yeni-minotaur", name: "Minotaur (Labirentin Öfkesi)", image: "/cards_art/18_03_minotaur.png", set: "Yeni",
    text: "Sana bir akın yapıldığında zarlar atılmadan önce oynarsın. Rakibi Labirente hapsedersin; bu savaşta rakip hiçbir kartla kaçamaz veya iptal edemez. Şehrinde Kale yoksa bu savaşta +2 savunma bonusu kazanırsın.", trigger: "akin_icinde", olay: "zar_oncesi",
    effect: [{ t: "rakip_kart_yasak" }, { t: "kale_yoksa_savunma", miktar: 2 }], status: "bekliyor" },
  { id: "yeni-baba-yaga", name: "Baba Yaga (Gezen Kulübe)", image: "/cards_art/18_04_baba_yaga.png", set: "Yeni",
    text: "Kendi turunda oynarsın. İstediğin bir bölgeye hareket edersin; akın ya da düz hareket olarak.", trigger: "sira_bende",
    effect: [{ t: "istedigin_yere_hareket" }], status: "bekliyor" },
  { id: "yeni-cerberus", name: "Cerberus (Cehennemin Bekçisi)", image: "/cards_art/18_05_cerberus.png", set: "Yeni",
    text: "Sana yapılan bir akında oynanır. Cerberus'un üç başını temsil eden 3 zar atar, en yüksek 2'sini seçersin.", trigger: "rakip_hamlesi", olay: "akin_ilan",
    effect: [{ t: "uc_zar_en_yuksek_iki" }], status: "karar_gerekli",
    note: "Kartta tazminat ile ilgili cümle görselde kesik; metin teyit bekliyor." },
  { id: "yeni-kurt-adam", name: "Kurt Adam (Dolunay Laneti)", image: "/cards_art/18_06_kurt_adam.png", set: "Yeni",
    text: "Zarlar atıldıktan sonra, sadece senin attığın zarlar çift gelmişse (2-2, 3-3, 5-5 vb.) anında oynanabilir. Zarın kaç olursa olsun dönüşüm geçirir ve zar toplamın otomatik 12 kabul edilir.", trigger: "akin_icinde", olay: "zar_sonrasi",
    effect: [{ t: "cift_ise_zar_12" }], status: "bekliyor" },
  { id: "yeni-ocu", name: "Öcü (Karanlıktaki Dehşet)", image: "/cards_art/18_07_ocu.png", set: "Yeni",
    text: "Sen saldırırken, zarlar atılmadan önce oynanır. Savunmacı zarları eline almadan önce bir Korku Testi yapar: elindeki 5 limitli kartlardan birini seçip çöpe attırır. Atacak kartı yoksa ya da atmak istemezse zarına doğrudan -2 yer.", trigger: "akin_icinde", olay: "zar_oncesi",
    effect: [{ t: "korku_testi" }, { t: "kart_yoksa_zar_dus", miktar: -2 }], status: "bekliyor" },
  { id: "yeni-tata-duende", name: "Tata Duende (Ters Ayaklı Hırsız)", image: "/cards_art/18_08_tata_duende_ters_ayakli_hirsiz.png", set: "Yeni",
    text: "Zarlar atıldıktan hemen sonra oynanır. Rakibin attığı zardan 1 puan çalıp kendi zarına eklersin. Rakip -1 düşer, sen +1 alırsın.", trigger: "akin_icinde", olay: "zar_sonrasi",
    effect: [{ t: "rakip_zar_dus", miktar: -1 }, { t: "kendi_zar_ekle", miktar: 1 }], status: "bekliyor" },
  { id: "yeni-bigfoot", name: "Bigfoot (Ormanın Hayaleti)", image: "/cards_art/18_09_bigfoot.png", set: "Yeni",
    text: "Sana saldırdıklarında ve zarları kaybettiğinde (yenilgiyi kabul edip) oynarsın. Şehrini rakibe bırakırsın, ama piyonun hayalet gibi ortadan kaybolur. Haritada rastgele zarlarla başka bir yere ışınlanırsın ve savaş ya da geçiş cezası ödemezsin.", trigger: "rakip_hamlesi", olay: "akin_kaybi",
    effect: [{ t: "sehri_birak" }, { t: "piyon_rastgele_isinla" }], status: "bekliyor" },
  { id: "yeni-haltija", name: "Haltija (Kutsal Bekçi)", image: "/cards_art/18_10_haltija.png", set: "Yeni",
    text: "O şehre bir rakip ilk kez saldırdığında, akın ilan edildiği an otomatik açılır. O akın anında iptal olur, saldırganın attığı tüm kartlar boşa gider ve Haltija ormana geri döner (çöpe gider). Bu kart şehri bir kez mutlak korur.", trigger: "rakip_hamlesi", olay: "akin_ilan",
    effect: [{ t: "akin_iptal_ilk_saldiri" }], status: "bekliyor" },
  { id: "yeni-albis", name: "Albıs (Karabasanın Boğuşu)", image: "/cards_art/19_01_albis.png", set: "Yeni",
    text: "Sana bir akın yapıldığında, zarlar atılmadan hemen önce oynarsın. Rakibin göğsüne Albıs oturur. Saldırgan, zarlar atıldıktan sonra hiçbir Zar Sonrası kartı oynayamaz.", trigger: "akin_icinde", olay: "zar_oncesi",
    effect: [{ t: "rakip_zar_sonrasi_kart_yasak" }], status: "bekliyor" },
  { id: "yeni-asena", name: "Asena (Kutlu Kurtuluş)", image: "/cards_art/19_02_asena.png", set: "Yeni",
    text: "Kasandaki asker sayın 0'a düştüğünde, iflas edip birine vassal olmadan hemen saniyeler önce oynanır. Asena seni dağların ardına kaçırır. İflasın iptal olur, bankadan anında 300 asker alırsın ve piyonun Er Meydanı'na güvenle ışınlanır.", trigger: "rakip_hamlesi", olay: "iflas_ani",
    effect: [{ t: "iflas_iptal" }, { t: "banka_asker", miktar: 300 }, { t: "er_meydani_isinla" }], status: "bekliyor" },
  { id: "yeni-ayaz-ata", name: "Ayaz Ata (Buzul Nefesi)", image: "/cards_art/19_03_ayaz_ata.png", set: "Yeni",
    text: "Kendi turunda oynarsın ve bir rakibi hedeflersin. Rakibin piyonu buz tutar. O oyuncu kendi sırası geldiğinde zar atamaz. Buzu kırmak için bankaya 150 asker ödemek zorundadır; ödemezse veya ödemek istemezse turunu tamamen kaybeder.", trigger: "sira_bende",
    effect: [{ t: "piyon_buz_tut", hedef: "rakip" }, { t: "buz_kirma_bedeli", miktar: 150 }], status: "bekliyor" },
  { id: "yeni-bayanay", name: "Bayanay (Kusursuz Avcı)", image: "/cards_art/19_05_bayanay.png", set: "Yeni",
    text: "İstediğin bir oyuncuya akın başlatırsın. Bu savaşı kazanırsan rakibin şehrini almazsın; bunun yerine rakibin elindeki seçtiğin 2 karta bakarsın ve istediğin 1 tanesini seçip çöpe attırırsın.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat", hedef: "secilen_oyuncu" }, { t: "kazaninca_kart_at", secilen: 2 }], status: "bekliyor" },
  { id: "yeni-cike", name: "Çike (Yol Şaşırtan)", image: "/cards_art/19_06_cike.png", set: "Yeni",
    text: "Bir rakip doğal yollarla zar atıp Akın karesine tam bastığı an oynanır. Rakibin piyonu Akın karesini pas geçerek 2 kare ileriye kayar ve o akın hakkı tamamen iptal olur.", trigger: "rakip_hamlesi", olay: "akin_karesi_gelis",
    effect: [{ t: "akin_karesi_iptal" }, { t: "piyon_ileri", kare: 2 }], status: "bekliyor" },
];

// ---- Parti 15: kalan kartlar ----
const CARDS_PART15: CardDef[] = [
  { id: "yeni-lura", name: "Lura (Gölge İllüzyonu)", image: "/cards_art/19_10_lura.png", set: "Yeni",
    text: "Rakip sana bir kartla (Bozkır Ateşi, Kanuni'nin Tuğrası gibi) doğrudan akın başlattığında oynanır. Lura bir illüzyon yaratır: rakibin saldırısını senin o değerli şehrinden saptırır ve istediğin başka bir şehre yönlendirir.", trigger: "rakip_hamlesi", olay: "akin_ilan",
    effect: [{ t: "akin_yonlendir", secim: "sehir_sec" }], status: "bekliyor" },
  { id: "yeni-meckey", name: "Meçkey (Kan Emici Cadı)", image: "/cards_art/19_09_meckey.png", set: "Yeni",
    text: "Akın sırasında zarlar atıldıktan hemen sonra oynanır. Attığın zarla savaşı kazanırsan sadece şehri almakla kalmazsın; rakibin kasasından doğrudan 200 asker çalıp kendi kasana eklersin.", trigger: "akin_icinde", olay: "zar_sonrasi",
    effect: [{ t: "kazaninca_kasadan_calma", miktar: 200 }], status: "bekliyor" },
  { id: "yeni-neme", name: "Neme (Görünmez El)", image: "/cards_art/20_01_neme.png", set: "Yeni",
    text: "Bir akın ya da savunma savaşında olan oyunculara karşı, başka bir oyuncu tarafından kullanılır. Oynanan kartlar iptal olur. Rakipler bu tur hiçbir kartın özelliğini kullanamaz.", trigger: "rakip_hamlesi", olay: "akin_ilan",
    effect: [{ t: "tur_kart_yasak_rakipler" }, { t: "oynanan_kartlar_iptal" }], status: "bekliyor" },
  { id: "yeni-oksoko", name: "Öksökö (Çift Başlı Pençe)", image: "/cards_art/20_02_oksoko.png", set: "Yeni",
    text: "Bir şehre akın başlatırsın. Eğer savaşı kazanırsan, piyonunu hareket ettirmeden hemen yanındaki (komşu) şehre de bedava ve anında bir akın daha başlatırsın.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "kazaninca_komsu_sehir_akini" }], status: "bekliyor" },
  { id: "yeni-pitsen", name: "Pitsen (Huzursuz Misafir)", image: "/cards_art/20_03_pitsen.png", set: "Yeni",
    text: "Rakip senin bir şehrine (akın dışı, normal geçişle) bastığında oynanır. Pitsen rakibin ayağına dolanır. Rakip o kareden çıkamaz, bir sonraki tur zar atamaz ve olduğu yerde kalır.", trigger: "rakip_hamlesi", olay: "sehir_girisi",
    effect: [{ t: "rakip_bekle", sure_tur: 1 }], status: "bekliyor" },
  { id: "yeni-sazakan", name: "Sazakan (Bulut Ejderi)", image: "/cards_art/20_04_sazakan.png", set: "Yeni",
    text: "Savaş ilan edildiğinde oynanır. O karede dev bir fırtına kopar: savaşın olduğu şehirdeki tüm Kale ve Kule bonusları (+1, +2, +3) bu savaş için yok sayılır. Sadece saf zarlar konuşur.", trigger: "rakip_hamlesi", olay: "akin_ilan",
    effect: [{ t: "savunma_bonuslari_yok" }], status: "bekliyor" },
  { id: "yeni-sahmeran", name: "Şahmeran (Yılanların Şahı)", image: "/cards_art/20_05_sahmeran.png", set: "Yeni",
    text: "Zarlar atıldıktan sonra, eğer savaşı kaybettiysen oynanır. Şahmeran'ın bilgeliği savaşı durdurur ve savaş berabere ilan edilir. Ne sen şehri kaybedersin ne rakip asker kaybeder. Kartlar çöpe gider, herkes olduğu yerde kalır.", trigger: "akin_icinde", olay: "zar_sonrasi",
    effect: [{ t: "kaybedince_berabere" }], status: "bekliyor" },
  { id: "yeni-surele", name: "Şürele (Ölümcül Kahkaha)", image: "/cards_art/20_06_surele.png", set: "Yeni",
    text: "Sen saldırırken oynanır. Rakibin zarına doğrudan -2 ceza verir. Rakip gıdıklanmaktan (gülmekten) zarını düzgün atamaz.", trigger: "akin_icinde", olay: "zar_oncesi",
    effect: [{ t: "zar_rakip", miktar: -2 }], status: "bekliyor" },
  { id: "yeni-tugrul-bey", name: "Tuğrul Bey (Zümrüd-ü Anka'nın Pençesi)", image: "/cards_art/20_07_tugrul_bey.png", set: "Yeni",
    text: "Zarlar atıldıktan sonra sonucunu beğenmezsen oynarsın. Kendi attığın zarları tamamen yok sayıp en baştan tekrar atarsın.", trigger: "akin_icinde", olay: "zar_sonrasi",
    effect: [{ t: "zarlari_yeniden_at" }], status: "bekliyor" },
  { id: "yeni-uzuh", name: "Uzuh (Yol Kesen Dev)", image: "/cards_art/20_09_uzuh.png", set: "Yeni",
    text: "Bir akın başlatırsın. Uzuh o kadar büyüktür ki savunmacının X (İptal) ya da RED kartı atmasını engeller. Rakip bu saldırıyı reddedemez, sadece zarıyla karşı koyabilir.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "savunan_red_x_yasak" }], status: "bekliyor" },
  { id: "yeni-yelbegen", name: "Yelbegen (Yedi Başlı Felaket)", image: "/cards_art/20_10_yelbegen.png", set: "Yeni",
    text: "Bir akın başlatırsın. Savaşı kazanırsan o şehri devralmazsın; Yelbegen şehri yutar ve yeni bir hükümdarın orayı satın alıp şehrini tekrar kurmasını sağlar.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "kazaninca_sehir_yut" }], status: "karar_gerekli",
    note: "Yelbegen kızıl elma şehirlerine saldıramaz; kızıl elmanın haritadaki karşılığı teyit bekliyor." },
  { id: "yeni-islikli-ok", name: "Islıklı Ok (Mete Han)", image: "/cards_art/05_10_islikli_ok_mete_han.png", set: "Yeni",
    text: "Bu kartla akın başlattığında, savunan oyuncu elindeki hiçbir kapalı kartı (Red, X, Yenilmez vb.) kullanamaz. Şehrin kaderi tamamen saf zar atışına kalır. Zarı kaybedersen Mete Han'ın disiplini sayesinde 200 askerlik cezayı ödemezsin.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "savunan_kapali_kart_yasak" }, { t: "kaybedince_ceza_yok" }], status: "bekliyor" },
  { id: "yeni-ceren-taktigi", name: "Ceren Taktiği (Zafere Giden Yol)", image: "/cards_art/16_06_ceren_taktigi.png", set: "Yeni",
    text: "Zarları attıktan hemen sonra oynanır. Kendi attığın iki zardan birini tam ters yüzüne çevirme hakkı verir. Yani 1 attıysan 6'ya, 2 attıysan 5'e çevirirsin.", trigger: "akin_icinde", olay: "zar_sonrasi",
    effect: [{ t: "zar_ters_cevir" }], status: "bekliyor" },
  { id: "yeni-lagimcilar", name: "Lağımcılar (Tünel Patlaması)", image: "/cards_art/16_07_lagimcilar.png", set: "Yeni",
    text: "Tam zarlar atılmadan önce oynanır. Sadece kaleli şehirlere karşı kullanılır. Hedefin Kale savunma bonusu yok sayılır.", trigger: "akin_icinde", olay: "zar_oncesi",
    effect: [{ t: "kale_bonusu_yok" }], status: "bekliyor" },
  { id: "yeni-ergenekon", name: "Ergenekon", image: "/cards_art/24_06_ergenekon.png", set: "Yeni",
    text: "Sadece kasan 500 veya daha az askerken bu akını başlatabilirsin. Kazanırsan ele geçirdiğin şehre bankadan anında bedava bir Kale dikersin.", trigger: "sira_bende",
    effect: [{ t: "kasa_kosulu", esik: 500 }, { t: "akin_baslat" }, { t: "kazaninca_bedava_kale" }], status: "bekliyor" },
  { id: "yeni-saka-sistemi", name: "Saka Sistemi (Lojistik)", image: "/cards_art/24_03_saka_sistemi.png", set: "Yeni",
    text: "Bir akın başlatırsın. Zarlar berabere kalırsa savaş bitmez; iki taraf tekrar zar atar ve bu döngü taraflardan biri yenilene kadar sürer.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "esitlikte_tekrar" }], status: "bekliyor" },
  { id: "yeni-mehter-takimi", name: "Mehter Takımı", image: "/cards_art/24_01_mehter_takimi.png", set: "Yeni",
    text: "Bir akın başlatırsın. Zarları kaybedersen ordun marşlar eşliğinde düzenli geri çekildiği için 200 asker akın yenilgisi cezası bankaya ödenmez.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "kaybedince_ceza_yok", miktar: 200 }], status: "bekliyor" },
  { id: "yeni-tulumba", name: "Tulumba", image: "/cards_art/24_02_tulumba.png", set: "Yeni",
    text: "Bir akın başlatırsın. Rakip bu akına karşılık bir tuzak ya da yıkım kartı açarsa, bu kart o tuzağı anında iptal eder ve savaş kaldığı yerden devam eder.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "rakip_tuzagi_iptal" }], status: "bekliyor" },
  { id: "yeni-seb-hun", name: "Şeb Hun", image: "/cards_art/24_04_seb_hun.png", set: "Yeni",
    text: "Bir akın başlatırsın. Savunan taraf uykuda yakalandığı için iki kez zar atar ve bu zarlardan her zaman düşük olan sonucu kabul etmek zorundadır.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "savunan_iki_zar_dusuk" }], status: "bekliyor" },
  { id: "yeni-demir-kazik", name: "Demir Kazık Stratejisi", image: "/cards_art/24_05_demir_kazik_stratejisi.png", set: "Yeni",
    text: "Bir akın başlatırsın. Rakip bu akını durdurmak için Karşı Akın ya da Pusu gibi bir kontra-saldırı kartı açarsa, rakibin ordusu demir kazıklara çarpar ve o kart boşa gider.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "karsi_kart_bosa" }], status: "bekliyor" },
  { id: "yeni-kurt-basli-savascilar", name: "Kurt Başlı Savaşçılar", image: "/cards_art/24_07_kurt_basli_savascilar.png", set: "Yeni",
    text: "Bir akın başlatırsın. Savaş zarları atılmadan önce, rakibin o an elinde tuttuğu kartlardan rastgele birini çöpe atmasını sağlarsın.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "rakipten_rastgele_kart_at", adet: 1 }], status: "bekliyor" },
  { id: "yeni-bori-ritueli", name: "Börü Ritüeli", image: "/cards_art/24_08_boru_ritueli.png", set: "Yeni",
    text: "Bir akın başlatırsın. Savaştan önce 1 zar atarsın. Tek sayı (1, 3, 5) gelirse, rakibin Kalesini ya da Tahtını savaş başlamadan yıkar ve şehre öyle hücum edersin.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "tek_zar_kale_taht_yik" }], status: "bekliyor" },
  { id: "yeni-gok-gurultusu", name: "Gök Gürültüsü", image: "/cards_art/24_09_gok_gurultusu.png", set: "Yeni",
    text: "Bir akın başlatırsın. Tengri'nin emri olduğu için savunan oyuncu bu savaştan Ahit ya da Ricat gibi barışçıl diplomasi kartlarıyla kaçamaz; yüzleşmek zorundadır.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "barisci_kart_yasak" }], status: "bekliyor" },
  { id: "yeni-demir-dagin-eritilmesi", name: "Demir Dağ'ın Eritilmesi", image: "/cards_art/24_10_demir_dagin_eritilmesi.png", set: "Yeni",
    text: "Bir akın başlatırsın. Bu yürüyüş engellenemez; rakibin elindeki RED ve X gibi savaşı durduran ya da fermanı iptal eden kartlar bu akına karşı işlemez.", trigger: "sira_bende",
    effect: [{ t: "akin_baslat" }, { t: "red_x_yasak" }], status: "bekliyor" },
];

// ---- Parti 16: yeni görselli kartlar ----
const CARDS_PART16: CardDef[] = [
  { id: "yeni-celik-irade", name: "Çelik İrade", image: "/cards_art/01_01_celik_irade.png", set: "Yeni",
    text: "Zar farkı 2'den fazla olmadığı durumlarda şehrin koruyucusu olursun ve şehri kazanırsın.", trigger: "akin_icinde", olay: "zar_sonrasi",
    effect: [{ t: "fark_2_alti_savunan_kazanir" }], status: "hazir" },
  { id: "yeni-cengizhan", name: "Cengizhan", image: "/cards_art/01_03_cengizhan.png", set: "Yeni",
    text: "Kale savunmaları sana işlemez; bir akında zarına +3 ekleyerek ilerlersin.", trigger: "akin_icinde", olay: "zar_oncesi",
    effect: [{ t: "kale_bonusu_yok_saldiran" }, { t: "zar_kendi", miktar: 3 }], status: "hazir" },
  { id: "yeni-akin-kacis", name: "Akın (Kaçış Yolu)", image: "/cards_art/01_04_akin.png", set: "Yeni",
    text: "Şehre gelen ve akın yapan oyuncular sana doğru ilerleyemez; seçtiğin şehrini 2 tur fethedilemez yaparsın.", trigger: "sira_bende",
    effect: [{ t: "sehre_akin_yasak" }], status: "hazir" },
  { id: "yeni-kostebek", name: "Köstebek", image: "/cards_art/01_05_kostebek.png", set: "Yeni",
    text: "Diğer oyuncuların köstebeklerini yakaladın. Tüm oyunculardan 50'şer asker al.", trigger: "sira_bende",
    effect: [{ t: "asker", hedef: "tum_rakipler", miktar: 50 }], status: "hazir" },
  { id: "yeni-alamut", name: "Alamut", image: "/cards_art/01_06_alamut.png", set: "Yeni",
    text: "Seçtiğin bölgeyi oyunun sonuna kadar akın ve benzeri yollarla fethedilemez yap.", trigger: "sira_bende",
    effect: [{ t: "sehir_fethedilemez_kalici" }], status: "hazir" },
  { id: "yeni-rest", name: "Rest", image: "/cards_art/01_10_rest.png", set: "Yeni",
    text: "Oyundan 2 kişinin asker miktarlarını birbiriyle değiştir. Sen dahil değilsin.", trigger: "sira_bende",
    effect: [{ t: "asker_takas_iki_oyuncu" }], status: "hazir" },
];

// ---- Parti 17: kalan eksik kartlar ----
const CARDS_PART17: CardDef[] = [
  { id: "yeni-kizil-tug", name: "Kızıl Tuğ (Zincirleme Fetih)", image: "/cards_art/14_09_kizil_tug.png", set: "Yeni",
    text: "Sadece kendi turunda, bir akını başarıyla kazanıp şehri ele geçirdikten hemen sonra oynanır. Ele geçirdiğin şehirden haritadaki başka bir şehre anında bedava ve ikinci bir akın başlatırsın.", trigger: "sira_bende",
    effect: [{ t: "ikinci_akin_bedava" }], status: "hazir" },
  { id: "yeni-kan-parasi", name: "Kan Parası (S)", image: "/cards_art/08_04_kan_parasi_s.png", set: "Yeni",
    text: "Bankaya 200 asker öde.", trigger: "sira_bende",
    effect: [{ t: "on_odeme", miktar: 200, hedef: "banka" }], status: "hazir" },
  { id: "yeni-hedef-ok", name: "Hedef/Ok (S)", image: "/cards_art/08_02_hedef_ok_s.png", set: "Yeni",
    text: "Bir sonraki zarda gideceğin oyuncu, elindeki kapalı kart kadar sana ceza öder (kart başına 100 asker).", trigger: "sira_bende",
    effect: [{ t: "sonraki_zar_kapali_kart_ceza" }], status: "hazir" },
  { id: "yeni-pusu-desen", name: "Pusu / Desen", image: "/cards_art/08_06_pusu_desen.png", set: "Yeni",
    text: "Kervana saldırı düzenledin. Kervana ilk gelen oyuncudan 100 asker al.", trigger: "sira_bende",
    effect: [{ t: "ilk_gelen_oyuncudan_al", miktar: 100 }], status: "hazir" },
  { id: "yeni-ya-istiklal", name: "Ya İstiklal Ya Ölüm", image: "/cards_art/08_07_ya_istiklal_ya_olum.png", set: "Yeni",
    text: "Akın edilen bir oyuncu zarlarda yenilmiş olsa da halkıyla birlikte akına direnmeye devam eder; akın başarısız sayılır.", trigger: "rakip_hamlesi", olay: "akin_kaybi",
    effect: [{ t: "akin_basarisiz" }], status: "hazir" },
  { id: "yeni-kiralik-kiliclar", name: "Kiralık Kılıçlar", image: "/cards_art/08_08_kiralik_kiliclar.png", set: "Yeni",
    text: "Zar atılmadan hemen önce, dışarıdaki bir oyuncu taraflardan birine destek teklif edebilir. Diğer oyuncuya verdiği her 200 asker karşılığında zarı atana +1 puan eklenir.", trigger: "akin_icinde", olay: "zar_oncesi",
    effect: [{ t: "destek_200_basina_zar_bir", miktar: 200 }], status: "hazir" },
  { id: "yeni-kan-senetleri", name: "Kan Senetleri", image: "/cards_art/08_09_kan_senetleri.png", set: "Yeni",
    text: "Bir oyuncunun kirayı ya da sunak cezasını ödeyecek askeri kalmadıysa ve iflas etmek üzereyse, 500 asker borç verip 3 tur boyunca Er Meydanı maaşlarını alırsın.", trigger: "rakip_hamlesi", olay: "iflas_ani",
    effect: [{ t: "faizli_borc", sure_tur: 3 }], status: "hazir" },
  { id: "yeni-milis-kuvvetleri", name: "Milis Kuvvetleri", image: "/cards_art/08_10_milis_kuvvetleri.png", set: "Yeni",
    text: "Biri senin kaleli şehrine akın yaptığında oynarsın. Zarlar atılmadan önce, sunağa ödediğin her 100 asker için kendi zarına +1 eklersin (en fazla 3).", trigger: "rakip_hamlesi", olay: "akin_ilan",
    effect: [{ t: "sunak_basina_zar", birim: 100, max: 3 }], status: "hazir" },
  { id: "yeni-hinkir-munkur", name: "Hınkır Munkur (Boğucu Kontra)", image: "/cards_art/17_10_hinkir_munkur.png", set: "Yeni",
    text: "Sana yapılan bir akında zarlar atılmadan önce oynanır. Zarına +1 savunma bonusu verir. Rakip bu +1'e rağmen akını kaybederse bankaya 2 kat savaş cezası öder.", trigger: "akin_icinde", olay: "zar_oncesi",
    effect: [{ t: "zar_kendi", miktar: 1 }, { t: "kaybedince_ceza_2x" }], status: "hazir" },
  { id: "yeni-cor", name: "Çor (Görünmez İllet)", image: "/cards_art/19_07_cor.png", set: "Yeni",
    text: "Rakibin şehrine bir lanet başlatırsın. Rakip her tur başında o şehri ayakta tutmak için bankaya 100 asker Tedavi Masrafı öder.", trigger: "sira_bende",
    effect: [{ t: "sehir_lanet", miktar: 100, periyot: "tur_basi" }], status: "hazir" },
  { id: "yeni-goklerin-sadik-kanadi", name: "Göklerin Sadık Kanadı (Tulpar)", image: "/cards_art/20_08_tulpar.png", set: "Yeni",
    text: "Kendi turunda oynarsın. Piyonunu haritadaki herhangi bir Akın karesine anında uçurursun.", trigger: "sira_bende",
    effect: [{ t: "piyon_akin_karesine_ucur" }], status: "hazir" },
];

export const ALL_CARDS: CardDef[] = [
  ...CARDS_PART1,
  ...CARDS_PART2,
  ...CARDS_PART3,
  ...CARDS_PART4A,
  ...CARDS_PART4B,
  ...CARDS_PART5,
  ...CARDS_PART6,
  ...CARDS_PART7,
  ...CARDS_PART8,
  ...CARDS_PART9,
  ...CARDS_PART10,
  ...CARDS_PART11,
  ...CARDS_PART12,
  ...CARDS_PART13,
  ...CARDS_PART14,
  ...CARDS_PART15,
  ...CARDS_PART16,
  ...CARDS_PART17,
];

const CARD_MAP = new Map<string, CardDef>(ALL_CARDS.map((c) => [c.id, c]));

export const cardById = (id: string) => CARD_MAP.get(id);

export const hasEffect = (card: CardDef, type: string): boolean =>
  card.effect.some((e) => e.t === type);

export const getEffect = (card: CardDef, type: string): CardEffectEntry | undefined =>
  card.effect.find((e) => e.t === type);

/** Karttaki tüm kendi/rakip zar değiştiricilerini toplar (zar(), zar_kendi, zar_rakip, kendi_zar_ekle, rakip_zar_dus, savunan_zar_kayip). */
export function getZarDeltas(card: CardDef): { self: number; enemy: number } {
  let self = 0;
  let enemy = 0;
  for (const e of card.effect) {
    if (e.t === "zar") {
      if (e.hedef === "kendi") self += Number(e.miktar ?? 0);
      else if (e.hedef === "rakip") enemy += Number(e.miktar ?? 0);
    } else if (e.t === "zar_kendi" || e.t === "kendi_zar_ekle") {
      self += Number(e.miktar ?? 0);
    } else if (e.t === "zar_rakip" || e.t === "rakip_zar_dus") {
      const m = Number(e.miktar ?? 0);
      enemy += e.t === "rakip_zar_dus" && m > 0 ? -m : m;
    } else if (e.t === "savunan_zar_kayip") {
      enemy -= Math.abs(Number(e.miktar ?? 0));
    }
  }
  return { self, enemy };
}

export const isZarModCard = (card: CardDef): boolean =>
  card.set === "Zar A" ||
  card.id === "ekn-gok-tengri-kudreti" ||
  card.id === "yeni-ayihilar" ||
  card.id === "yeni-cengizhan" ||
  (card.trigger === "akin_icinde" &&
    card.set !== "Müdahale" &&
    card.id !== "tepki-ters-pusat" &&
    card.id !== "kendi-esitlik" &&
    card.id !== "etki-timur-fil" &&
    card.id !== "yeni-sahmeran" &&
    card.id !== "yeni-tugrul-bey" &&
    card.id !== "yeni-ceren-taktigi" &&
    card.id !== "yeni-kurt-adam" &&
    card.id !== "yeni-celik-irade" &&
    card.id !== "yeni-kiralik-kiliclar");

export const isMudahaleCard = (card: CardDef): boolean =>
  card.set === "Müdahale" || card.id === "tepki-truva-ati" || card.id === "yeni-kiralik-kiliclar";

export const isAkinCancelCard = (card: CardDef): boolean =>
  card.olay === "akin_ilan" &&
  (hasEffect(card, "akin_iptal") ||
    hasEffect(card, "akin_iptal_otomatik") ||
    hasEffect(card, "akin_iptal_ilk_saldiri") ||
    hasEffect(card, "akin_otomatik_basarisiz") ||
    hasEffect(card, "akin_yonlendir"));

export const isCardCancelCard = (card: CardDef): boolean =>
  hasEffect(card, "kart_iptal") || hasEffect(card, "kart_sil") || hasEffect(card, "kart_iptal_aninda");

export const isAkinStartCard = (card: CardDef): boolean =>
  (card.trigger !== "rakip_hamlesi" && hasEffect(card, "akin_baslat")) || card.id === "son-sahne";

export type CardRoleCategory = "akin" | "savunma" | "zar" | "mudahale" | "etki" | "ekonomi" | "ek";

export interface CardRoleMeta {
  category: CardRoleCategory;
  shortLabel: string;
  label: string;
  badgeClass: string;
  borderClass: string;
  stripClass: string;
}

const DEFENSE_EXTRA_IDS = new Set([
  "yeni-spartacus",
  "yeni-haltija",
  "yeni-emegenler",
  "yeni-elbis-han",
  "yeni-sazakan",
  "savunma-plevne-ruhu",
  "savunma-kurt-kapani",
  "yeni-turan-taktigi",
  "yeni-cerberus",
  "etki-umay-ana",
  "etki-ricat",
  "savunma-lagertha",
  "yeni-ya-istiklal",
  "savunma-yakip-yikma",
  "yeni-bilge-kagan-ogudu",
  "yeni-bigfoot",
  "savunma-orada-dur",
  "ekn-golge-oyunlari",
  "yikilan-kibir",
  "kutsal-ittifak",
]);

export function getCardRoleMeta(card: CardDef): CardRoleMeta {
  if (isAkinStartCard(card)) {
    return {
      category: "akin",
      shortLabel: "AKIN",
      label: "Akın Başlatır",
      badgeClass: "bg-red-950/90 text-red-200 border-red-400/60",
      borderClass: "border-red-500/75",
      stripClass: "from-red-900/75 to-red-950/90 text-red-100",
    };
  }
  if (isMudahaleCard(card) || card.id === "yeni-neme") {
    return {
      category: "mudahale",
      shortLabel: "3. ŞAHIS",
      label: "3. Şahıs Müdahale",
      badgeClass: "bg-purple-950/90 text-purple-200 border-purple-400/60",
      borderClass: "border-purple-500/75",
      stripClass: "from-purple-900/75 to-purple-950/90 text-purple-100",
    };
  }
  if (
    isAkinCancelCard(card) ||
    isCardCancelCard(card) ||
    DEFENSE_EXTRA_IDS.has(card.id) ||
    card.set === "Savunma" ||
    card.set === "İptal" ||
    card.trigger === "rakip_hamlesi"
  ) {
    return {
      category: "savunma",
      shortLabel: "SAVUNMA",
      label: "Savunma & İptal",
      badgeClass: "bg-sky-950/90 text-sky-200 border-sky-400/60",
      borderClass: "border-sky-500/75",
      stripClass: "from-sky-900/75 to-sky-950/90 text-sky-100",
    };
  }
  if (isZarModCard(card) || card.set === "Zar A") {
    return {
      category: "zar",
      shortLabel: "+ZAR",
      label: "Zar Güçlendirme",
      badgeClass: "bg-amber-950/90 text-amber-200 border-amber-400/65",
      borderClass: "border-amber-400/80",
      stripClass: "from-amber-800/75 to-amber-950/90 text-amber-100",
    };
  }
  if (card.set === "Ekonomi" || card.id.startsWith("eko-")) {
    return {
      category: "ekonomi",
      shortLabel: "EKONOMİ",
      label: "Ekonomi",
      badgeClass: "bg-emerald-950/90 text-emerald-200 border-emerald-400/60",
      borderClass: "border-emerald-500/75",
      stripClass: "from-emerald-900/75 to-emerald-950/90 text-emerald-100",
    };
  }
  if (card.set === "Etki" || card.set === "Olay" || card.set === "Taht" || card.id.startsWith("etki-")) {
    return {
      category: "etki",
      shortLabel: "ETKİ",
      label: "Etki & Olay",
      badgeClass: "bg-orange-950/90 text-orange-200 border-orange-400/60",
      borderClass: "border-orange-500/75",
      stripClass: "from-orange-900/75 to-orange-950/90 text-orange-100",
    };
  }
  return {
    category: "ek",
    shortLabel: "EK KART",
    label: "Ek & Özel",
    badgeClass: "bg-stone-800/90 text-stone-200 border-stone-400/50",
    borderClass: "border-stone-400/65",
    stripClass: "from-stone-800/80 to-stone-950/95 text-stone-200",
  };
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Tüm katalogdan karışık deste (kart id'leri). */
export function buildDeck(copies = 1): string[] {
  return shuffle(ALL_CARDS.flatMap((c) => Array.from({ length: copies }, () => c.id)));
}
