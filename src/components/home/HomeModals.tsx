import { useState, type ReactNode } from "react";
import { Award, CheckCircle2, Dices, Flame, Globe, Mail, RefreshCw, Send, ShieldAlert, Sparkles, Star, Trophy, Volume2, VolumeX, X } from "lucide-react";
import { getAvatarById } from "../../avatarsData";
import { cardById } from "../../cardsData";
import { pickRandomKhanName, validatePlayerName } from "../../nameFilter";
import { getTopCardStyle, getTopFavoriteCard, type LocalPlayerStats } from "../../playerStats";
import { setAudioMuted, setMusicVolume, setSfxVolume, type AudioPrefs } from "../../sound";

/** Mobilde alttan açılan (bottom sheet), geniş ekranda ortalanan, sticky kapatma butonlu ortak modal iskeleti. */
export function ModalShell({
  title,
  onClose,
  children,
  zClass = "z-[60]",
  maxWidth = "max-w-md",
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  zClass?: string;
  maxWidth?: string;
}) {
  return (
    <div
      className={`fixed inset-0 ${zClass} flex items-end justify-center overflow-hidden bg-black/80 backdrop-blur-sm sm:items-center sm:p-4`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`modal-slide flex max-h-[100dvh] w-full ${maxWidth} flex-col overflow-hidden rounded-t-2xl border border-amber-500/40 bg-stone-950 shadow-[0_0_50px_rgba(0,0,0,0.95)] sm:max-h-[90dvh] sm:rounded-2xl`}
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="sticky top-0 z-10 flex shrink-0 items-center justify-between gap-2 border-b border-amber-900/40 bg-stone-950 px-4 py-3"
          style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}
        >
          <h3 className="min-w-0 truncate font-cinzel text-sm font-bold tracking-wider text-amber-200 uppercase">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="press-feedback flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stone-700 bg-stone-900 text-stone-200 hover:border-amber-500/60 hover:text-white"
            aria-label="Kapat"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-3">{children}</div>
      </div>
    </div>
  );
}

export function ProfileModal({
  name,
  onNameChange,
  avatarId,
  onPickAvatar,
  stats,
  onClose,
}: {
  name: string;
  onNameChange: (v: string) => void;
  avatarId: string;
  onPickAvatar: () => void;
  stats: LocalPlayerStats;
  onClose: () => void;
}) {
  const nameCheck = validatePlayerName(name);
  const avatar = getAvatarById(avatarId);
  const winRate = stats.games > 0 ? Math.round((stats.wins / stats.games) * 100) : 0;
  const favEntry = getTopFavoriteCard(stats);
  const favCard = favEntry ? cardById(favEntry.cardId) : undefined;
  const topStyle = getTopCardStyle(stats);
  return (
    <ModalShell title="Kağan Profili & İstatistikler" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <button
          type="button"
          onClick={onPickAvatar}
          className="press-feedback group flex items-center gap-3 rounded-xl border border-amber-500/40 bg-stone-900/80 p-3 text-left hover:border-amber-300"
        >
          <img
            src={avatar.img}
            alt={avatar.name}
            className="h-16 w-16 shrink-0 rounded-lg border-2 border-amber-400/70 object-cover object-top"
          />
          <div className="min-w-0">
            <div className="truncate font-cinzel text-sm font-bold text-amber-100">{avatar.name}</div>
            <div className="truncate text-[11px] text-amber-300/80">{avatar.title}</div>
            <div className="mt-1 text-[11px] font-semibold text-stone-400 group-hover:text-amber-200">Avatarı değiştir →</div>
          </div>
        </button>

        <div>
          <label htmlFor="profile-name-input" className="mb-1.5 block font-cinzel text-[11px] font-bold tracking-wider text-amber-300 uppercase">
            Takma Adını Ayarla / Değiştir
          </label>
          <div className="flex gap-2">
            <input
              id="profile-name-input"
              type="text"
              maxLength={18}
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder="Örn: Bilge Kağan"
              style={{ backgroundColor: "#0c0a09", color: "#ffffff" }}
              className="min-w-0 flex-1 rounded-lg border border-amber-600/60 bg-stone-950 px-3 py-2.5 font-cinzel text-sm tracking-wide text-white placeholder-stone-500 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
            />
            <button
              type="button"
              onClick={() => onNameChange(pickRandomKhanName([name]))}
              className="press-feedback flex shrink-0 items-center gap-1.5 rounded-lg border border-amber-600/40 bg-stone-900 px-3 font-cinzel text-xs font-semibold text-amber-300 hover:bg-amber-950/60"
              aria-label="Rastgele isim"
            >
              <Dices className="h-4 w-4" />
              <span className="hidden sm:inline">Rastgele</span>
            </button>
          </div>
          {nameCheck.ok ? (
            <p className="mt-2 flex items-center gap-1.5 text-[11px] text-emerald-300">
              <Sparkles className="h-3.5 w-3.5 shrink-0" /> Sefere hazır: <strong className="text-white">{nameCheck.name}</strong>
            </p>
          ) : (
            <p className="mt-2 flex items-center gap-1.5 text-[11px] text-rose-300">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" /> {nameCheck.error}
            </p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          {[
            { label: "Galibiyet Oranı", value: `%${winRate}`, Icon: Trophy },
            { label: "Kutsal Fetih", value: String(stats.holyCaptures), Icon: Star },
            { label: "Oynanan Maç", value: String(stats.games), Icon: Award },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border border-amber-900/45 bg-stone-900/65 px-2 py-2.5">
              <s.Icon className="mx-auto mb-1 h-3.5 w-3.5 text-amber-400" />
              <div className="font-cinzel text-lg font-bold text-amber-200">{s.value}</div>
              <div className="text-[10px] tracking-wider text-stone-400 uppercase">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="rounded-xl border border-amber-500/30 bg-stone-900/65 p-3">
            <div className="flex items-center gap-1.5 font-cinzel text-[10px] font-bold tracking-wider text-amber-300 uppercase">
              <Sparkles className="h-3.5 w-3.5" /> Favori Kartın
            </div>
            <div className="mt-1 truncate font-cinzel text-xs font-bold text-amber-100">
              {favCard ? favCard.name : "Henüz Veri Yok"}
            </div>
            <div className="text-[11px] text-stone-400">
              {favCard && favEntry ? `${favEntry.count} kez oynandı` : "Maçlarda kart oynadıkça dolar"}
            </div>
          </div>

          <div className="rounded-xl border border-amber-500/30 bg-stone-900/65 p-3">
            <div className="flex items-center gap-1.5 font-cinzel text-[10px] font-bold tracking-wider text-amber-300 uppercase">
              <Flame className="h-3.5 w-3.5" /> En Çok Oynadığın Tarz
            </div>
            <div className="mt-1 truncate font-cinzel text-xs font-bold text-amber-100">
              {topStyle ? topStyle.set : "Henüz Veri Yok"}
            </div>
            <div className="text-[11px] text-stone-400">
              {topStyle ? `${topStyle.count} hamlede tercih edildi` : "Oyun tarzın burada oluşur"}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={!nameCheck.ok}
          className="amber-gradient-btn press-feedback rounded-lg py-2.5 font-cinzel text-sm font-bold tracking-wider text-black shadow-lg disabled:cursor-not-allowed disabled:opacity-45"
        >
          KAYDET &amp; KAPAT
        </button>
      </div>
    </ModalShell>
  );
}

export function SettingsModal({
  audioPrefs,
  onAudioPrefs,
  wsUrl,
  onChangeWsUrl,
  onReconnect,
  onClose,
}: {
  audioPrefs: AudioPrefs;
  onAudioPrefs: (p: AudioPrefs) => void;
  wsUrl: string;
  onChangeWsUrl: (url: string) => void;
  onReconnect: () => void;
  onClose: () => void;
}) {
  return (
    <ModalShell title="Ayarlar" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-cinzel text-xs font-bold tracking-wider text-amber-300 uppercase">
              {audioPrefs.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />} Ses
            </span>
            <button
              type="button"
              onClick={() => onAudioPrefs(setAudioMuted(!audioPrefs.muted))}
              className={`press-feedback rounded-lg border px-3 py-1.5 font-cinzel text-[11px] font-bold ${
                audioPrefs.muted
                  ? "border-emerald-500/50 bg-emerald-950/60 text-emerald-200"
                  : "border-red-600/50 bg-red-950/50 text-red-200"
              }`}
            >
              {audioPrefs.muted ? "SESİ AÇ" : "SESSİZE AL"}
            </button>
          </div>
          <label className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between font-cinzel text-[11px] text-amber-200">
              <span>🥁 Savaş Müziği</span>
              <span className="font-bold text-amber-300">%{Math.round(audioPrefs.musicVolume * 100)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(audioPrefs.musicVolume * 100)}
              onChange={(e) => onAudioPrefs(setMusicVolume(Number(e.target.value) / 100))}
              className="h-2 w-full cursor-pointer accent-amber-400"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between font-cinzel text-[11px] text-amber-200">
              <span>🎲 Zar &amp; Hamle Efektleri</span>
              <span className="font-bold text-amber-300">%{Math.round(audioPrefs.sfxVolume * 100)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(audioPrefs.sfxVolume * 100)}
              onChange={(e) => onAudioPrefs(setSfxVolume(Number(e.target.value) / 100))}
              className="h-2 w-full cursor-pointer accent-amber-400"
            />
          </label>
        </section>

        <section className="flex flex-col gap-2 border-t border-amber-900/40 pt-3">
          <span className="flex items-center gap-1.5 font-cinzel text-xs font-bold tracking-wider text-amber-300 uppercase">
            <Globe className="h-4 w-4" /> Sunucu Adresi
          </span>
          <p className="text-[11px] leading-relaxed text-stone-400">
            Android veya uzak bağlantı için <code className="text-amber-200">wss://.../ws</code> adresini kaydedebilirsin.
          </p>
          <input
            type="text"
            value={wsUrl}
            onChange={(e) => onChangeWsUrl(e.target.value)}
            placeholder="wss://sunucu-adresin/ws"
            className="w-full rounded-lg border border-amber-600/45 bg-stone-900 px-3 py-2.5 text-xs text-amber-100 focus:border-amber-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onReconnect}
            className="press-feedback flex items-center justify-center gap-1.5 rounded-lg border border-amber-500/50 bg-amber-950/60 px-3 py-2 font-cinzel text-xs font-semibold text-amber-200 hover:bg-amber-900/60"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Bağlan &amp; Yenile
          </button>
        </section>
      </div>
    </ModalShell>
  );
}

function resolveFeedbackEndpoint(wsUrl: string): string {
  if (typeof window !== "undefined" && window.location.protocol.startsWith("http") && !window.location.hostname.includes("localhost")) {
    return "/api/feedback";
  }
  try {
    const u = new URL(wsUrl);
    const proto = u.protocol === "wss:" ? "https:" : "http:";
    return `${proto}//${u.host}/api/feedback`;
  } catch {
    return "/api/feedback";
  }
}

export function FeedbackModal({
  defaultName,
  wsUrl,
  onClose,
}: {
  defaultName: string;
  wsUrl: string;
  onClose: () => void;
}) {
  const [category, setCategory] = useState<"Hata" | "Öneri" | "Diğer">("Öneri");
  const [senderName, setSenderName] = useState(defaultName || "Kağan");
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanMsg = message.trim();
    if (cleanMsg.length < 5) {
      setStatusMsg({ ok: false, text: "Lütfen en az 5 karakter mesaj yazın." });
      return;
    }
    setSending(true);
    setStatusMsg(null);
    try {
      const endpoint = resolveFeedbackEndpoint(wsUrl);
      const res = await fetch(endpoint, {
        method: "POST",
        signal: AbortSignal.timeout(7000),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderName: senderName.trim() || "İsimsiz Kağan",
          category,
          contact: contact.trim(),
          message: cleanMsg,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        relayed?: boolean;
        pending?: boolean;
        needsActivation?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setStatusMsg({ ok: false, text: data.error || "Gönderilemedi. Doğrudan e-posta deneyebilirsiniz." });
      } else if (data.relayed) {
        setMessage("");
        setStatusMsg({ ok: true, text: "Geri bildiriminiz urusmail9@gmail.com adresine iletildi!" });
      } else if (data.needsActivation) {
        setMessage("");
        setStatusMsg({
          ok: true,
          text: "Mesajınız sunucuya kaydedildi; ilk kurulum için urusmail9@gmail.com kutusuna gelen doğrulama onaylandığında maile düşecektir.",
        });
      } else {
        setMessage("");
        setStatusMsg({ ok: true, text: "Geri bildiriminiz sunucuya kaydedildi ve urusmail9@gmail.com yönlendirmesi başlatıldı. Teşekkürler!" });
      }
    } catch {
      setStatusMsg({ ok: false, text: "Sunucuya ulaşılamadı. Aşağıdaki doğrudan e-posta bağlantısını kullanabilirsiniz." });
    } finally {
      setSending(false);
    }
  };

  return (
    <ModalShell title="Geri Bildirim Yolla" onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <p className="text-[11px] leading-relaxed text-stone-400">
          Oyunla ilgili hata, öneri veya görüşlerinizi yazın; mesajınız doğrudan geliştiriciye (<strong className="text-amber-200">urusmail9@gmail.com</strong>) iletilsin.
        </p>

        <div className="grid grid-cols-3 gap-1.5">
          {(["Öneri", "Hata", "Diğer"] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`press-feedback rounded-lg border py-2 font-cinzel text-xs font-bold ${
                category === cat
                  ? "border-amber-400 bg-amber-950/65 text-amber-200"
                  : "border-stone-800 bg-stone-900 text-stone-400"
              }`}
            >
              {cat === "Hata" ? "Hata Bildir" : cat === "Öneri" ? "Öneri / Fikir" : "Diğer"}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-cinzel text-[10px] font-bold tracking-wider text-amber-300 uppercase">
              Adın / Nickin
            </label>
            <input
              type="text"
              maxLength={32}
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="Takma adın"
              className="w-full rounded-lg border border-stone-700 bg-stone-900 px-3 py-2 text-xs text-amber-100 focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block font-cinzel text-[10px] font-bold tracking-wider text-amber-300 uppercase">
              E-posta (Opsiyonel)
            </label>
            <input
              type="text"
              maxLength={64}
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="Dönüş için e-posta"
              className="w-full rounded-lg border border-stone-700 bg-stone-900 px-3 py-2 text-xs text-amber-100 focus:border-amber-400 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block font-cinzel text-[10px] font-bold tracking-wider text-amber-300 uppercase">
            Mesajın
          </label>
          <textarea
            rows={4}
            maxLength={1500}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Fikrini, gördüğün bir hatayı veya eklenmesini istediğin özelliği yaz..."
            className="w-full resize-none rounded-lg border border-amber-600/45 bg-stone-900 px-3 py-2.5 text-xs leading-relaxed text-amber-100 placeholder-stone-500 focus:border-amber-400 focus:outline-none"
          />
          <div className="mt-0.5 text-right text-[10px] text-stone-500">{message.length}/1500</div>
        </div>

        {statusMsg && (
          <div
            className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
              statusMsg.ok
                ? "border-emerald-500/50 bg-emerald-950/60 text-emerald-200"
                : "border-rose-500/60 bg-rose-950/60 text-rose-200"
            }`}
          >
            {statusMsg.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />}
            <span>{statusMsg.text}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={sending || message.trim().length < 5}
          className="amber-gradient-btn press-feedback flex items-center justify-center gap-2 rounded-xl py-2.5 font-cinzel text-sm font-bold tracking-wider text-black shadow-lg disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Send className="h-4 w-4" />
          {sending ? "GÖNDERİLİYOR..." : "GERİ BİLDİRİMİ GÖNDER"}
        </button>

        <a
          href={`mailto:urusmail9@gmail.com?subject=${encodeURIComponent(`[URUŞ ${category}] ${senderName}`)}&body=${encodeURIComponent(message)}`}
          className="flex items-center justify-center gap-1.5 text-[11px] text-stone-400 underline-offset-2 hover:text-amber-300 hover:underline"
        >
          <Mail className="h-3.5 w-3.5" /> E-posta uygulamasıyla doğrudan gönder
        </a>
      </form>
    </ModalShell>
  );
}
