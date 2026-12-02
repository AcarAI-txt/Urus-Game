import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { ALL_CARDS, cardById, getCardRoleMeta, type CardRoleCategory } from "../cardsData";
import { CardPreviewModal } from "./GraveyardModal";
import { FaceUpCard } from "./CardVisual";

interface CatalogModalProps {
  onClose: () => void;
}

const CATALOG_CATEGORIES: { id: "all" | CardRoleCategory; label: string; activeClass: string }[] = [
  { id: "all", label: "Tümü", activeClass: "border-amber-400 bg-amber-950/80 text-amber-200" },
  { id: "akin", label: "⚔️ Akın Kartları", activeClass: "border-red-400 bg-red-950/80 text-red-200" },
  { id: "savunma", label: "🛡️ Savunma & İptal", activeClass: "border-sky-400 bg-sky-950/80 text-sky-200" },
  { id: "zar", label: "🎲 +Zar Kartları", activeClass: "border-amber-400 bg-amber-950/80 text-amber-200" },
  { id: "mudahale", label: "🎭 3. Şahıs Müdahale", activeClass: "border-purple-400 bg-purple-950/80 text-purple-200" },
  { id: "etki", label: "⚡ Etki & Olay", activeClass: "border-orange-400 bg-orange-950/80 text-orange-200" },
  { id: "ekonomi", label: "🪙 Ekonomi", activeClass: "border-emerald-400 bg-emerald-950/80 text-emerald-200" },
  { id: "ek", label: "📜 Ek Kartlar", activeClass: "border-stone-400 bg-stone-800/85 text-stone-200" },
];

export function CatalogModal({ onClose }: CatalogModalProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | CardRoleCategory>("all");
  const [previewId, setPreviewId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const map: Record<"all" | CardRoleCategory, number> = {
      all: ALL_CARDS.length,
      akin: 0,
      savunma: 0,
      zar: 0,
      mudahale: 0,
      etki: 0,
      ekonomi: 0,
      ek: 0,
    };
    for (const c of ALL_CARDS) {
      map[getCardRoleMeta(c).category] += 1;
    }
    return map;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_CARDS.filter((c) => {
      const role = getCardRoleMeta(c);
      if (category !== "all" && role.category !== category) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.text.toLowerCase().includes(q) ||
        c.set.toLowerCase().includes(q) ||
        role.label.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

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

        <div className="flex w-full flex-wrap items-center gap-1.5">
          {CATALOG_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`rounded border px-2.5 py-1 text-[0.68rem] font-semibold transition ${
                category === cat.id
                  ? cat.activeClass
                  : "border-stone-700 bg-stone-900/75 text-stone-300 hover:border-amber-500/45 hover:text-amber-200"
              }`}
            >
              {cat.label} ({counts[cat.id]})
            </button>
          ))}
        </div>

        <div className="relative w-full">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-400/60" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Kart adı, set, rol veya özellik ara..."
            style={{ backgroundColor: "#0c0a09", color: "#ffffff" }}
            className="w-full rounded border border-amber-500/35 bg-stone-950 py-1.5 pl-9 pr-3 text-xs text-white placeholder:text-stone-400 focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div className="grid max-h-[58vh] w-full grid-cols-2 place-items-center gap-3 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4">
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
