import { useState, type ReactNode } from "react";
import {
  Award,
  Castle,
  Coins,
  Crown,
  Flame,
  Shield,
  ShieldBan,
  Sparkles,
  Swords,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { getCardRoleMeta, type CardDef } from "../cardsData";

interface SetTheme {
  Icon: LucideIcon;
  accent: string;
  bg: string;
  border: string;
}

export const SET_THEMES: Record<string, SetTheme> = {
  "Zar A": { Icon: Sparkles, accent: "text-amber-300", bg: "from-amber-950/90 to-stone-950", border: "border-amber-500/45" },
  Ekonomi: { Icon: Coins, accent: "text-emerald-300", bg: "from-emerald-950/90 to-stone-950", border: "border-emerald-500/45" },
  İptal: { Icon: ShieldBan, accent: "text-rose-300", bg: "from-rose-950/90 to-stone-950", border: "border-rose-500/50" },
  Müdahale: { Icon: Flame, accent: "text-orange-300", bg: "from-orange-950/90 to-stone-950", border: "border-orange-500/45" },
  Olay: { Icon: Zap, accent: "text-yellow-300", bg: "from-yellow-950/90 to-stone-950", border: "border-yellow-500/45" },
  Taht: { Icon: Crown, accent: "text-amber-200", bg: "from-amber-900/90 to-stone-950", border: "border-amber-400/60" },
  Akın: { Icon: Swords, accent: "text-red-300", bg: "from-red-950/90 to-stone-950", border: "border-red-500/55" },
  Savunma: { Icon: Shield, accent: "text-sky-300", bg: "from-sky-950/90 to-stone-950", border: "border-sky-500/45" },
  Etki: { Icon: Castle, accent: "text-violet-300", bg: "from-violet-950/90 to-stone-950", border: "border-violet-500/45" },
  Ek: { Icon: Award, accent: "text-amber-200", bg: "from-stone-900/95 to-black", border: "border-amber-500/40" },
  Yeni: { Icon: Zap, accent: "text-amber-300", bg: "from-amber-950/85 to-stone-950", border: "border-amber-400/55" },
};

const DEFAULT_THEME: SetTheme = {
  Icon: Swords,
  accent: "text-amber-300",
  bg: "from-stone-900 to-black",
  border: "border-amber-500/40",
};

interface CardThumbProps {
  card: CardDef;
  size?: "sm" | "md" | "lg";
}

export function CardThumb({ card, size = "sm" }: CardThumbProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const theme = SET_THEMES[card.set] ?? DEFAULT_THEME;
  const roleMeta = getCardRoleMeta(card);
  const { Icon } = theme;
  const dims =
    size === "lg"
      ? "h-[64px] w-[88px]"
      : size === "md"
      ? "h-[46px] w-[64px]"
      : "h-[36px] w-[48px]";

  if (!imgFailed && card.image) {
    return (
      <div
        className={`relative shrink-0 overflow-hidden rounded border ${theme.border} bg-[#0e0b08] shadow-md ${dims}`}
      >
        <img
          src={card.image}
          alt={card.name}
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover object-center"
          loading="lazy"
          decoding="async"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded border ${theme.border} bg-gradient-to-br ${theme.bg} shadow-inner ${dims}`}
    >
      <div className="pointer-events-none absolute inset-0.5 rounded-sm border border-amber-400/20" />
      <Icon className={`${size === "lg" ? "h-6 w-6" : size === "md" ? "h-4 w-4" : "h-3.5 w-3.5"} ${theme.accent} drop-shadow`} />
    </div>
  );
}

interface CardBadgeProps {
  card: CardDef;
}

export function CardSetBadge({ card }: CardBadgeProps) {
  const isReaction = card.trigger === "rakip_hamlesi";
  const isDuel = card.trigger === "akin_icinde";
  return (
    <span className="inline-flex flex-wrap items-center gap-1 text-[0.56rem] font-semibold uppercase tracking-wider text-amber-300/95">
      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 border border-amber-400/25">{card.set}</span>
      {isReaction && (
        <span className="rounded bg-rose-900/70 px-1.5 py-0.5 border border-rose-400/40 text-rose-200">Tepki</span>
      )}
      {isDuel && (
        <span className="rounded bg-amber-900/70 px-1.5 py-0.5 border border-amber-400/40 text-amber-200">Düello</span>
      )}
    </span>
  );
}

interface FaceUpCardProps {
  card: CardDef;
  variant?: "dock" | "popover" | "stage" | "slot" | "preview";
  glow?: "none" | "gold" | "crimson";
  locked?: boolean;
  ownerLabel?: string;
  ownerColor?: string;
  actionSlot?: ReactNode;
}

export function FaceUpCard({
  card,
  variant = "dock",
  glow = "none",
  locked = false,
  ownerLabel,
  ownerColor,
  actionSlot,
}: FaceUpCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const theme = SET_THEMES[card.set] ?? DEFAULT_THEME;
  const roleMeta = getCardRoleMeta(card);
  const { Icon } = theme;

  const sizeClass =
    variant === "preview"
      ? "w-[300px] sm:w-[330px]"
      : variant === "popover"
      ? "w-[238px]"
      : variant === "stage"
      ? "w-[172px] sm:w-[186px]"
      : variant === "slot"
      ? "w-[78px]"
      : "w-[66px] sm:w-[112px] md:w-[124px]";

  const artHeightClass =
    variant === "preview"
      ? "h-[190px]"
      : variant === "popover"
      ? "h-[138px]"
      : variant === "stage"
      ? "h-[104px]"
      : variant === "slot"
      ? "h-[54px]"
      : "h-[46px] sm:h-[68px]";

  const glowClass =
    glow === "crimson"
      ? "border-rose-400/95 shadow-[0_0_20px_rgba(244,63,94,0.65)] ring-2 ring-rose-400/80"
      : glow === "gold"
      ? "border-amber-300/95 shadow-[0_0_20px_rgba(217,168,78,0.6)] ring-2 ring-amber-300/75"
      : `${roleMeta.borderClass} shadow-[0_6px_16px_rgba(0,0,0,0.72)]`;

  const hasArtwork = !imgFailed && Boolean(card.image);

  return (
    <div className={`face-up-card flex flex-col items-center ${sizeClass}`}>
      {ownerLabel && (
        <div className="mb-1 flex w-full items-center justify-center gap-1 rounded-full border border-amber-500/35 bg-black/80 px-2 py-0.5 text-[0.6rem] font-display tracking-wider text-parchment shadow">
          {ownerColor && (
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: ownerColor }} />
          )}
          <span className="truncate">{ownerLabel}</span>
        </div>
      )}

      <div
        className={`relative flex w-full flex-col overflow-hidden rounded-md border-2 bg-gradient-to-b from-[#231912] via-[#17110c] to-[#0e0a07] text-left transition-colors ${glowClass}`}
      >
        {/* Top Clean Illustration Artwork (No Baked-in Card Text) */}
        <div
          className={`relative flex w-full shrink-0 items-center justify-center overflow-hidden border-b border-amber-500/35 bg-gradient-to-br ${theme.bg} ${artHeightClass}`}
        >
          {hasArtwork ? (
            <img
              src={card.image}
              alt={card.name}
              onError={() => setImgFailed(true)}
              className="h-full w-full select-none object-cover object-center"
              loading="lazy"
              decoding="async"
            />
          ) : (
            <>
              <div className="pointer-events-none absolute inset-1 rounded-sm border border-amber-400/20" />
              <Icon
                className={`${
                  variant === "preview"
                    ? "h-12 w-12"
                    : variant === "popover"
                    ? "h-9 w-9"
                    : variant === "slot"
                    ? "h-5 w-5"
                    : "h-7 w-7"
                } ${theme.accent} drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]`}
              />
            </>
          )}
          {locked && (
            <span className="absolute right-1 top-1 rounded bg-rose-950/90 px-1.5 py-0.5 text-[0.5rem] font-bold uppercase tracking-wider text-rose-200 border border-rose-400/50 shadow">
              Kilitli
            </span>
          )}
          <span
            className={`absolute left-1 top-1 rounded border px-1 py-0.2 text-[0.44rem] sm:text-[0.5rem] font-bold uppercase tracking-wider shadow ${roleMeta.badgeClass}`}
          >
            {roleMeta.shortLabel}
          </span>
        </div>

        {/* Title + Set Badge + Simplified Effect Rules Text */}
        <div
          className={`flex flex-col justify-between bg-gradient-to-b from-[#271b11] to-[#140e09] ${
            variant === "slot" ? "p-1" : variant === "dock" ? "p-1 sm:p-1.5 min-h-[34px] sm:min-h-[76px]" : "p-2.5"
          }`}
        >
          <div>
            <div
              className={`font-display font-semibold leading-tight text-amber-200 ${
                variant === "preview"
                  ? "text-sm"
                  : variant === "popover"
                  ? "text-xs"
                  : variant === "slot"
                  ? "text-[0.52rem] leading-tight line-clamp-2"
                  : variant === "stage"
                  ? "text-[0.72rem]"
                  : "text-[0.54rem] sm:text-[0.66rem] line-clamp-2"
              }`}
            >
              {card.name}
            </div>

            {variant !== "slot" && (
              <p
                className={`mt-1 leading-snug text-[#ebd7b2]/95 ${
                  variant === "preview"
                    ? "text-xs leading-relaxed"
                    : variant === "popover"
                    ? "text-[0.68rem]"
                    : variant === "stage"
                    ? "text-[0.62rem] line-clamp-4"
                    : "hidden sm:line-clamp-2 text-[0.55rem] text-[#ebd7b2]/85"
                }`}
              >
                {card.text}
              </p>
            )}
          </div>

          {variant !== "slot" && variant !== "dock" && (
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 border-t border-amber-500/20 pt-1">
              <span className={`rounded border px-1.5 py-0.5 text-[0.52rem] font-bold uppercase ${roleMeta.badgeClass}`}>
                {roleMeta.label}
              </span>
              <CardSetBadge card={card} />
            </div>
          )}
        </div>
      </div>

      {actionSlot && <div className="mt-1.5 w-full">{actionSlot}</div>}
    </div>
  );
}

interface CardBackProps {
  count: number;
  disabled?: boolean;
  onClick?: () => void;
  title?: string;
}

export function CardBack({ count, disabled, onClick, title }: CardBackProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className="card-back-slot group relative flex h-[108px] w-[78px] flex-col items-center justify-between overflow-hidden rounded-md border-2 border-amber-500/50 bg-gradient-to-b from-[#2a1d13] via-[#1b120b] to-[#0e0906] p-1.5 shadow-[0_6px_14px_rgba(0,0,0,0.68),3px_3px_0_#1e140d,6px_6px_0_#130c07] transition hover:-translate-y-0.5 hover:border-amber-300/80 disabled:cursor-not-allowed disabled:opacity-55"
    >
      <div className="pointer-events-none absolute inset-1 rounded-sm border border-amber-400/25" />
      <span className="text-[0.48rem] font-display uppercase tracking-widest text-amber-300/85">
        DESTE
      </span>
      <div className="flex h-7 w-7 items-center justify-center rounded-full border border-amber-400/40 bg-amber-950/60">
        <Swords className="h-3.5 w-3.5 text-amber-300 transition group-hover:scale-110" />
      </div>
      <span className="rounded bg-black/70 px-1.5 py-0.5 font-display text-[0.65rem] font-bold text-amber-200 border border-amber-500/30">
        {count}
      </span>
    </button>
  );
}
