import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Compass, Sparkles, Swords, X } from "lucide-react";
import { cardById, type Trigger } from "../cardsData";
import { HOLY_WIN_GOAL, type Player } from "../boardData";
import { CardThumb } from "./CardVisual";

export interface TutorialCoachProps {
  step: number;
  onStepChange: (next: number) => void;
  onExitToMenu: () => void;
  onFinishContinue: () => void;
  player: Player;
  opponent: Player;
  myHolyCount: number;
  myNormalCount: number;
  oppHolyCount: number;
  phase: string;
  isMyTurn: boolean;
  onPreviewCard: (cardId: string) => void;
}

interface StepDef {
  title: string;
  badge: string;
  body: string;
  tips: string[];
  highlightCardId?: string;
  whenToPlay?: string;
}

const STEPS: StepDef[] = [
  {
    title: "Amaç: 4 Kutsal Şehri Fethet",
    badge: "Adım 1 / 8 · Zafer Kuralı",
    body: `Haritadaki altın yıldızlı Kutsal Şehirlerden ${HOLY_WIN_GOAL} tanesini ele geçiren Kağan oyunu kazanır! Normal şehirler güç ve gelir sağlar ama zaferi doğrudan Kutsal Şehirler getirir.`,
    tips: [
      "Asker sayısı hem hazinen hem de ordundur — sıfıra düşersen elenirsin.",
      "Elinde 3 Kutsal Şehir varsa sıradan şehirlerle oyalanma; doğrudan 4. Kutsal Şehre yüklenmek maçı bitirir.",
    ],
  },
  {
    title: "Sıra & Zar Öncesi Bonuslar",
    badge: "Adım 2 / 8 · Zar Stratejisi",
    body: "Sıra sendeyken merkezdeki ZAR AT butonuna basarsın. Ama zar atmadan ÖNCE elindeki +Zar kartlarını oynayarak zarına doğrudan bonus ekleyebilirsin!",
    tips: [
      "Örneğin zar sırasında 'Ak Ana' kartını oynarsan kendi zarına +2, rakibin zarına -1 etki verir.",
      "Her tur 25 sn süren vardır; düello veya karar ekranı açıldığında süre otomatik duraklar.",
    ],
    highlightCardId: "zar-ak-ana",
    whenToPlay: "Zar atmadan hemen önce veya düello zarında altın çerçeveliyken OYNA'ya bas.",
  },
  {
    title: "Tahta Karelerinin Efektleri",
    badge: "Adım 3 / 8 · Harita Rehberi",
    body: "Piyonun saat yönünde ilerler ve düştüğün her karenin stratejik bir rolü vardır:",
    tips: [
      "ŞEHİR: Sahipsizse asker ödeyip alırsın. Rakipteyse kira ödersin veya istersen Akın başlatırsın.",
      "KADER / KADER +2: Desteden ücretsiz 1 veya 2 kader kartı çektirir.",
      "AKIN & TAPU: Akın seçtiğin rakip şehre düello açar; Tapu ise sahipsiz şehir/takas fırsatı sunar.",
      "KITLIK / KURGAN / MANİPÜLATÖR: Hazine cezası, mezarlıktan kart çekme veya rakipleri birbirine kırdırma.",
    ],
  },
  {
    title: "Akın & Doğru Hedef Seçimi",
    badge: "Adım 4 / 8 · Hedef Önceliği",
    body: "Bir Akın kartı veya Akın karesiyle saldırırken hangi şehri seçtiğin maçın kaderini belirler:",
    tips: [
      "Rakibinin elindeki Kutsal Şehre saldırmak hem onun zaferini geciktirir hem seni 4 Kutsal hedefine yaklaştırır.",
      "Eğer 3 Kutsal Şehrin varsa normal şehir yerine rakibin 4. Kutsal'ına veya boş Kutsal'a odaklan!",
      "Yürüyen Kuşatma Kuleleri ile sıra sendeyken istediğin rakip şehre doğrudan saldırı başlatabilirsin.",
    ],
    highlightCardId: "akin-kusatma-kuleleri",
    whenToPlay: "Sıra sendeyken alttaki desteden seçip OYNA de, ardından hedef rakip şehri seç.",
  },
  {
    title: "Ekonomi & Kart Çekme",
    badge: "Adım 5 / 8 · Ordu Gücü",
    body: "Şehir satın almak, Kale/Taht kurmak ve desteden yeni kart çekmek (100 Asker) için güçlü bir hazine şarttır:",
    tips: [
      "Kahraman gibi Ekonomi kartları sıra sendeyken anında +200 Asker kazandırır.",
      "Elinde 5 karttan az varsa ve hamle payın kaldıysa 100 Asker ödeyip desteden yeni taktik kartı çekebilirsin.",
    ],
    highlightCardId: "eko-kahraman",
    whenToPlay: "Sıra sendeyken anında +200 Asker almak için kullan; bütçen daralmadan oyna.",
  },
  {
    title: "Tepki Penceresi: Red & Gök Demir",
    badge: "Adım 6 / 8 · Savunma Anı",
    body: "Kartları 2 farklı çerçeve renginden tanırsın: Altın parıltı kendi sıranı, Kırmızı parıltı ise rakip hamlesini bozma anını gösterir:",
    tips: [
      "RAKİP HAMLESİ: Rakibin sana Akın açtığında veya kritik kart attığında Tepki Penceresi açılır.",
      "Elindeki 'Red' veya 'Gök Demir' kırmızı parladığında TEPKİ VER butonuna basarak saldırıyı boşa çıkar!",
    ],
    highlightCardId: "iptal-gok-demir",
    whenToPlay: "Kendi sıranı beklemez; yalnızca rakip hamle yaptığında açılan Tepki Penceresinde yanar.",
  },
  {
    title: "Kale, Taht & Kutsal Takas",
    badge: "Adım 7 / 8 · Şehir Geliştirme",
    body: "Ele geçirdiğin şehirleri korumak ve zafere dönüştürmek için üst yapı mekaniklerini kullan:",
    tips: [
      "KALE: Özellikle Kutsal Şehirlerine Kale dikerek savunma zarına bonus ekleyip rakipleri püskürt.",
      "TAHT: Şehrindeki kira bedelini yükselterek rakibin hazinesini eritir.",
      "KUTSAL TAKAS: 3 normal şehrin olduğunda Takas seçeneğiyle 3 normal şehri feda edip sahipsiz 1 Kutsal Şehir alabilirsin!",
    ],
  },
  {
    title: "Hazırsın, Başbuğ!",
    badge: "Adım 8 / 8 · Sefere Çık",
    body: "Tahtada şu an 1 Kutsal + 2 Normal şehrin var; rakibinse 1 Kutsal + 1 Normal şehre sahip. Strateji rehberini kullanarak eğitim maçına devam edebilir veya Hızlı Maç'a geçebilirsin!",
    tips: [
      "Elindeki kartların üzerine dokunup tüm detaylarını istediğin an büyüterek inceleyebilirsin.",
      "Vakayiname sekmesinden rakiplerin attığı her kartı ve zar sonucunu canlı takip edebilirsin.",
    ],
  },
];

function triggerBadge(trigger: Trigger): { label: string; tone: string } {
  switch (trigger) {
    case "sira_bende_zar_oncesi":
      return {
        label: "Zar Öncesi",
        tone: "border-amber-400/50 bg-amber-950/75 text-amber-200",
      };
    case "sira_bende":
    case "sira_bende_zar_sonrasi":
      return {
        label: "Sıra Sende",
        tone: "border-emerald-400/50 bg-emerald-950/75 text-emerald-200",
      };
    case "rakip_hamlesi":
    case "akin_icinde":
      return {
        label: "Tepki",
        tone: "border-rose-400/50 bg-rose-950/75 text-rose-200",
      };
    default:
      return {
        label: "Anında / Pasif",
        tone: "border-sky-400/50 bg-sky-950/75 text-sky-200",
      };
  }
}

export function TutorialCoach({
  step,
  onStepChange,
  onExitToMenu,
  onFinishContinue,
  player,
  opponent,
  myHolyCount,
  myNormalCount,
  oppHolyCount,
  phase,
  isMyTurn,
  onPreviewCard,
}: TutorialCoachProps) {
  const safeIdx = Math.max(0, Math.min(STEPS.length - 1, step));
  const cur = STEPS[safeIdx];
  const sampleCard = cur.highlightCardId ? cardById(cur.highlightCardId) : undefined;
  const isLast = safeIdx === STEPS.length - 1;

  // Canlı stratejik tavsiye hesabı
  const handCards = player.hand
    .map((id) => cardById(id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  let cityStrategyNote: string;
  if (myHolyCount >= 3) {
    cityStrategyNote =
      "3 Kutsal Şehrin var! Normal şehirlerle vakit kaybetmek yerine doğrudan 4. Kutsal Şehri fethetmek (veya 3 normali takaslamak) oyunu hemen bitirir.";
  } else if (myNormalCount >= 3) {
    cityStrategyNote = `${myNormalCount} normal şehrin birikti — 3 normal şehri feda edip sahipsiz 1 Kutsal Şehir ile takaslayarak zafere 1 adım daha yaklaşabilirsin.`;
  } else {
    cityStrategyNote = `Şu an ${myHolyCount}/${HOLY_WIN_GOAL} Kutsal ve ${myNormalCount} Normal şehrin var. Normal şehirler kira ve 3'lü Takas içindir; asıl hedefin olan 4 Kutsal Şehir için Kutsal karelere öncelik ver.`;
  }

  let liveMoveAdvice: string;
  if (!isMyTurn) {
    liveMoveAdvice = `Şu an sıra ${opponent.name} oyuncusunda. Sana saldırırsa Tepki Penceresi açılır ve elindeki Red / Gök Demir ile bozabilirsin.`;
  } else if (phase === "roll") {
    if (player.hand.includes("zar-ak-ana")) {
      liveMoveAdvice =
        "Zar atma aşamasındasın: ZAR AT'a basmadan önce elindeki Ak Ana kartını oynarsan kendi zarına +2, rakibe -1 puan verir!";
    } else if (player.hand.includes("eko-kahraman")) {
      liveMoveAdvice =
        "Zar öncesi hazineni güçlendirmek için elindeki Kahraman kartını oynayıp anında +200 Asker alabilirsin.";
    } else {
      liveMoveAdvice =
        "Zar atma aşamasındasın: Merkezdeki ZAR AT butonuna basarak tahtada ilerle ve düştüğün karenin fırsatını değerlendir.";
    }
  } else if (player.hand.includes("akin-kusatma-kuleleri")) {
    liveMoveAdvice =
      "Hamle aşamasındasın: Elindeki Yürüyen Kuşatma Kuleleri kartını oynayıp rakibin şehrine doğrudan Akın düzenleyebilirsin.";
  } else {
    liveMoveAdvice =
      "Hamle aşamasındasın: Elindeki altın parıltılı kartları oynayabilir, bütçen uygunsa 100 Asker'e yeni kart çekebilir veya turu bitirebilirsin.";
  }

  return (
    <aside
      className="modal-slide pointer-events-auto fixed left-2 top-12 z-[46] max-h-[calc(100dvh-7.5rem)] w-[calc(100vw-1rem)] max-w-sm overflow-y-auto rounded-2xl border border-amber-400/75 bg-stone-950/95 p-3.5 text-stone-200 shadow-[0_14px_44px_rgba(0,0,0,0.96)] backdrop-blur-md sm:left-3 sm:top-3 sm:max-h-[calc(100dvh-2rem)]"
      role="region"
      aria-label="URUŞ İnteraktif Öğretici"
    >
      <div className="mb-2 flex items-start justify-between gap-2 border-b border-amber-500/30 pb-2">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-950/70 px-2 py-0.5 font-display text-[10px] font-bold tracking-wider text-amber-300 uppercase">
            <BookOpen className="h-3 w-3" /> {cur.badge}
          </div>
          <h3 className="mt-1 font-display text-sm font-bold tracking-wide text-amber-100">{cur.title}</h3>
        </div>
        <button
          type="button"
          onClick={onFinishContinue}
          className="press-feedback flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-stone-700 bg-stone-900 text-stone-300 hover:border-amber-400 hover:text-white"
          title="Öğreticiyi Kapat"
          aria-label="Öğreticiyi Kapat"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Canlı Stratejik Rehber */}
      <div className="mb-2.5 rounded-xl border border-emerald-500/35 bg-emerald-950/25 p-2.5">
        <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-emerald-300">
          <span className="inline-flex items-center gap-1 uppercase tracking-wider">
            <Compass className="h-3 w-3" /> Canlı Stratejik Rehber
          </span>
          <span className="rounded bg-stone-900/90 px-1.5 py-0.5 text-[9.5px] text-amber-200">
            Sen: {myHolyCount}/{HOLY_WIN_GOAL} Kutsal · Rakip: {oppHolyCount}/{HOLY_WIN_GOAL}
          </span>
        </div>
        <p className="mt-1.5 text-[10.5px] leading-snug text-emerald-100">{liveMoveAdvice}</p>
        <p className="mt-1 text-[10px] leading-snug text-stone-300">{cityStrategyNote}</p>
      </div>

      <p className="text-[11px] leading-relaxed text-stone-200">{cur.body}</p>

      <ul className="mt-2 space-y-1 text-[11px] leading-snug text-stone-300">
        {cur.tips.map((t, idx) => (
          <li key={idx} className="flex items-start gap-1.5">
            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
            <span>{t}</span>
          </li>
        ))}
      </ul>

      {sampleCard && (
        <button
          type="button"
          onClick={() => onPreviewCard(sampleCard.id)}
          className="mt-2.5 flex w-full items-center gap-2.5 rounded-xl border border-amber-500/40 bg-stone-900/90 p-2 text-left transition hover:border-amber-400/80"
        >
          <CardThumb card={sampleCard} size="md" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <span className="truncate font-display text-xs font-bold text-amber-200">{sampleCard.name}</span>
              <span className="shrink-0 text-[9px] text-amber-300/80">Büyüt</span>
            </div>
            <div className="line-clamp-2 text-[10px] text-stone-300">{sampleCard.text}</div>
            {cur.whenToPlay && (
              <div className="mt-0.5 text-[10px] font-semibold text-emerald-300">{cur.whenToPlay}</div>
            )}
          </div>
        </button>
      )}

      {/* Elindeki Kartların Hızlı Özeti */}
      {handCards.length > 0 && (
        <div className="mt-2.5 rounded-xl border border-stone-800 bg-stone-900/75 p-2">
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold tracking-wider text-amber-300 uppercase">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="h-3 w-3" /> Elindeki Kartlar ({handCards.length})
            </span>
            <span className="text-[9px] font-normal normal-case text-stone-400">Detay için dokun</span>
          </div>
          <div className="space-y-1">
            {handCards.map((c) => {
              const b = triggerBadge(c.trigger);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onPreviewCard(c.id)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg border border-stone-800/90 bg-stone-950/75 px-2 py-1 text-left transition hover:border-amber-500/60"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[10.5px] font-semibold text-amber-100">{c.name}</span>
                      <span className={`shrink-0 rounded border px-1 py-0.2 text-[8.5px] font-semibold ${b.tone}`}>
                        {b.label}
                      </span>
                    </div>
                    <div className="truncate text-[9.5px] text-stone-400">{c.text}</div>
                  </div>
                  <Swords className="h-3 w-3 shrink-0 text-stone-500" />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* İlerleme Çubuğu */}
      <div className="mt-2.5 flex items-center gap-1">
        {STEPS.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => onStepChange(i)}
            className={`h-1.5 flex-1 rounded-full transition ${
              i === safeIdx ? "bg-amber-400" : i < safeIdx ? "bg-amber-700" : "bg-stone-800"
            }`}
            aria-label={`Adım ${i + 1}`}
          />
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safeIdx === 0}
            onClick={() => onStepChange(safeIdx - 1)}
            className="press-feedback inline-flex items-center gap-1 rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1.5 text-[11px] font-semibold text-stone-300 hover:border-amber-400 disabled:opacity-40"
          >
            <ArrowLeft className="h-3 w-3" /> Geri
          </button>
          <button
            type="button"
            onClick={onExitToMenu}
            className="press-feedback rounded-lg border border-rose-500/45 bg-rose-950/60 px-2.5 py-1.5 text-[11px] font-semibold text-rose-200 hover:bg-rose-900/75"
          >
            Ana Menü
          </button>
        </div>

        {isLast ? (
          <button
            type="button"
            onClick={onFinishContinue}
            className="amber-gradient-btn press-feedback inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-display text-xs font-bold text-black shadow"
          >
            <CheckCircle2 className="h-3.5 w-3.5" /> Maça Devam Et
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onStepChange(safeIdx + 1)}
            className="amber-gradient-btn press-feedback inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-display text-xs font-bold text-black shadow"
          >
            Sonraki <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </aside>
  );
}
