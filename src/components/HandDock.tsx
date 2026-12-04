import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Eye, LogOut, Maximize2, Play, Trash2, X } from "lucide-react";
import { cardById } from "../cardsData";
import type { Player } from "../boardData";
import { FaceUpCard } from "./CardVisual";

interface HandDockProps {
  player: Player;
  handPlayable: boolean;
  isReactionWindow: boolean;
  isSpectator?: boolean;
  isHandHidden?: boolean;
  onLeaveSpectate?: () => void;
  canPlay: (cardId: string) => boolean;
  canReact?: (cardId: string) => boolean;
  onPlayCard: (handIndex: number) => void;
  onReactCard?: (cardId: string) => void;
  onDiscardCard: (handIndex: number) => void;
  onPreviewCard: (cardId: string) => void;
}

interface PopoverCoords {
  centerX: number;
  bottomFromViewport: number;
}

export function HandDock({
  player,
  handPlayable,
  isReactionWindow,
  isSpectator = false,
  isHandHidden = false,
  onLeaveSpectate,
  canPlay,
  canReact,
  onPlayCard,
  onReactCard,
  onDiscardCard,
  onPreviewCard,
}: HandDockProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [anchorCoords, setAnchorCoords] = useState<PopoverCoords | null>(null);

  const focusedIdx = selectedIdx ?? hoveredIdx;
  const canHoverPointer =
    typeof window !== "undefined" && window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;

  // Eğer eldeki kart sayısı küçüldüyse geçersiz odak indeksini temizle
  useEffect(() => {
    if (selectedIdx !== null && selectedIdx >= player.hand.length) setSelectedIdx(null);
    if (hoveredIdx !== null && hoveredIdx >= player.hand.length) setHoveredIdx(null);
  }, [player.hand.length, selectedIdx, hoveredIdx]);

  const updateAnchorFromEl = (el: HTMLElement | null) => {
    if (!el || typeof window === "undefined") return;
    const r = el.getBoundingClientRect();
    const clampedX = Math.min(Math.max(r.left + r.width / 2, 130), window.innerWidth - 130);
    const bottomFromViewport = Math.min(Math.max(window.innerHeight - r.top + 10, 84), window.innerHeight - 280);
    setAnchorCoords({ centerX: clampedX, bottomFromViewport });
  };

  if (isSpectator || isHandHidden || player.hand.some((cid) => cid === "__hidden__")) {
    return (
      <section className="hand-dock relative z-20 flex w-full max-w-[920px] shrink-0 flex-col items-center px-1 sm:px-2 pt-0.5 sm:pt-1.5">
        <div className="flex flex-wrap items-center justify-center gap-2 rounded-lg border border-sky-500/45 bg-black/80 px-3.5 py-2 text-xs text-sky-100 shadow-lg">
          <Eye className="h-4 w-4 text-sky-300" />
          <span className="font-display tracking-wider text-sky-200">
            {isSpectator ? "İzleyici Modu · Oyuncuların gizli elleri gizlenir" : "Gizli El · Yalnızca kendi elini görebilirsin"}
          </span>
          {isSpectator && onLeaveSpectate && (
            <button
              type="button"
              onClick={onLeaveSpectate}
              className="inline-flex items-center gap-1 rounded border border-rose-500/50 bg-rose-950/75 px-2.5 py-1 text-[0.7rem] font-bold text-rose-100 hover:bg-rose-900"
            >
              <LogOut className="h-3 w-3" /> Lobiye Dön
            </button>
          )}
        </div>
      </section>
    );
  }

  const focusedCardId = focusedIdx !== null ? player.hand[focusedIdx] : null;
  const focusedCard = focusedCardId ? cardById(focusedCardId) : undefined;
  const isDesktopLayout = typeof window !== "undefined" && window.innerWidth >= 1024;

  const renderFocusedPopover = () => {
    if (focusedIdx === null || !focusedCard || typeof document === "undefined") return null;

    const locked = player.lockedCards.includes(focusedCard.id);
    const isReactionCard = focusedCard.trigger === "rakip_hamlesi" || focusedCard.trigger === "akin_icinde";
    const playableNow = handPlayable && !locked && canPlay(focusedCard.id);
    const reactableNow = isReactionWindow && !locked && Boolean(canReact?.(focusedCard.id));
    const reactionLit = reactableNow || (isReactionWindow && !locked && isReactionCard);
    const actionEnabled = playableNow || reactableNow;
    const glow = reactionLit ? "crimson" : playableNow ? "gold" : "none";

    const closeFocused = () => {
      setSelectedIdx(null);
      setHoveredIdx(null);
    };

    return createPortal(
      <>
        {selectedIdx !== null && (
          <div
            className="fixed inset-0 z-[80] bg-black/35"
            onClick={closeFocused}
            aria-hidden="true"
          />
        )}
        <div
          className={`fixed z-[85] flex max-h-[calc(100dvh-1rem)] max-w-[calc(100vw-1rem)] flex-col items-center overflow-y-auto rounded-xl border border-amber-400/80 bg-[#0d0906] p-2.5 shadow-[0_18px_50px_rgba(0,0,0,0.98)] ${
            isDesktopLayout && anchorCoords
              ? "-translate-x-1/2"
              : "bottom-[max(6.25rem,calc(env(safe-area-inset-bottom)+5.25rem))] left-1/2 -translate-x-1/2"
          }`}
          style={
            isDesktopLayout && anchorCoords
              ? {
                  left: `${anchorCoords.centerX}px`,
                  bottom: `${anchorCoords.bottomFromViewport}px`,
                }
              : undefined
          }
          onMouseEnter={() => {
            if (canHoverPointer && hoveredIdx !== null) setHoveredIdx(hoveredIdx);
          }}
          onMouseLeave={() => {
            if (canHoverPointer && selectedIdx === null) setHoveredIdx(null);
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={closeFocused}
            className="mb-1 flex items-center gap-1 self-end rounded border border-amber-500/40 bg-black/80 px-2 py-0.5 text-[0.65rem] text-parchment lg:hidden"
            aria-label="Kapat"
          >
            <X className="h-3 w-3" /> Kapat
          </button>
          <FaceUpCard card={focusedCard} variant="popover" glow={glow} locked={locked} />
          <div className="mt-2 flex w-full items-center gap-1.5">
            <button
              type="button"
              disabled={!actionEnabled}
              onClick={() => {
                const idxToUse = focusedIdx;
                const cidToUse = focusedCard.id;
                closeFocused();
                if (reactableNow && onReactCard) onReactCard(cidToUse);
                else onPlayCard(idxToUse);
              }}
              className="btn-rune press-feedback flex flex-1 items-center justify-center gap-1 py-1.5 text-[0.75rem] disabled:opacity-45"
            >
              <Play className="h-3.5 w-3.5" /> {reactableNow ? "TEPKİ VER" : "OYNA"}
            </button>
            <button
              type="button"
              onClick={() => {
                const cidToPreview = focusedCard.id;
                closeFocused();
                onPreviewCard(cidToPreview);
              }}
              title="Tam Boyut İncele"
              className="btn-rune press-feedback px-2.5 py-1.5 text-[0.75rem]"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                const idxToDiscard = focusedIdx;
                closeFocused();
                onDiscardCard(idxToDiscard);
              }}
              title="Kurgan Mezarlığına At"
              className="btn-rune btn-blood press-feedback px-2.5 py-1.5 text-[0.75rem]"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </>,
      document.body,
    );
  };

  return (
    <section
      className={`hand-dock relative ${focusedIdx !== null || isReactionWindow ? "z-[55]" : "z-20"} flex w-full max-w-[920px] shrink-0 flex-col items-center px-1 sm:px-2 pt-0.5 sm:pt-1.5`}
      aria-label={`${player.name} Elindeki Kartlar`}
    >
      <div className="mb-0.5 sm:mb-1 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 rounded-full border border-amber-500/30 bg-black/65 px-2.5 sm:px-3 py-0.5 text-[0.6rem] sm:text-[0.68rem] font-display tracking-wider text-parchment shadow">
        <span className="h-2 w-2 rounded-full" style={{ background: player.color }} />
        <span>
          {player.name} · ELİN ({player.hand.length}/5)
        </span>
        {isReactionWindow ? (
          <span className="rounded bg-rose-900/80 px-1.5 py-0.5 text-[0.55rem] sm:text-[0.58rem] text-rose-200 border border-rose-400/45">
            Tepki Penceresi
          </span>
        ) : handPlayable ? (
          <span className="rounded bg-amber-900/70 px-1.5 py-0.5 text-[0.55rem] sm:text-[0.58rem] text-amber-200 border border-amber-400/45">
            Kart Oynayabilirsin
          </span>
        ) : (
          <span className="text-[0.55rem] sm:text-[0.58rem] text-stone-400">Hamle bekleniyor</span>
        )}
        <span className="hand-legend-badges hidden md:inline-flex items-center gap-1 border-l border-amber-500/25 pl-2 font-sans text-[0.56rem]">
          <span className="rounded border border-rose-500/50 bg-rose-950/75 px-1 text-rose-200">⚔️ Akın</span>
          <span className="rounded border border-sky-500/50 bg-sky-950/75 px-1 text-sky-200">🛡️ Savunma</span>
          <span className="rounded border border-amber-400/50 bg-amber-950/75 px-1 text-amber-200">🎲 +Zar</span>
          <span className="rounded border border-purple-400/50 bg-purple-950/75 px-1 text-purple-200">🎭 3.Şahıs</span>
        </span>
      </div>

      {player.hand.length === 0 ? (
        <div className="hand-empty-box flex h-[76px] sm:h-[108px] w-full max-w-md items-center justify-center rounded-lg border border-dashed border-amber-500/25 bg-black/35 px-3 text-center text-[0.68rem] sm:text-xs italic text-stone-400">
          Elinde kart yok — zar sonrası her tur 100 Asker ile kart çekebilirsin.
        </div>
      ) : (
        <div className="hand-scroll-row scrollbar-none relative flex w-full max-w-full items-end justify-start sm:justify-center gap-1.5 sm:gap-3 overflow-x-auto lg:overflow-visible px-1 pt-1.5 sm:pt-2 pb-1">
          {player.hand.map((cid, i) => {
            const card = cardById(cid);
            if (!card) return null;

            const locked = player.lockedCards.includes(cid);
            const isReactionCard = card.trigger === "rakip_hamlesi" || card.trigger === "akin_icinde";
            const playableNow = handPlayable && !locked && canPlay(cid);
            const reactableNow = isReactionWindow && !locked && Boolean(canReact?.(cid));
            const reactionLit = reactableNow || (isReactionWindow && !locked && isReactionCard);
            const glow = reactionLit ? "crimson" : playableNow ? "gold" : "none";
            const isFocused = focusedIdx === i;

            const mid = (player.hand.length - 1) / 2;
            const tilt = (i - mid) * 2.2;
            const lift = isFocused ? -8 : Math.abs(i - mid) * 2;

            return (
              <div
                key={`${cid}-${i}`}
                className="relative flex shrink-0 flex-col items-center"
                onMouseEnter={(e) => {
                  if (canHoverPointer && selectedIdx === null) {
                    setHoveredIdx(i);
                    updateAnchorFromEl(e.currentTarget);
                  }
                }}
                onMouseLeave={() => {
                  if (canHoverPointer && selectedIdx === null) {
                    setHoveredIdx((prev) => (prev === i ? null : prev));
                  }
                }}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    setHoveredIdx(null);
                    updateAnchorFromEl(e.currentTarget);
                    setSelectedIdx((prev) => (prev === i ? null : i));
                  }}
                  onDoubleClick={() => {
                    if (playableNow) {
                      setSelectedIdx(null);
                      setHoveredIdx(null);
                      onPlayCard(i);
                    }
                  }}
                  style={{
                    transform: `translateY(${lift}px) rotate(${isFocused ? 0 : tilt}deg)`,
                  }}
                  className="card-draw-in transition-transform duration-150 focus:outline-none"
                  aria-label={`${card.name} kartını incele`}
                >
                  <FaceUpCard card={card} variant="dock" glow={glow} locked={locked} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {renderFocusedPopover()}
    </section>
  );
}
