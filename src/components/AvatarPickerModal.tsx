import { useState } from "react";
import { Check, Search, Shield, X } from "lucide-react";
import { TURKISH_AVATARS } from "../avatarsData";

interface AvatarPickerModalProps {
  selectedId: string;
  onSelect: (avatarId: string) => void;
  onClose: () => void;
}

const ERAS = [
  "Tümü",
  "Göktürk",
  "Saka",
  "Büyük Hun",
  "Avrupa Hun",
  "Büyük Selçuklu",
  "Osmanlı",
  "Oğuz",
  "Diğer",
];

export function AvatarPickerModal({ selectedId, onSelect, onClose }: AvatarPickerModalProps) {
  const [query, setQuery] = useState("");
  const [eraFilter, setEraFilter] = useState("Tümü");

  const mainEras = new Set(["Göktürk", "II. Göktürk", "I. Göktürk", "Saka", "Büyük Hun", "Avrupa Hun", "Büyük Selçuklu", "Anadolu Selçuklu", "Osmanlı", "Oğuz", "Oğuz Kağan"]);

  const filtered = TURKISH_AVATARS.filter((av) => {
    if (eraFilter !== "Tümü") {
      if (eraFilter === "Diğer") {
        if (mainEras.has(av.era)) return false;
      } else if (!av.era.includes(eraFilter)) {
        return false;
      }
    }
    const q = query.trim().toLocaleLowerCase("tr-TR");
    if (!q) return true;
    return `${av.name} ${av.era} ${av.title}`.toLocaleLowerCase("tr-TR").includes(q);
  });

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Türk Lideri ve Savaşçısı Avatar Seçimi"
    >
      <div className="flex max-h-[90dvh] w-full max-w-4xl flex-col gap-3 rounded-xl border-2 border-amber-500/70 bg-gradient-to-b from-[#1d140c] via-[#120c07] to-[#080604] p-4 sm:p-5 text-stone-100 shadow-[0_0_60px_rgba(0,0,0,0.95)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/25 pb-3">
          <div>
            <h2 className="flex items-center gap-2 font-cinzel text-base sm:text-lg font-bold tracking-wider text-amber-200">
              <Shield className="h-5 w-5 text-amber-400" />
              TÜRK LİDERLERİ & SAVAŞÇILARI ({TURKISH_AVATARS.length} AVATAR)
            </h2>
            <p className="text-[11px] text-stone-400">
              Destansı Türk komutanları, kağanları ve savaşçılarından avatarını seç. (5816 sayılı Kanun gereği Atatürk figürü yer almaz.)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-amber-500/45 bg-stone-900 p-1.5 text-amber-200 hover:bg-stone-800"
            aria-label="Avatar penceresini kapat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {ERAS.map((era) => (
              <button
                key={era}
                type="button"
                onClick={() => setEraFilter(era)}
                className={`rounded border px-2 py-1 font-cinzel text-[11px] font-semibold transition ${
                  eraFilter === era
                    ? "border-amber-400 bg-amber-950/75 text-amber-200"
                    : "border-stone-700 bg-stone-900/80 text-stone-400 hover:text-stone-200"
                }`}
              >
                {era}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-56">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Lider veya dönem ara..."
              className="w-full rounded border border-stone-700 bg-stone-950 py-1.5 pl-3 pr-8 text-xs text-stone-200 placeholder-stone-500 focus:border-amber-400 focus:outline-none"
            />
            <Search className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-500" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {filtered.map((av) => {
            const isSel = av.id === selectedId;
            return (
              <button
                key={av.id}
                type="button"
                onClick={() => {
                  onSelect(av.id);
                  onClose();
                }}
                className={`group relative flex flex-col items-center gap-1.5 rounded-lg border p-2 text-center transition ${
                  isSel
                    ? "border-amber-400 bg-amber-950/60 ring-2 ring-amber-400/60"
                    : "border-amber-600/25 bg-stone-900/75 hover:border-amber-400/70 hover:bg-stone-900"
                }`}
              >
                {isSel && (
                  <span className="absolute right-1.5 top-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-black shadow">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                )}
                <div className="h-20 w-full overflow-hidden rounded border border-amber-500/40 bg-black">
                  <img
                    src={av.img}
                    alt={av.name}
                    className="h-full w-full object-cover object-top transition-transform duration-200 group-hover:scale-105"
                    loading="lazy"
                  />
                </div>
                <div className="w-full">
                  <div className="truncate font-cinzel text-[11px] font-bold text-amber-100">{av.name}</div>
                  <div className="truncate text-[10px] text-amber-300/80">{av.era}</div>
                  <div className="truncate text-[9px] text-stone-400">{av.title}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
