import { useState } from "react";
import { Lock, Plus, RefreshCw, Search, Shield, Users } from "lucide-react";
import type { GameMode, PublicLobbySummary } from "../../multiplayer";
import type { CapacityOption, CreateRoomOptions } from "../HomeScreen";

interface LobbiesSubViewProps {
  playerName: string;
  nameOk: boolean;
  avatarId: string;
  connecting: boolean;
  publicLobbies: PublicLobbySummary[];
  onRefreshLobbies: () => void;
  onJoinRoom: (code: string, playerName: string, avatarId?: string) => void;
  onSpectateRoom?: (code: string) => void;
  onCreateRoom: (opts: CreateRoomOptions) => void;
}

type LobbyPane = "list" | "create" | "code";

export function LobbiesSubView({
  playerName,
  nameOk,
  avatarId,
  connecting,
  publicLobbies,
  onRefreshLobbies,
  onJoinRoom,
  onSpectateRoom,
  onCreateRoom,
}: LobbiesSubViewProps) {
  const [pane, setPane] = useState<LobbyPane>("list");
  const [lobbyFilter, setLobbyFilter] = useState<"all" | GameMode | "live">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [lobbyTitle, setLobbyTitle] = useState("");
  const [createMode, setCreateMode] = useState<GameMode>("normal");
  const [capacity, setCapacity] = useState<CapacityOption>(4);
  const [createPublic, setCreatePublic] = useState(true);
  const [createFillAi, setCreateFillAi] = useState(true);
  const [joinCode, setJoinCode] = useState("");

  const resolvedTitle = lobbyTitle.trim() || `${nameOk ? playerName : "Kağan"}'ın Zafer Seferi`;

  const filteredLobbies = publicLobbies.filter((r) => {
    if (lobbyFilter === "live") {
      if (!r.started) return false;
    } else if (lobbyFilter !== "all" && r.mode !== lobbyFilter) {
      return false;
    }
    const q = searchQuery.trim().toLocaleLowerCase("tr-TR");
    if (!q) return true;
    return `${r.title ?? ""} ${r.hostName} ${r.code}`.toLocaleLowerCase("tr-TR").includes(q);
  });

  const liveCount = publicLobbies.filter((r) => r.started).length;

  return (
    <section className="view-enter mx-auto flex w-full max-w-5xl flex-col gap-4 rounded-2xl bg-stone-950/90 p-4 backdrop-blur-md gilded-border shadow-2xl sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-900/35 pb-3">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Lobi Seçenekleri">
          {[
            { id: "list" as const, label: `Açık Lobiler (${publicLobbies.length})` },
            { id: "create" as const, label: "Lobi Kur" },
            { id: "code" as const, label: "Kodla Katıl" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={pane === t.id}
              onClick={() => setPane(t.id)}
              className={`press-feedback rounded-lg border px-3.5 py-2 font-cinzel text-xs font-bold tracking-wider transition ${
                pane === t.id
                  ? "border-amber-400/75 bg-amber-950/55 text-amber-200 shadow-sm"
                  : "border-stone-800 bg-stone-900/70 text-stone-400 hover:border-amber-600/40 hover:text-stone-200"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {pane === "list" && (
          <button
            type="button"
            onClick={onRefreshLobbies}
            className="press-feedback flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-stone-900/80 px-3 py-2 font-cinzel text-[11px] font-semibold text-amber-200 hover:bg-stone-800"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Yenile
          </button>
        )}
      </div>

      {pane === "list" && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: "all" as const, label: "Tümü" },
                { key: "normal" as const, label: "Normal" },
                { key: "live" as const, label: `Canlı (${liveCount})` },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setLobbyFilter(f.key)}
                  className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                    lobbyFilter === f.key
                      ? "border-amber-400/65 bg-amber-950/60 text-amber-200"
                      : "border-stone-800 bg-stone-900/70 text-stone-400 hover:text-stone-200"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-stone-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Oda adı, kurucu veya kod..."
                className="w-full rounded-lg border border-stone-700 bg-stone-900/80 py-2 pr-3 pl-8 text-xs text-amber-100 placeholder-stone-500 focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          {filteredLobbies.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-stone-800 bg-stone-900/40 px-4 py-10 text-center">
              <Users className="h-7 w-7 text-stone-600" />
              <p className="text-xs text-stone-400">Şu an bu filtreye uygun açık lobi yok.</p>
              <button
                type="button"
                onClick={() => setPane("create")}
                className="amber-gradient-btn press-feedback flex items-center gap-1.5 rounded-lg px-4 py-2 font-cinzel text-xs font-bold text-black"
              >
                <Plus className="h-3.5 w-3.5" /> Yeni Lobi Kur
              </button>
            </div>
          ) : (
            <div className="grid max-h-[54dvh] grid-cols-1 gap-2.5 overflow-y-auto pr-1 md:grid-cols-2">
              {filteredLobbies.map((item) => {
                const maxP = item.maxPlayers || 4;
                const isRanked = item.mode === "ranked";
                const isAiSupported = !isRanked && item.fillWithAi;
                const isSpectateLocked = Boolean("spectateLocked" in item && item.spectateLocked);
                return (
                  <article
                    key={item.code}
                    className="flex items-center justify-between gap-3 rounded-xl border border-amber-600/30 bg-stone-900/75 p-3.5 transition hover:border-amber-400/65"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="truncate font-cinzel text-sm font-bold text-amber-100">
                          {item.title || `${item.hostName}'ın Seferi`}
                        </h3>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                            isRanked
                              ? "border-amber-500/45 bg-amber-500/15 text-amber-300"
                              : isAiSupported
                                ? "border-cyan-600/40 bg-cyan-950/60 text-cyan-300"
                                : "border-stone-700 bg-stone-800 text-stone-300"
                          }`}
                        >
                          {isRanked ? "Dereceli" : isAiSupported ? "YZ Destekli" : "Normal"}
                        </span>
                        {item.started && isSpectateLocked ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-stone-700 bg-stone-800/80 px-2 py-0.5 text-[10px] font-semibold text-stone-400">
                            <Lock className="h-2.5 w-2.5" /> İzleme Kapalı
                          </span>
                        ) : item.started ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/45 bg-emerald-950/75 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                            Canlı
                            {"matchRound" in item && typeof item.matchRound === "number" ? ` · Tur ${item.matchRound}` : ""}
                            {(item.spectatorCount ?? 0) > 0 ? ` · ${item.spectatorCount}` : ""}
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-stone-400">
                        <span className="truncate">Kurucu: <strong className="text-stone-300">{item.hostName}</strong></span>
                        <span>•</span>
                        <span className="font-mono text-stone-500">#{item.code}</span>
                        <span>•</span>
                        <span className="font-semibold text-amber-300">{item.playerCount}/{maxP} Kağan</span>
                      </div>
                    </div>

                    {item.started && isSpectateLocked ? (
                      <button
                        type="button"
                        disabled
                        aria-disabled="true"
                        className="flex shrink-0 cursor-not-allowed items-center gap-1 rounded-lg border border-stone-700/80 bg-stone-900/90 px-3 py-2 font-cinzel text-[11px] font-bold text-stone-500"
                        title="Bu oda izlemeye kapalıdır"
                      >
                        <Lock className="h-3.5 w-3.5" /> KAPALI
                      </button>
                    ) : item.started ? (
                      <button
                        type="button"
                        disabled={connecting || !onSpectateRoom}
                        onClick={() => onSpectateRoom?.(item.code)}
                        className="press-feedback shrink-0 rounded-lg border border-sky-400/60 bg-sky-950/80 px-3.5 py-2 font-cinzel text-xs font-bold text-sky-100 hover:bg-sky-900 disabled:opacity-45"
                      >
                        İZLE
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!nameOk || connecting}
                        onClick={() => nameOk && onJoinRoom(item.code, playerName, avatarId)}
                        className="amber-gradient-btn press-feedback shrink-0 rounded-lg px-4 py-2 font-cinzel text-xs font-bold text-black shadow disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        KATIL
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {pane === "create" && (
        <div className="mx-auto flex w-full max-w-xl flex-col gap-4 py-1">
          <div>
            <label htmlFor="create-lobby-title" className="mb-1.5 block font-cinzel text-[11px] font-bold tracking-wider text-amber-300 uppercase">
              Oda Adı
            </label>
            <input
              id="create-lobby-title"
              type="text"
              maxLength={36}
              value={lobbyTitle}
              onChange={(e) => setLobbyTitle(e.target.value)}
              placeholder={`${nameOk ? playerName : "Kağan"}'ın Zafer Seferi`}
              className="w-full rounded-lg border border-stone-700 bg-stone-900 px-3.5 py-2.5 text-sm text-amber-100 placeholder-stone-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <span className="mb-1.5 block font-cinzel text-[11px] font-bold tracking-wider text-amber-300 uppercase">Mod</span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setCreateMode("normal")}
                  className="press-feedback rounded-lg border border-amber-400 bg-amber-950/60 py-2 text-xs font-semibold text-amber-200"
                >
                  Normal Sefer
                </button>
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  className="flex cursor-not-allowed items-center justify-center gap-1 rounded-lg border border-stone-800 bg-stone-900/70 py-2 text-xs font-semibold text-stone-500"
                  title="Dereceli modu yakında açılacak"
                >
                  <Lock className="h-3 w-3" /> Dereceli (Yakında)
                </button>
              </div>
            </div>

            <div>
              <span className="mb-1.5 block font-cinzel text-[11px] font-bold tracking-wider text-amber-300 uppercase">Kağan Sayısı</span>
              <div className="grid grid-cols-3 gap-1.5">
                {([3, 4, 5] as CapacityOption[]).map((cap) => (
                  <button
                    key={cap}
                    type="button"
                    onClick={() => setCapacity(cap)}
                    className={`press-feedback rounded-lg border py-2 font-cinzel text-xs font-bold ${
                      capacity === cap
                        ? "border-amber-400 bg-amber-950/60 text-amber-200"
                        : "border-stone-800 bg-stone-900 text-stone-400"
                    }`}
                  >
                    {cap} Kişi
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {[
              { pub: true, label: "Açık Lobi", Icon: Shield },
              { pub: false, label: "Özel Oda (Kodla)", Icon: Lock },
            ].map((opt) => (
              <button
                key={String(opt.pub)}
                type="button"
                onClick={() => setCreatePublic(opt.pub)}
                className={`press-feedback flex items-center justify-center gap-1.5 rounded-lg border py-2.5 text-xs font-semibold ${
                  createPublic === opt.pub
                    ? "border-amber-400 bg-amber-950/55 text-amber-200"
                    : "border-stone-800 bg-stone-900 text-stone-400"
                }`}
              >
                <opt.Icon className="h-3.5 w-3.5" /> {opt.label}
              </button>
            ))}
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-stone-800 bg-stone-900/60 px-3.5 py-2.5 text-xs text-stone-300">
            <input
              type="checkbox"
              checked={createFillAi}
              onChange={(e) => setCreateFillAi(e.target.checked)}
              className="h-4 w-4 rounded border-amber-600/60 bg-stone-900 text-amber-600 focus:ring-0"
            />
            <span>Boş koltukları Tengrî Yapay Zekası doldursun ({capacity} kişiye tamamla)</span>
          </label>

          <button
            type="button"
            disabled={!nameOk || connecting}
            onClick={() =>
              nameOk &&
              onCreateRoom({
                playerName,
                avatarId,
                fillWithAi: createFillAi,
                mode: createMode,
                isPublic: createPublic,
                maxPlayers: capacity,
                title: resolvedTitle,
              })
            }
            className="amber-gradient-btn press-feedback flex items-center justify-center gap-2 rounded-xl py-3 font-cinzel text-sm font-bold tracking-wider text-black shadow-lg disabled:cursor-not-allowed disabled:opacity-45 gold-glow-hover"
          >
            <Plus className="h-4 w-4" /> YENİ LOBİ KUR
          </button>
        </div>
      )}

      {pane === "code" && (
        <div className="mx-auto flex w-full max-w-md flex-col gap-3 py-4 text-center">
          <p className="text-xs text-stone-400">Arkadaşının paylaştığı 6 haneli oda kodunu girerek doğrudan masaya otur.</p>
          <input
            type="text"
            maxLength={8}
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
            placeholder="ÖRN: 52J984"
            className="w-full rounded-xl border border-amber-500/45 bg-stone-900 py-3 text-center font-cinzel text-lg font-extrabold tracking-[0.28em] text-amber-100 placeholder-stone-600 focus:border-amber-400 focus:outline-none"
          />
          <button
            type="button"
            disabled={!nameOk || joinCode.trim().length < 4 || connecting}
            onClick={() => nameOk && onJoinRoom(joinCode.trim(), playerName, avatarId)}
            className="amber-gradient-btn press-feedback rounded-xl py-3 font-cinzel text-sm font-bold tracking-wider text-black shadow-lg disabled:cursor-not-allowed disabled:opacity-45"
          >
            ODAYA KATIL
          </button>
        </div>
      )}
    </section>
  );
}
