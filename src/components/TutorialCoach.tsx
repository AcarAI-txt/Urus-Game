import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, X } from "lucide-react";
import { cardById } from "../cardsData";
import { CardThumb } from "./CardVisual";

export interface TutorialCoachProps {
  step: number;
  onStepChange: (next: number) => void;
  onExitToMenu: () => void;
  onFinishContinue: () => void;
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
    badge: "Adım 1 / 7 · Zafer Kuralı",
    body: "Haritadaki altın yıldızlı Kutsal Şehirlerden 4 tanesini ele geçiren Kağan oyunu kazanır! Sağ panelden (veya tahta üstündeki ★ Kutsal butonundan) kimin kaç kutsal şehre sahip olduğunu her an takip edebilirsin.",
    tips: [
      "Asker sayısı senin hem paran hem de ordundur — sıfıra düşersen elenirsin.",
      "Elindeki 3 normal şehri feda edip sahipsiz 1 Kutsal Şehir ile takas edebilirsin.",
    ],
  },
  {
    title: "Sıra & Zar Atma",
    badge: "Adım 2 / 7 · Hamle Başlangıcı",
    body: "Sıra sendeyken merkezdeki ZAR AT butonuna bas (şimdi tahtada gerçek ZAR AT butonuna basıp deneyebilirsin!). Piyonun saat yönünde ilerler ve düştüğün karenin etkisi uygulanır.",
    tips: [
      "Her turda 25 saniye süren vardır; savaş/modal açıldığında süre otomatik duraklar.",
      "Zar attıktan sonra elinde yer varsa 100 Asker ödeyip desteden 1 yeni kart çekebilirsin.",
    ],
  },
  {
    title: "Tahta Karelerinin Efektleri",
    badge: "Adım 3 / 7 · Harita Rehberi",
    body: "Haritada bastığın her karenin farklı bir rolü vardır. Önemli kareler:",
    tips: [
      "ŞEHİR: Sahipsizse asker ödeyip alırsın. Rakipteyse kira ödersin veya Akın açabilirsin.",
      "KADER / KADER +2: Desteden ücretsiz 1 veya 2 kader kartı çektirir.",
      "AKIN: Hedef seçip doğrudan düello başlatır. • TAPU: Sahipsiz şehir kazandırır veya değiştirir.",
      "KITLIK / KURGAN / MANİPÜLATÖR: Hazine cezası, mezarlık veya iki rakibi birbirine saldırtma.",
    ],
  },
  {
    title: "Elindeki Kartlar & Özellikleri",
    badge: "Adım 4 / 7 · Kart Türleri",
    body: "Alttaki destende en fazla 5 kart taşırsın. Öğretici için eline örnek kartlar verildi — aşağıdaki desteden kartların üstüne gelip/dokunup okuyabilirsin:",
    tips: [
      "🔴 Akın Kartı (Yürüyen Kuşatma Kuleleri): Rakibin bir şehrine saldırmanı sağlar.",
      "🟡 +Zar Kartı (Ak Ana): Akın veya savunma zarında senin zarına +2, rakibe -1 verir.",
      "🔵 Ekonomi (Kahraman): Sıran geldiğinde anında +200 Asker ekler.",
      "🛡️ İptal / Savunma (Red, Gök Demir): Rakip kart veya akın yaptığında iptal eder.",
    ],
    highlightCardId: "akin-kusatma-kuleleri",
    whenToPlay: "Elindeki altın parlayan kartları sıra sendeyken seçip OYNA diyerek kullanırsın.",
  },
  {
    title: "Ne Zaman Hangi Kart Oynanır?",
    badge: "Adım 5 / 7 · Zamanlama",
    body: "Kartları 2 farklı zamanda oynarsın — kartın çerçeve rengi sana yol gösterir:",
    tips: [
      "ALTIN PARILTI (Sıra Sende): Kahraman, Akın ve +Zar kartlarını sıran içindeyken seçip OYNA butonuna bas. (Şimdi elindeki Kahraman veya Kuşatma Kuleleri kartını oynayabilirsin!)",
      "KIRMIZI PARILTI (Tepki Penceresi): Rakip sana Akın başlattığında veya güçlü bir kart attığında Tepki Penceresi açılır; elindeki Red veya Gök Demir kartın yanar ve TEPKİ VER ile anında bozarsın!",
    ],
    highlightCardId: "iptal-gok-demir",
    whenToPlay: "Rakip sana saldırdığı anda Tepki Penceresi açıldığında TEPKİ VER butonuna bas.",
  },
  {
    title: "Kale, Taht & Kutsal Takas",
    badge: "Adım 6 / 7 · Şehir Geliştirme",
    body: "Fethettiğin şehirleri sadece elde tutmakla kalma; savunma ve kira gücü ekle:",
    tips: [
      "KALE: Şehrine +Zar savunma bonusu kazandırır; rakipler kolayca alamaz.",
      "TAHT: Şehrindeki kira bedelini yükseltir ve gelir akışını büyütür.",
      "KUTSAL TAKAS: 3 normal şehrin olduğunda Takas butonuna basarak 3 normal şehri verip sahipsiz 1 Kutsal Şehir alabilirsin!",
    ],
  },
  {
    title: "Hazırsın, Başbuğ!",
    badge: "Adım 7 / 7 · Sefere Çık",
    body: "Artık zar atmayı, kare efektlerini, Akın düellolarını ve tepki kartlarını biliyorsun. İstersen bu eğitim maçında Börü Han'a karşı oynamaya devam et, istersen Ana Menüye dönüp gerçek lobilerde yerini al!",
    tips: [
      "İpucu: Sağ/üst paneldeki Vakayiname sekmesinden kimin hangi kartı attığını her zaman görebilirsin.",
    ],
  },
];

export function TutorialCoach({
  step,
  onStepChange,
  onExitToMenu,
  onFinishContinue,
}: TutorialCoachProps) {
  const safeIdx = Math.max(0, Math.min(STEPS.length - 1, step));
  const cur = STEPS[safeIdx];
  const sampleCard = cur.highlightCardId ? cardById(cur.highlightCardId) : undefined;
  const isLast = safeIdx === STEPS.length - 1;

  return (
    <aside
      className="modal-slide pointer-events-auto fixed left-2 top-12 z-[46] w-[calc(100vw-1rem)] max-w-sm rounded-2xl border border-amber-400/75 bg-stone-950/95 p-3.5 text-stone-200 shadow-[0_14px_44px_rgba(0,0,0,0.96)] backdrop-blur-md sm:left-3 sm:top-3"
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
        <div className="mt-2.5 flex items-center gap-2.5 rounded-xl border border-amber-500/40 bg-stone-900/90 p-2">
          <CardThumb card={sampleCard} size="md" />
          <div className="min-w-0 flex-1">
            <div className="truncate font-display text-xs font-bold text-amber-200">{sampleCard.name}</div>
            <div className="line-clamp-2 text-[10px] text-stone-300">{sampleCard.text}</div>
            {cur.whenToPlay && (
              <div className="mt-0.5 text-[10px] font-semibold text-emerald-300">{cur.whenToPlay}</div>
            )}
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
