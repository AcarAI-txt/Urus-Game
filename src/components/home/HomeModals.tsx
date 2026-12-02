import type { ReactNode } from "react";
import { Award, Dices, Flame, Globe, RefreshCw, ShieldAlert, Sparkles, Star, Trophy, Volume2, VolumeX, X } from "lucide-react";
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
