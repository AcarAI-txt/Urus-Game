import { useState } from "react";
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

  const focusedIdx = selectedIdx ?? hoveredIdx;
  const canHoverPointer = typeof window !== "undefined" && window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;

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

  return (
    <section
      className="hand-dock relative z-20 flex w-full max-w-[920px] shrink-0 flex-col items-center px-1 sm:px-2 pt-0.5 sm:pt-1.5"
      aria-label={`${player.name} Elindeki Kartlar`}
    >
      {selectedIdx !== null && (
        <div
          className="fixed inset-0 z-30 lg:hidden"
          onClick={() => {
            setSelectedIdx(null);
            setHoveredIdx(null);
          }}
          aria-hidden="true"
        />
      )}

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
        <span className="hidden md:inline-flex items-center gap-1 border-l border-amber-500/25 pl-2 font-sans text-[0.56rem]">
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
        <div className="hand-scroll-row scrollbar-none relative flex w-full max-w-full items-end justify-center gap-1 sm:gap-3 overflow-x-auto sm:overflow-visible px-1 pt-1.5 sm:pt-2 pb-1">
          {player.hand.map((cid, i) => {
            const card = cardById(cid);
            if (!card) return null;

            const locked = player.lockedCards.includes(cid);
            const isReactionCard = card.trigger === "rakip_hamlesi" || card.trigger === "akin_icinde";
            const playableNow = handPlayable && !locked && canPlay(cid);
            const reactableNow = isReactionWindow && !locked && Boolean(canReact?.(cid));
            const reactionLit = reactableNow || (isReactionWindow && !locked && isReactionCard);
            const actionEnabled = playableNow || reactableNow;
            const glow = reactionLit ? "crimson" : playableNow ? "gold" : "none";
            const isFocused = focusedIdx === i;

            const mid = (player.hand.length - 1) / 2;
            const tilt = (i - mid) * 2.2;
            const lift = isFocused ? -8 : Math.abs(i - mid) * 2;

            return (
              <div
                key={`${cid}-${i}`}
                className="card-draw-in relative flex shrink-0 flex-col items-center"
                onMouseEnter={() => {
                  if (canHoverPointer) setHoveredIdx(i);
                }}
                onMouseLeave={() => {
                  if (canHoverPointer) setHoveredIdx((prev) => (prev === i ? null : prev));
                }}
              >
                {/* Hover / Tap Enlarged Portrait Card + Action Bar */}
                {isFocused && (
                  <div
                    className="hand-popover modal-slide fixed bottom-[106px] left-1/2 z-50 flex max-h-[calc(100dvh-1rem)] max-w-[calc(100vw-1rem)] flex-col items-center overflow-y-auto rounded-lg border border-amber-400/65 bg-stone-950/95 p-2 shadow-[0_14px_38px_rgba(0,0,0,0.92)] lg:absolute lg:bottom-full lg:left-1/2 lg:mb-2.5 lg:z-40 lg:overflow-visible"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedIdx(null);
                        setHoveredIdx(null);
                      }}
                      className="mb-1 flex items-center gap-1 self-end rounded border border-amber-500/35 bg-black/70 px-1.5 py-0.5 text-[0.6rem] text-parchment lg:hidden"
                      aria-label="Kapat"
                    >
                      <X className="h-3 w-3" /> Kapat
                    </button>
                    <FaceUpCard card={card} variant="popover" glow={glow} locked={locked} />
                    <div className="mt-2 flex w-full items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!actionEnabled}
                        onClick={() => {
                          setSelectedIdx(null);
                          setHoveredIdx(null);
                          if (reactableNow && onReactCard) onReactCard(cid);
                          else onPlayCard(i);
                        }}
                        className="btn-rune flex flex-1 items-center justify-center gap-1 py-1 text-[0.7rem] disabled:opacity-45"
                      >
                        <Play className="h-3 w-3" /> {reactableNow ? "TEPKİ VER" : "OYNA"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedIdx(null);
                          setHoveredIdx(null);
                          onPreviewCard(cid);
                        }}
                        title="Tam Boyut İncele"
                        className="btn-rune px-2 py-1 text-[0.7rem]"
                      >
                        <Maximize2 className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedIdx(null);
                          setHoveredIdx(null);
                          onDiscardCard(i);
                        }}
                        title="Kurgan Mezarlığına At"
                        className="btn-rune btn-blood px-2 py-1 text-[0.7rem]"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setHoveredIdx(null);
                    setSelectedIdx((prev) => (prev === i ? null : i));
                  }}
                  onDoubleClick={() => playableNow && onPlayCard(i)}
                  style={{
                    transform: `translateY(${lift}px) rotate(${isFocused ? 0 : tilt}deg)`,
                  }}
                  className="transition-transform duration-150 focus:outline-none"
                  aria-label={`${card.name} kartını incele`}
                >
                  <FaceUpCard card={card} variant="dock" glow={glow} locked={locked} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
