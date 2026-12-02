import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { ALL_CARDS, cardById } from "../cardsData";
import { CardPreviewModal } from "./GraveyardModal";
import { FaceUpCard } from "./CardVisual";

interface CatalogModalProps {
  onClose: () => void;
}

export function CatalogModal({ onClose }: CatalogModalProps) {
  const [query, setQuery] = useState("");
  const [previewId, setPreviewId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ALL_CARDS;
    return ALL_CARDS.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.text.toLowerCase().includes(q) ||
        c.set.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Kart Kataloğu"
      onClick={onClose}
    >
      <div
        className="modal-panel max-w-4xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex w-full items-center justify-between gap-2">
          <h2 className="font-display text-lg tracking-widest text-gold">
            Kart Kataloğu ({filtered.length}/{ALL_CARDS.length})
          </h2>
          <button
            className="btn-rune px-2.5 py-1 text-xs"
            onClick={onClose}
            aria-label="Kapat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative w-full">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-400/60" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Kart adı, set veya özellik ara..."
            className="w-full rounded border border-amber-500/35 bg-black/55 py-1.5 pl-9 pr-3 text-xs text-parchment placeholder:text-stone-400 focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div className="grid max-h-[62vh] w-full grid-cols-2 place-items-center gap-3 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4">
          {filtered.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setPreviewId(c.id)}
              title={`${c.name} — Büyütmek için tıkla`}
              className="group transition-transform hover:-translate-y-1 focus:outline-none"
            >
              <FaceUpCard card={c} variant="stage" />
            </button>
          ))}
        </div>
      </div>

      {previewId && cardById(previewId) && (
        <CardPreviewModal cardId={previewId} onClose={() => setPreviewId(null)} />
      )}
    </div>
  );
}
