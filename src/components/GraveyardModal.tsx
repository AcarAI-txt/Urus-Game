import { useEffect } from "react";
import { Mountain, X } from "lucide-react";
import { cardById } from "../cardsData";
import { FaceUpCard } from "./CardVisual";

interface GraveyardModalProps {
  grave: string[];
  onClose: () => void;
  onPreviewCard: (cardId: string) => void;
}

export function GraveyardModal({ grave, onClose, onPreviewCard }: GraveyardModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="victory-overlay" role="dialog" aria-modal="true" aria-label="Kurgan Mezarlığı" onClick={onClose}>
      <div className="catalog-panel" onClick={(e) => e.stopPropagation()}>
        <div className="flex w-full items-center justify-between gap-2 border-b border-amber-500/30 pb-2">
          <div>
            <h2 className="flex items-center gap-2 font-display text-xl tracking-widest text-gold">
              <Mountain className="h-5 w-5" /> Kurgan Mezarlığı ({grave.length})
            </h2>
            <p className="text-xs text-muted-foreground">Oynanan veya atılan tüm kartlar (en yeni üstte)</p>
          </div>
          <button className="btn-rune btn-blood px-2.5 py-1.5" onClick={onClose} aria-label="Kapat">
            <X className="h-4 w-4" />
          </button>
        </div>

        {grave.length === 0 ? (
          <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
            Kurgan Mezarlığı henüz boş.
          </div>
        ) : (
          <div className="flex flex-1 flex-wrap content-start justify-center gap-3 overflow-y-auto p-1">
            {[...grave].reverse().map((cid, i) => {
              const card = cardById(cid);
              if (!card) return null;
              return (
                <button
                  key={`${cid}-${i}`}
                  type="button"
                  className="transition hover:scale-[1.03]"
                  onClick={() => onPreviewCard(cid)}
                >
                  <FaceUpCard card={card} variant="stage" />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

interface CardPreviewModalProps {
  cardId: string;
  onClose: () => void;
}

export function CardPreviewModal({ cardId, onClose }: CardPreviewModalProps) {
  const card = cardById(cardId);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!card) return null;

  return (
    <div className="victory-overlay" role="dialog" aria-modal="true" aria-label={card.name} onClick={onClose}>
      <div
        className="relative flex flex-col items-center gap-3 rounded-lg border border-amber-500/50 bg-[#0e0906]/95 p-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="btn-rune btn-blood absolute -right-3 -top-3 px-2 py-1"
          onClick={onClose}
          aria-label="Kapat"
        >
          <X className="h-4 w-4" />
        </button>
        <FaceUpCard card={card} variant="preview" glow="gold" />
      </div>
    </div>
  );
}
