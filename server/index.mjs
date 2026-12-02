import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { WebSocketServer } from "ws";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, "..", "dist");
const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

const PORT = Number(process.env.PORT || 3001);
const DISCONNECT_GRACE_MS = 2 * 60 * 1000; // 2 dakika baglanti bekleme suresi
const EMPTY_STARTED_ROOM_TTL_MS = 15 * 60 * 1000; // Tum oyuncular cikarsa baslamis oda 15 dk saklanir
const FEEDBACK_TARGET_EMAIL = "urusmail9@gmail.com";
const FEEDBACK_LOG_PATH = path.join(__dirname, "feedback.jsonl");
const lastFeedbackByIp = new Map();

function readJsonBody(req, maxBytes = 8192) {
  return new Promise((resolve, reject) => {
    let raw = "";
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      raw += chunk.toString("utf8");
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}

async function relayFeedbackEmail({ senderName, category, message, contact }) {
  const cleanName = String(senderName || "İsimsiz Kağan").slice(0, 40);
  const cleanCat = String(category || "Genel").slice(0, 40);
  const cleanMsg = String(message || "").trim().slice(0, 1800);
  const cleanContact = String(contact || "").trim().slice(0, 80);

  try {
    fs.appendFileSync(
      FEEDBACK_LOG_PATH,
      `${JSON.stringify({ at: new Date().toISOString(), senderName: cleanName, category: cleanCat, contact: cleanContact, message: cleanMsg })}\n`,
    );
  } catch (err) {
    console.warn("[FEEDBACK] File log error:", err?.message || err);
  }
  console.info(`[FEEDBACK] ${cleanCat} | ${cleanName} (${cleanContact || "no-contact"}): ${cleanMsg}`);

  const subject = `[URUŞ Geri Bildirim - ${cleanCat}] ${cleanName}`;
  const fullBody = `Gönderen: ${cleanName}\nKategori: ${cleanCat}\nİletişim: ${cleanContact || "Belirtilmedi"}\nTarih: ${new Date().toISOString()}\n\nMesaj:\n${cleanMsg}`;

  if (process.env.RESEND_API_KEY) {
    try {
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM || "URUŞ <onboarding@resend.dev>",
          to: [FEEDBACK_TARGET_EMAIL],
          subject,
          text: fullBody,
        }),
      });
      if (r.ok) return { relayed: true, provider: "resend" };
    } catch (err) {
      console.warn("[FEEDBACK] Resend error:", err?.message || err);
    }
  }

  try {
    const r = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(FEEDBACK_TARGET_EMAIL)}`, {
      method: "POST",
      signal: AbortSignal.timeout(12000),
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Origin: "https://urustr.com",
        Referer: "https://urustr.com/",
        "User-Agent": "Mozilla/5.0 (compatible; UrusGame/1.0; +https://urustr.com)",
      },
      body: JSON.stringify({
        name: cleanName,
        email: cleanContact || FEEDBACK_TARGET_EMAIL,
        _subject: subject,
        category: cleanCat,
        message: fullBody,
        _captcha: "false",
      }),
    });
    const data = await r.json().catch(() => ({}));
    console.info("[FEEDBACK] FormSubmit result:", r.status, JSON.stringify(data));
    if (r.ok && (data.success === "true" || data.success === true)) {
      return { relayed: true, provider: "formsubmit" };
    }
    const msgLower = String(data?.message || "").toLowerCase();
    return {
      relayed: false,
      needsActivation: msgLower.includes("activate") || msgLower.includes("confirm"),
      providerMessage: String(data?.message || ""),
    };
  } catch (err) {
    console.warn("[FEEDBACK] FormSubmit error:", err?.message || err);
    return { relayed: false };
  }
}

const CHAR_MAP = {
  ç: "c",
  ğ: "g",
  ı: "i",
  i: "i",
  î: "i",
  ï: "i",
  ö: "o",
  ş: "s",
  ü: "u",
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "@": "a",
  "$": "s",
  "!": "i",
};

const BANNED_SUBSTRINGS = [
  "seks", "sex", "porno", "porn", "erotik", "erotic", "masturb", "orgazm", "orgasm",
  "orospu", "orosbu", "oruspu", "siktir", "sikis", "siker", "sikim", "yarrak", "yarak",
  "amcik", "amcig", "amini", "amq", "amk", "tassak", "tasak", "pezevenk", "pezewenk",
  "kahpe", "kaltak", "surtuk", "fahise", "kerhane", "gavat", "yavsak", "ibne", "ipne",
  "pust", "piclik", "gotveren", "gotluk", "memesi", "sakso", "oral", "anal", "fetis",
  "fetish", "hentai", "nude", "nudist", "fuck", "fuk", "shit", "bitch", "whore", "slut",
  "pussy", "dick", "cock", "penis", "vajina", "vagina", "clit", "boob", "tits", "titty",
  "milf", "dildo", "escort", "eskort", "jigolo", "cuck", "nigger", "nigga", "faggot",
];

const BANNED_EXACT_WORDS = [
  "am", "aq", "oc", "oç", "pic", "got", "sik", "dol", "meme", "pipi",
  "mal", "salak", "aptal", "gerizekali", "ass", "cum", "jizz", "thot", "hoe", "gay",
];

const DEFAULT_AI_NAMES = ["Börü Han", "Tomris Hatun", "Alp Er Tunga", "Bilge Kağan", "Mete Han"];
const AI_CANDIDATE_POOL = [
  { id: "boru-han", name: "Börü Han", dotColor: "#ef4444" },
  { id: "tomris-hatun", name: "Tomris Hatun", dotColor: "#10b981" },
  { id: "alp-er-tunga", name: "Alp Er Tunga", dotColor: "#a855f7" },
  { id: "bilge-kagan", name: "Bilge Kağan", dotColor: "#06b6d4" },
  { id: "mete-han", name: "Mete Han", dotColor: "#e11d48" },
  { id: "kursad", name: "Kürşad", dotColor: "#ef4444" },
  { id: "atilla-han", name: "Atilla Han", dotColor: "#ef4444" },
  { id: "timur-han", name: "Emir Timur", dotColor: "#ef4444" },
  { id: "sultan-alparslan", name: "Sultan Alparslan", dotColor: "#ef4444" },
  { id: "oruc-reis", name: "Oruç Reis", dotColor: "#ef4444" },
  { id: "deli-dumrul", name: "Deli Dumrul", dotColor: "#ef4444" },
  { id: "balamir-han", name: "Balamir Han", dotColor: "#f97316" },
  { id: "vezir-tonyukuk", name: "Vezir Tonyukuk", dotColor: "#a855f7" },
  { id: "nizamulmulk", name: "Nizamülmülk", dotColor: "#a855f7" },
  { id: "fatih-sultan-mehmed", name: "Fatih Sultan Mehmed", dotColor: "#a855f7" },
  { id: "yildirim-bayezid", name: "Yıldırım Bayezid", dotColor: "#a855f7" },
  { id: "piri-reis", name: "Piri Reis", dotColor: "#f59e0b" },
  { id: "tugrul-bey", name: "Tuğrul Bey", dotColor: "#f59e0b" },
  { id: "teoman-han", name: "Teoman Han", dotColor: "#f59e0b" },
  { id: "enver-pasa", name: "Enver Paşa", dotColor: "#f59e0b" },
  { id: "yavuz-sultan-selim", name: "Yavuz Sultan Selim", dotColor: "#f97316" },
  { id: "hukumdar-su", name: "Hükümdar Şu", dotColor: "#f97316" },
  { id: "gun-han", name: "Gün Han", dotColor: "#f97316" },
  { id: "caka-bey", name: "Çaka Bey", dotColor: "#9ca3af" },
  { id: "tarkan", name: "Tarkan", dotColor: "#9ca3af" },
  { id: "salur-kazan", name: "Salur Kazan", dotColor: "#9ca3af" },
  { id: "bumin-kagan", name: "Bumin Kağan", dotColor: "#9ca3af" },
  { id: "kanuni-sultan-suleyman", name: "Kanuni S. Süleyman", dotColor: "#e11d48" },
  { id: "alpamis", name: "Alpâmış Han", dotColor: "#e11d48" },
  { id: "bamsi-beyrek", name: "Bamsı Beyrek", dotColor: "#e11d48" },
  { id: "sultan-baybars", name: "Sultan Baybars", dotColor: "#06b6d4" },
  { id: "barbaros-hayreddin", name: "Barbaros Hayreddin", dotColor: "#06b6d4" },
  { id: "kilic-arslan", name: "II. Kılıç Arslan", dotColor: "#06b6d4" },
  { id: "osman-gazi", name: "Osman Gazi", dotColor: "#10b981" },
  { id: "mimar-sinan", name: "Mimar Sinan", dotColor: "#10b981" },
  { id: "seyit-onbasi", name: "Seyit Onbaşı", dotColor: "#10b981" },
];

function assignRoomAiPresets(room, forceReshuffle = false) {
  const takenNames = new Set(
    room.seats
      .filter((s) => (s.ws || s.token) && s.name)
      .map((s) => String(s.name).trim().toLowerCase()),
  );
  const pool = [...AI_CANDIDATE_POOL].sort(() => Math.random() - 0.5);
  const usedIds = new Set();
  const keptSeats = new Set();
  if (!forceReshuffle) {
    for (const s of room.seats) {
      if (!s.ws && !s.token && s.aiPreset && !usedIds.has(s.aiPreset.id) && !takenNames.has(s.aiPreset.name.toLowerCase())) {
        usedIds.add(s.aiPreset.id);
        takenNames.add(s.aiPreset.name.toLowerCase());
        keptSeats.add(s.seat);
      }
    }
  }
  for (const s of room.seats) {
    if (s.ws || s.token) continue;
    if (keptSeats.has(s.seat)) continue;
    const pick =
      pool.find((c) => !usedIds.has(c.id) && !takenNames.has(c.name.toLowerCase())) ??
      pool.find((c) => !usedIds.has(c.id)) ??
      pool[s.seat % pool.length];
    s.aiPreset = pick;
    usedIds.add(pick.id);
    takenNames.add(pick.name.toLowerCase());
  }
}

function normalizeForProfanity(raw, collapseRepeats) {
  const lowered = String(raw).toLocaleLowerCase("tr-TR");
  let mapped = "";
  for (const ch of lowered) mapped += CHAR_MAP[ch] ?? ch;
  const lettersOnly = mapped.replace(/[^a-z]/g, "");
  return collapseRepeats ? lettersOnly.replace(/(.)\1+/g, "$1") : lettersOnly;
}

function tokenizeWords(raw) {
  const lowered = String(raw).toLocaleLowerCase("tr-TR");
  let mapped = "";
  for (const ch of lowered) mapped += CHAR_MAP[ch] ?? ch;
  return mapped.split(/[^a-z]+/).map((w) => w.trim()).filter(Boolean);
}

function validatePlayerName(rawName) {
  const cleaned = String(rawName ?? "").trim().replace(/\s+/g, " ");
  if (cleaned.length < 2) return { ok: false, error: "İsim en az 2 karakter olmalıdır." };
  if (cleaned.length > 18) return { ok: false, error: "İsim en fazla 18 karakter olabilir." };
  if (!/^[a-zA-ZçğıöşüÇĞİÖŞÜ0-9 _-]+$/.test(cleaned)) {
    return { ok: false, error: "İsimde yalnızca harf, rakam, boşluk, '-' veya '_' kullanılabilir." };
  }
  const compact = normalizeForProfanity(cleaned, false);
  const collapsed = normalizeForProfanity(cleaned, true);
  for (const bad of BANNED_SUBSTRINGS) {
    if (compact.includes(bad) || collapsed.includes(bad)) {
      return { ok: false, error: "Uygunsuz, argo veya cinsel içerikli isimler kullanılamaz." };
    }
  }
  const words = tokenizeWords(cleaned);
  for (const w of words) {
    const wc = w.replace(/(.)\1+/g, "$1");
    if (BANNED_EXACT_WORDS.includes(w) || BANNED_EXACT_WORDS.includes(wc)) {
      return { ok: false, error: "Uygunsuz veya argo ifadeler isim olarak kullanılamaz." };
    }
  }
  if (words.length >= 2 && words.every((w) => w.length <= 2)) {
    const joined = words.join("");
    if (BANNED_EXACT_WORDS.includes(joined) || BANNED_SUBSTRINGS.some((b) => joined.includes(b))) {
      return { ok: false, error: "Uygunsuz veya argo ifadeler isim olarak kullanılamaz." };
    }
  }
  return { ok: true, name: cleaned };
}

function validateRoomTitle(rawTitle, hostName) {
  const fallback = `${hostName}'ın Zafer Seferi`;
  const cleaned = String(rawTitle ?? "").trim().replace(/\s+/g, " ").slice(0, 38);
  if (cleaned.length < 2) return fallback;
  const compact = normalizeForProfanity(cleaned, false);
  const collapsed = normalizeForProfanity(cleaned, true);
  for (const bad of BANNED_SUBSTRINGS) {
    if (compact.includes(bad) || collapsed.includes(bad)) return fallback;
  }
  const words = tokenizeWords(cleaned);
  for (const w of words) {
    const wc = w.replace(/(.)\1+/g, "$1");
    if (BANNED_EXACT_WORDS.includes(w) || BANNED_EXACT_WORDS.includes(wc)) return fallback;
  }
  return cleaned;
}

/** @type {Map<string, any>} */
const rooms = new Map();

function makeRoomCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) code += alphabet[Math.floor(Math.random() * alphabet.length)];
  return rooms.has(code) ? makeRoomCode() : code;
}

function sendJson(ws, payload) {
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(payload));
  }
}

function publicRoomState(room) {
  return {
    type: "ROOM_STATE",
    room: {
      code: room.code,
      title: room.title,
      hostSeat: room.hostSeat,
      mode: room.mode,
      isPublic: room.isPublic,
      fillWithAi: room.fillWithAi,
      maxPlayers: room.maxPlayers,
      started: room.started,
      seats: room.seats.slice(0, room.maxPlayers).map((s) => {
        const occupied = Boolean(s.ws) || Boolean(s.token);
        return {
          seat: s.seat,
          name: s.name,
          avatarId: s.avatarId,
          aiName: !occupied && room.fillWithAi ? s.aiPreset?.name : undefined,
          aiAvatarId: !occupied && room.fillWithAi ? s.aiPreset?.id : undefined,
          aiProfileId: !occupied && room.fillWithAi ? s.aiPreset?.id : undefined,
          aiDotColor: !occupied && room.fillWithAi ? s.aiPreset?.dotColor : undefined,
          occupied,
          online: Boolean(s.ws),
        };
      }),
    },
  };
}

function listPublicLobbies() {
  const list = [];
  for (const room of rooms.values()) {
    if (!room.isPublic) continue;
    const roomSeats = room.seats.slice(0, room.maxPlayers);
    const occupiedSeats = roomSeats.filter((s) => Boolean(s.ws) || Boolean(s.token));
    const onlineHumans = roomSeats.filter((s) => Boolean(s.ws)).length;
    if (occupiedSeats.length === 0) continue;
    if (!room.started && occupiedSeats.length >= room.maxPlayers) continue;
    if (room.started && onlineHumans === 0) continue;
    const hostSeatObj = roomSeats.find((s) => s.seat === room.hostSeat) ?? occupiedSeats[0];
    list.push({
      code: room.code,
      title: room.title,
      hostName: hostSeatObj?.name || "Kağan",
      mode: room.mode,
      isPublic: room.isPublic,
      fillWithAi: room.fillWithAi,
      playerCount: occupiedSeats.length,
      maxPlayers: room.maxPlayers,
      started: Boolean(room.started),
      spectatorCount: room.spectators ? room.spectators.size : 0,
      createdAt: room.createdAt,
    });
  }
  return list.sort((a, b) => Number(Boolean(a.started)) - Number(Boolean(b.started)) || b.createdAt - a.createdAt);
}

function broadcastRoomList() {
  if (!wss) return;
  const payload = JSON.stringify({ type: "ROOM_LIST", rooms: listPublicLobbies() });
  for (const client of wss.clients) {
    if (client.readyState !== 1) continue;
    if (client.roomCode) {
      const r = rooms.get(client.roomCode);
      if (r?.started) continue;
    }
    client.send(payload);
  }
}

function broadcastRoom(room) {
  const msg = publicRoomState(room);
  for (const s of room.seats) {
    if (s.ws) sendJson(s.ws, msg);
  }
  broadcastRoomList();
}

function broadcastToRoom(room, payload) {
  for (const s of room.seats) {
    if (s.ws) sendJson(s.ws, payload);
  }
}

function maskSnapshotForSeat(state, targetSeat) {
  if (!state) return null;
  const modal = state.modal;
  const openDefHand =
    modal?.kind === "duel" && modal.cfg?.openDefHand && modal.cfg?.atk === targetSeat
      ? modal.cfg.def
      : null;
  const openYikilanAtk = modal?.kind === "yikilanKibirPick" && modal.def === targetSeat ? modal.atk : null;
  const revealedBayanay = modal?.kind === "bayanayPick" && modal.atk === targetSeat
    ? { def: modal.def, indices: new Set(modal.revealedIndices || []) }
    : null;
  const mergenTarget = modal?.kind === "mergenPick" && modal.caster === targetSeat
    ? { target: modal.target, cardIdx: modal.cardIdx }
    : null;

  return {
    ...state,
    players: state.players.map((p) => {
      if (p.id === targetSeat || p.id === openDefHand || p.id === openYikilanAtk) return p;
      return {
        ...p,
        hand: p.hand.map((cid, idx) => {
          if (revealedBayanay && revealedBayanay.def === p.id && revealedBayanay.indices.has(idx)) {
            return cid;
          }
          if (mergenTarget && mergenTarget.target === p.id && mergenTarget.cardIdx === idx) {
            return cid;
          }
          return "__hidden__";
        }),
      };
    }),
  };
}

function clearSeatTimers(seatObj) {
  if (seatObj.disconnectTimer) {
    clearTimeout(seatObj.disconnectTimer);
    seatObj.disconnectTimer = null;
  }
}

function clearRoomTimers(room) {
  if (room.emptyCleanupTimer) {
    clearTimeout(room.emptyCleanupTimer);
    room.emptyCleanupTimer = null;
  }
}

function leaveSpectating(ws, broadcast = true) {
  const code = ws.spectatingCode;
  if (!code) return;
  ws.spectatingCode = null;
  const room = rooms.get(code);
  if (room?.spectators) {
    room.spectators.delete(ws);
    if (broadcast) broadcastRoomList();
  }
}

function closeRoomAndNotifySpectators(room) {
  if (!room?.spectators) return;
  for (const specWs of room.spectators) {
    specWs.spectatingCode = null;
    sendJson(specWs, { type: "ROOM_CLOSED" });
  }
  room.spectators.clear();
}

/** Acikca "Odadan Ayril" basildiginda koltugu bosaltir. */
function leaveCurrentRoomExplicit(ws) {
  leaveSpectating(ws, false);
  const code = ws.roomCode;
  if (!code) return;
  const room = rooms.get(code);
  ws.roomCode = null;
  ws.seat = null;
  if (!room) return;

  const seatObj = room.seats.find((s) => s.ws === ws);
  if (!seatObj) return;

  clearSeatTimers(seatObj);
  seatObj.ws = null;
  seatObj.token = null;

  if (!room.started) {
    seatObj.name = null;
  } else {
    seatObj.isAiControlled = true;
  }

  const activeSockets = room.seats.filter((s) => s.ws);
  if (activeSockets.length === 0) {
    for (const s of room.seats) clearSeatTimers(s);
    clearRoomTimers(room);
    closeRoomAndNotifySpectators(room);
    rooms.delete(code);
    broadcastRoomList();
    return;
  }

  if (seatObj.seat === room.hostSeat) {
    room.hostSeat = activeSockets[0].seat;
    for (const s of activeSockets) {
      sendJson(s.ws, {
        type: "HOST_CHANGED",
        newHostSeat: room.hostSeat,
        message: "Oda kurucusu ayrıldı.",
      });
    }
  }

  if (room.started) {
    const hostSeatObj = room.seats.find((s) => s.seat === room.hostSeat);
    if (hostSeatObj?.ws) {
      sendJson(hostSeatObj.ws, {
        type: "SEAT_AI_TAKEOVER",
        seat: seatObj.seat,
        isAi: true,
        reason: "left",
      });
    }
  }

  broadcastRoom(room);
}

/** Telefondan ana ekrana donme / baglanti kopmasinda 2 dk bekleme suresi baslatir. */
function handleSocketDisconnect(ws) {
  const code = ws.roomCode;
  if (!code) return;
  const room = rooms.get(code);
  ws.roomCode = null;
  ws.seat = null;
  if (!room) return;

  const seatObj = room.seats.find((s) => s.ws === ws);
  if (!seatObj) return;

  seatObj.ws = null;
  clearSeatTimers(seatObj);

  if (!room.started) {
    // Lobideyken de 2 dakika yerini koru (WhatsApp'a kod atip donerken oda silinmesin)
    seatObj.disconnectTimer = setTimeout(() => {
      seatObj.disconnectTimer = null;
      if (seatObj.ws) return;
      seatObj.token = null;
      seatObj.name = null;
      const alive = room.seats.filter((s) => s.ws || s.token);
      if (alive.length === 0) {
        clearRoomTimers(room);
        rooms.delete(code);
        broadcastRoomList();
        return;
      }
      if (seatObj.seat === room.hostSeat) {
        const nextHost = room.seats.find((s) => s.ws) ?? alive[0];
        room.hostSeat = nextHost.seat;
      }
      broadcastRoom(room);
    }, DISCONNECT_GRACE_MS);
    broadcastRoom(room);
    return;
  }

  // Baslamis oyunda: 2 dakika boyunca YZ devralmadan oyuncunun donmesini bekle
  const hostSeatObj = room.seats.find((s) => s.seat === room.hostSeat);
  if (hostSeatObj?.ws && seatObj.seat !== room.hostSeat) {
    sendJson(hostSeatObj.ws, {
      type: "SEAT_CONNECTION_STATUS",
      seat: seatObj.seat,
      online: false,
      name: seatObj.name,
    });
  }

  seatObj.disconnectTimer = setTimeout(() => {
    seatObj.disconnectTimer = null;
    if (seatObj.ws) return;
    seatObj.isAiControlled = true;
    const curHost = room.seats.find((s) => s.seat === room.hostSeat);
    if (curHost?.ws) {
      sendJson(curHost.ws, {
        type: "SEAT_AI_TAKEOVER",
        seat: seatObj.seat,
        isAi: true,
        reason: "timeout_2m",
      });
    }
    broadcastRoom(room);
  }, DISCONNECT_GRACE_MS);

  const onlineNow = room.seats.filter((s) => s.ws);
  if (onlineNow.length === 0) {
    clearRoomTimers(room);
    room.emptyCleanupTimer = setTimeout(() => {
      const r = rooms.get(code);
      if (r && r.seats.every((s) => !s.ws)) {
        for (const s of r.seats) clearSeatTimers(s);
        rooms.delete(code);
      }
    }, EMPTY_STARTED_ROOM_TTL_MS);
  }

  broadcastRoom(room);
}

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  const reqUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  const pathname = reqUrl.pathname;

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  if (pathname === "/health") {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ ok: true, rooms: rooms.size, publicLobbies: listPublicLobbies().length }));
    return;
  }

  if (pathname === "/api/lobbies") {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ ok: true, rooms: listPublicLobbies() }));
    return;
  }

  if (pathname === "/api/feedback" && req.method === "POST") {
    const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown").split(",")[0].trim();
    const now = Date.now();
    if (now - (lastFeedbackByIp.get(ip) || 0) < 10_000) {
      res.writeHead(429, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: false, error: "Lütfen birkaç saniye bekleyip tekrar gönderin." }));
      return;
    }
    try {
      const body = await readJsonBody(req);
      const msg = String(body?.message || "").trim();
      if (msg.length < 5) {
        res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: false, error: "Lütfen en az 5 karakter mesaj yazın." }));
        return;
      }
      lastFeedbackByIp.set(ip, now);
      // Hızlı yanıt ver (dış SMTP/FormSubmit gecikmesi arayüzü kilitlemesin)
      const relayPromise = relayFeedbackEmail({
        senderName: body?.senderName,
        category: body?.category,
        message: msg,
        contact: body?.contact,
      });
      const fastResult = await Promise.race([
        relayPromise,
        new Promise((resolve) => setTimeout(() => resolve({ pending: true }), 1800)),
      ]);
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: true, ...fastResult }));
    } catch {
      res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: false, error: "Geçersiz geri bildirim verisi." }));
    }
    return;
  }

  if (fs.existsSync(DIST_DIR)) {
    const cleanPath = decodeURIComponent(pathname).replace(/^\/+/, "");
    let filePath = path.resolve(DIST_DIR, cleanPath || "index.html");
    if (!filePath.startsWith(DIST_DIR)) {
      res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Forbidden");
      return;
    }
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, "index.html");
    }
    if (!fs.existsSync(filePath) && !pathname.startsWith("/assets/")) {
      filePath = path.join(DIST_DIR, "index.html");
    }
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const ext = path.extname(filePath).toLowerCase();
      const mime = MIME_TYPES[ext] || "application/octet-stream";
      const isIndex = path.basename(filePath) === "index.html";
      res.writeHead(200, {
        "Content-Type": mime,
        "Cache-Control": isIndex ? "no-cache" : "public, max-age=31536000, immutable",
      });
      fs.createReadStream(filePath).pipe(res);
      return;
    }
  }

  res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("URUŞ Oyun Sunucusu aktif (dist derlenmemişse npm run build çalıştırın).");
});

const wss = new WebSocketServer({ server, path: "/ws" });

function createRoomForSocket(ws, playerName, options = {}) {
  const code = makeRoomCode();
  const hostToken = randomUUID();
  const mode = options.mode === "ranked" ? "ranked" : "normal";
  const isPublic = options.isPublic !== false;
  const maxPlayers = [3, 4, 5].includes(Number(options.maxPlayers)) ? Number(options.maxPlayers) : 4;
  const fillWithAi = mode === "ranked" ? Boolean(options.fillWithAi === true) : options.fillWithAi !== false;
  const title = validateRoomTitle(options.title, playerName);
  const hostAvatarId = typeof options.avatarId === "string" ? options.avatarId : undefined;
  const seats = [0, 1, 2, 3, 4].map((seat) => ({
    seat,
    name: seat === 0 ? playerName : null,
    avatarId: seat === 0 ? hostAvatarId : undefined,
    ws: seat === 0 ? ws : null,
    token: seat === 0 ? hostToken : null,
    isAiControlled: false,
    disconnectTimer: null,
  }));
  const room = {
    code,
    title,
    hostSeat: 0,
    mode,
    isPublic,
    fillWithAi,
    maxPlayers,
    createdAt: Date.now(),
    started: false,
    roster: null,
    lastSnapshot: null,
    lastDeck: null,
    emptyCleanupTimer: null,
    spectators: new Set(),
    seats,
  };
  rooms.set(code, room);
  assignRoomAiPresets(room, true);
  ws.roomCode = code;
  ws.seat = 0;

  sendJson(ws, { type: "JOINED", code, seat: 0, isHost: true, token: hostToken });
  broadcastRoom(room);
}

function joinRoomForSocket(ws, room, playerName, avatarId) {
  if (!room) {
    sendJson(ws, { type: "ERROR", error: "Oda bulunamadı. Kodu kontrol et." });
    return false;
  }
  if (room.started) {
    sendJson(ws, { type: "ERROR", error: "Bu odadaki sefer çoktan başlamış." });
    return false;
  }
  const freeSeat = room.seats.find((s) => s.seat < room.maxPlayers && !s.ws && !s.token);
  if (!freeSeat) {
    sendJson(ws, { type: "ERROR", error: `Oda dolu (${room.maxPlayers}/${room.maxPlayers}).` });
    return false;
  }
  const duplicate = room.seats.some(
    (s) => (s.ws || s.token) && s.name && s.name.toLocaleLowerCase("tr-TR") === playerName.toLocaleLowerCase("tr-TR"),
  );
  if (duplicate) {
    sendJson(ws, { type: "ERROR", error: "Bu isim odada zaten kullanılıyor, başka bir isim seç." });
    return false;
  }

  const guestToken = randomUUID();
  freeSeat.ws = ws;
  freeSeat.name = playerName;
  freeSeat.avatarId = typeof avatarId === "string" ? avatarId : undefined;
  freeSeat.token = guestToken;
  assignRoomAiPresets(room, false);
  ws.roomCode = room.code;
  ws.seat = freeSeat.seat;

  sendJson(ws, { type: "JOINED", code: room.code, seat: freeSeat.seat, isHost: false, token: guestToken });
  broadcastRoom(room);
  return true;
}

wss.on("connection", (ws) => {
  ws.roomCode = null;
  ws.seat = null;
  ws.spectatingCode = null;
  sendJson(ws, { type: "ROOM_LIST", rooms: listPublicLobbies() });

  ws.on("message", (raw) => {
    let data;
    try {
      data = JSON.parse(String(raw));
    } catch {
      return;
    }

    if (data.type === "PING") {
      sendJson(ws, { type: "PONG" });
      return;
    }

    if (data.type === "LIST_ROOMS") {
      sendJson(ws, { type: "ROOM_LIST", rooms: listPublicLobbies() });
      return;
    }

    if (data.type === "CREATE_ROOM") {
      leaveCurrentRoomExplicit(ws);
      const check = validatePlayerName(data.name);
      if (!check.ok) {
        sendJson(ws, { type: "ERROR", error: check.error });
        return;
      }
      createRoomForSocket(ws, check.name, {
        mode: data.mode,
        isPublic: data.isPublic,
        fillWithAi: data.fillWithAi,
        maxPlayers: data.maxPlayers,
        title: data.title,
        avatarId: data.avatarId,
      });
      return;
    }

    if (data.type === "QUICK_MATCH") {
      leaveCurrentRoomExplicit(ws);
      const check = validatePlayerName(data.name);
      if (!check.ok) {
        sendJson(ws, { type: "ERROR", error: check.error });
        return;
      }
      const wantedMode = data.mode === "ranked" ? "ranked" : "normal";
      const candidates = Array.from(rooms.values())
        .filter(
          (r) =>
            !r.started &&
            r.isPublic &&
            r.mode === wantedMode &&
            r.seats.some((s) => s.seat < r.maxPlayers && !s.ws && !s.token),
        )
        .sort((a, b) => a.createdAt - b.createdAt);
      for (const cand of candidates) {
        const dup = cand.seats.some(
          (s) => (s.ws || s.token) && s.name && s.name.toLocaleLowerCase("tr-TR") === check.name.toLocaleLowerCase("tr-TR"),
        );
        if (!dup && joinRoomForSocket(ws, cand, check.name, data.avatarId)) {
          return;
        }
      }
      createRoomForSocket(ws, check.name, {
        mode: wantedMode,
        isPublic: true,
        fillWithAi: wantedMode === "ranked" ? false : data.fillWithAi !== false,
        maxPlayers: data.maxPlayers ?? 4,
        title: data.title,
        avatarId: data.avatarId,
      });
      return;
    }

    if (data.type === "JOIN_ROOM") {
      leaveCurrentRoomExplicit(ws);
      const check = validatePlayerName(data.name);
      if (!check.ok) {
        sendJson(ws, { type: "ERROR", error: check.error });
        return;
      }
      const code = String(data.code ?? "").trim().toUpperCase();
      joinRoomForSocket(ws, rooms.get(code), check.name, data.avatarId);
      return;
    }

    if (data.type === "REJOIN_ROOM") {
      const code = String(data.code ?? "").trim().toUpperCase();
      const token = String(data.token ?? "").trim();
      const room = rooms.get(code);
      if (!room || !token) {
        sendJson(ws, { type: "SESSION_EXPIRED" });
        return;
      }
      const seatObj = room.seats.find((s) => s.token && s.token === token);
      if (!seatObj) {
        sendJson(ws, { type: "SESSION_EXPIRED" });
        return;
      }

      clearSeatTimers(seatObj);
      clearRoomTimers(room);
      seatObj.ws = ws;
      ws.roomCode = code;
      ws.seat = seatObj.seat;

      const wasAi = seatObj.isAiControlled;
      seatObj.isAiControlled = false;
      const isHost = seatObj.seat === room.hostSeat;

      if (room.started && !isHost) {
        const hostObj = room.seats.find((s) => s.seat === room.hostSeat);
        if (hostObj?.ws) {
          if (wasAi) {
            sendJson(hostObj.ws, {
              type: "SEAT_AI_TAKEOVER",
              seat: seatObj.seat,
              isAi: false,
              reason: "rejoined",
            });
          } else {
            sendJson(hostObj.ws, {
              type: "SEAT_CONNECTION_STATUS",
              seat: seatObj.seat,
              online: true,
              name: seatObj.name,
            });
          }
          sendJson(hostObj.ws, { type: "NEED_SNAPSHOT", targetSeat: seatObj.seat });
        }
      }

      sendJson(ws, {
        type: "REJOINED",
        code,
        seat: seatObj.seat,
        isHost,
        token,
        started: room.started,
        roster: room.roster,
        room: publicRoomState(room).room,
        state: isHost ? room.lastSnapshot : maskSnapshotForSeat(room.lastSnapshot, seatObj.seat),
        hostDeck: isHost ? room.lastDeck : null,
      });
      broadcastRoom(room);
      return;
    }

    if (data.type === "TOGGLE_AI_FILL") {
      const room = rooms.get(ws.roomCode);
      if (!room || ws.seat !== room.hostSeat || room.started) return;
      room.fillWithAi = Boolean(data.fillWithAi);
      broadcastRoom(room);
      return;
    }

    if (data.type === "SHUFFLE_AI") {
      const room = rooms.get(ws.roomCode);
      if (!room || ws.seat !== room.hostSeat || room.started) return;
      assignRoomAiPresets(room, true);
      broadcastRoom(room);
      return;
    }

    if (data.type === "START_GAME") {
      const room = rooms.get(ws.roomCode);
      if (!room || ws.seat !== room.hostSeat) return;

      const humanCount = room.seats.filter((s) => s.seat < room.maxPlayers && Boolean(s.ws || s.token)).length;
      if (!room.fillWithAi && humanCount < 2) {
        sendJson(ws, { type: "ERROR", error: "Yapay zeka kapalıyken en az 2 oyuncu gerekir." });
        return;
      }

      room.started = true;
      assignRoomAiPresets(room, false);
      const roster = room.seats.map((s) => {
        const inRoom = s.seat < room.maxPlayers;
        const isHuman = inRoom && Boolean(s.ws || s.token);
        const shouldFillAi = inRoom && !isHuman && room.fillWithAi;
        const aiPick = shouldFillAi ? s.aiPreset : null;
        return {
          seat: s.seat,
          name: isHuman && s.name ? s.name : (aiPick?.name ?? DEFAULT_AI_NAMES[s.seat] ?? `Kağan ${s.seat + 1}`),
          avatarId: isHuman ? s.avatarId : aiPick?.id,
          aiProfileId: aiPick?.id,
          isAi: shouldFillAi,
          active: isHuman || shouldFillAi,
        };
      });
      room.roster = roster;

      broadcastRoom(room);
      broadcastToRoom(room, {
        type: "GAME_STARTED",
        hostSeat: room.hostSeat,
        mode: room.mode,
        roster,
      });
      return;
    }

    if (data.type === "SNAPSHOT") {
      const room = rooms.get(ws.roomCode);
      if (!room || ws.seat !== room.hostSeat || !data.state) return;
      room.lastSnapshot = data.state;
      if (Array.isArray(data.deck)) room.lastDeck = data.deck;
      for (const s of room.seats) {
        if (s.ws && s.seat !== room.hostSeat) {
          sendJson(s.ws, {
            type: "SNAPSHOT",
            state: maskSnapshotForSeat(data.state, s.seat),
          });
        }
      }
      if (room.spectators?.size) {
        const specState = maskSnapshotForSeat(data.state, -1);
        for (const specWs of room.spectators) {
          sendJson(specWs, {
            type: "SNAPSHOT",
            state: specState,
          });
        }
      }
      return;
    }

    if (data.type === "SPECTATE_ROOM") {
      leaveCurrentRoomExplicit(ws);
      const code = String(data.code ?? "").trim().toUpperCase();
      const room = rooms.get(code);
      if (!room || !room.started || !room.isPublic) {
        sendJson(ws, { type: "ERROR", error: "İzlenebilir aktif maç bulunamadı." });
        return;
      }
      room.spectators.add(ws);
      ws.spectatingCode = room.code;
      sendJson(ws, {
        type: "SPECTATED",
        code: room.code,
        room: publicRoomState(room).room,
        roster: room.roster,
        state: maskSnapshotForSeat(room.lastSnapshot, -1),
      });
      broadcastRoomList();
      return;
    }

    if (data.type === "LEAVE_SPECTATE") {
      leaveSpectating(ws, true);
      return;
    }

    if (data.type === "RECLAIM_SEAT") {
      const room = rooms.get(ws.roomCode);
      if (!room || ws.seat === null) return;
      const seatObj = room.seats.find((s) => s.seat === ws.seat);
      if (seatObj) seatObj.isAiControlled = false;
      const hostObj = room.seats.find((s) => s.seat === room.hostSeat);
      if (hostObj?.ws) {
        sendJson(hostObj.ws, {
          type: "SEAT_AI_TAKEOVER",
          seat: ws.seat,
          isAi: false,
          reason: "reclaimed",
        });
      }
      return;
    }

    if (data.type === "GAME_ACT") {
      const room = rooms.get(ws.roomCode);
      if (!room || ws.seat === null) return;
      const hostSeatObj = room.seats.find((s) => s.seat === room.hostSeat);
      if (hostSeatObj?.ws) {
        sendJson(hostSeatObj.ws, {
          type: "GAME_ACT",
          fromSeat: ws.seat,
          key: String(data.key ?? ""),
        });
      }
      return;
    }

    if (data.type === "LEAVE_ROOM") {
      leaveCurrentRoomExplicit(ws);
    }
  });

  ws.on("close", () => {
    leaveSpectating(ws, true);
    handleSocketDisconnect(ws);
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`URUS Multiplayer Server listening on http://0.0.0.0:${PORT} (ws path /ws)`);
});
