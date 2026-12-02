// Web Audio API synthesizer: telifsiz bozkır savaş müziği + masa/zar efektleri

const AUDIO_PREFS_KEY = "urus_audio_prefs_v1";

export interface AudioPrefs {
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  muted: boolean;
}

const DEFAULT_PREFS: AudioPrefs = {
  musicVolume: 0.35,
  sfxVolume: 0.75,
  muted: false,
};

let prefsCache: AudioPrefs | null = null;
let audioCtx: AudioContext | null = null;
let musicMasterGain: GainNode | null = null;
let musicInterval: number | null = null;
let musicActiveWanted = false;
let musicStep = 0;

export function getAudioPrefs(): AudioPrefs {
  if (prefsCache) return prefsCache;
  try {
    const raw = localStorage.getItem(AUDIO_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AudioPrefs>;
      prefsCache = {
        musicVolume:
          typeof parsed.musicVolume === "number" ? Math.max(0, Math.min(1, parsed.musicVolume)) : DEFAULT_PREFS.musicVolume,
        sfxVolume:
          typeof parsed.sfxVolume === "number" ? Math.max(0, Math.min(1, parsed.sfxVolume)) : DEFAULT_PREFS.sfxVolume,
        muted: Boolean(parsed.muted),
      };
      return prefsCache;
    }
  } catch {
    // ignore storage errors
  }
  prefsCache = { ...DEFAULT_PREFS };
  return prefsCache;
}

function saveAudioPrefs(next: AudioPrefs): void {
  prefsCache = next;
  try {
    localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

function getEffectiveMusicVolume(): number {
  const p = getAudioPrefs();
  return p.muted ? 0 : p.musicVolume * 0.42;
}

function getEffectiveSfxVolume(): number {
  const p = getAudioPrefs();
  return p.muted ? 0 : p.sfxVolume;
}

function getAudioContext(createIfMissing = true): AudioContext | null {
  try {
    if (!audioCtx && createIfMissing) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        audioCtx = new AudioCtx();
      }
    }
    if (audioCtx && audioCtx.state === "suspended") {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function ensureMusicMaster(ctx: AudioContext): GainNode {
  if (!musicMasterGain) {
    musicMasterGain = ctx.createGain();
    musicMasterGain.gain.setValueAtTime(0, ctx.currentTime);
    musicMasterGain.connect(ctx.destination);
  }
  return musicMasterGain;
}

function syncMusicGain(): void {
  if (!audioCtx || !musicMasterGain) return;
  const target = musicActiveWanted ? getEffectiveMusicVolume() : 0;
  musicMasterGain.gain.setTargetAtTime(target, audioCtx.currentTime, 0.12);
}

export function setMusicVolume(volume: number): AudioPrefs {
  const cur = getAudioPrefs();
  const next: AudioPrefs = {
    ...cur,
    musicVolume: Math.max(0, Math.min(1, volume)),
    muted: volume > 0 && cur.muted ? false : cur.muted,
  };
  saveAudioPrefs(next);
  syncMusicGain();
  if (musicActiveWanted && !next.muted && next.musicVolume > 0 && musicInterval === null) {
    unlockAndStartMusicIfWanted();
  }
  return next;
}

export function setSfxVolume(volume: number): AudioPrefs {
  const cur = getAudioPrefs();
  const next: AudioPrefs = { ...cur, sfxVolume: Math.max(0, Math.min(1, volume)) };
  saveAudioPrefs(next);
  return next;
}

export function setAudioMuted(muted: boolean): AudioPrefs {
  const cur = getAudioPrefs();
  const next: AudioPrefs = { ...cur, muted };
  saveAudioPrefs(next);
  syncMusicGain();
  if (musicActiveWanted && !muted && next.musicVolume > 0 && musicInterval === null) {
    unlockAndStartMusicIfWanted();
  }
  return next;
}

// 16 adımlı bozkır savaş ezgisi (Re minör / Doryen bozkır pentatonik - %100 telifsiz Web Audio sentezi)
const MELODY_NOTES: Record<number, number> = {
  0: 146.83, // D3
  3: 220.0, // A3
  6: 174.61, // F3
  8: 196.0, // G3
  10: 220.0, // A3
  13: 261.63, // C4
  15: 174.61, // F3
};

function scheduleWarDrum(ctx: AudioContext, dest: GainNode, time: number, accent: boolean): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc.type = "sine";
  const startFreq = accent ? 94 : 138;
  const endFreq = accent ? 38 : 66;
  osc.frequency.setValueAtTime(startFreq, time);
  osc.frequency.exponentialRampToValueAtTime(endFreq, time + (accent ? 0.34 : 0.16));

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(accent ? 210 : 320, time);

  const peak = accent ? 0.62 : 0.24;
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(peak, time + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0008, time + (accent ? 0.42 : 0.2));

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  osc.start(time);
  osc.stop(time + 0.46);
}

function scheduleDrone(ctx: AudioContext, dest: GainNode, time: number, freq: number): void {
  const osc = ctx.createOscillator();
  const oscSub = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, time);
  oscSub.type = "sine";
  oscSub.frequency.setValueAtTime(freq * 1.498, time); // beșli armonik (Re-La dem)

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(360, time);

  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(0.18, time + 0.7);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 3.2);

  osc.connect(filter);
  oscSub.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  osc.start(time);
  oscSub.start(time);
  osc.stop(time + 3.3);
  oscSub.stop(time + 3.3);
}

function scheduleKopuzPluck(ctx: AudioContext, dest: GainNode, time: number, freq: number): void {
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, time);

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(920, time);
  filter.frequency.exponentialRampToValueAtTime(340, time + 0.75);

  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(0.22, time + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0008, time + 0.82);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  osc.start(time);
  osc.stop(time + 0.85);
}

function tickLobbyMusic(): void {
  if (!musicActiveWanted) return;
  const ctx = getAudioContext(false);
  if (!ctx || ctx.state !== "running") return;
  const prefs = getAudioPrefs();
  if (prefs.muted || prefs.musicVolume <= 0) return;

  const master = ensureMusicMaster(ctx);
  syncMusicGain();

  const step = musicStep % 16;
  const now = ctx.currentTime + 0.03;

  // Kös / savaş davulu vuruşları
  if (step === 0 || step === 6 || step === 8 || step === 12) {
    scheduleWarDrum(ctx, master, now, true);
  } else if (step === 4 || step === 10 || step === 14) {
    scheduleWarDrum(ctx, master, now, false);
  }

  // Bozkır dem sesi (Re2 / La2)
  if (step === 0) scheduleDrone(ctx, master, now, 73.42);
  if (step === 8) scheduleDrone(ctx, master, now, 65.41);

  // Kopuz / savaş kampı ezgisi
  const note = MELODY_NOTES[step];
  if (note) scheduleKopuzPluck(ctx, master, now, note);

  musicStep = (musicStep + 1) % 16;
}

export function unlockAndStartMusicIfWanted(): void {
  if (!musicActiveWanted) return;
  const ctx = getAudioContext(true);
  if (!ctx) return;
  if (ctx.state === "suspended") {
    void ctx.resume().then(() => {
      syncMusicGain();
      if (musicActiveWanted && musicInterval === null) {
        musicStep = 0;
        tickLobbyMusic();
        musicInterval = window.setInterval(tickLobbyMusic, 420);
      }
    });
    return;
  }
  syncMusicGain();
  if (musicInterval === null) {
    musicStep = 0;
    tickLobbyMusic();
    musicInterval = window.setInterval(tickLobbyMusic, 420);
  }
}

export function startLobbyMusic(): void {
  musicActiveWanted = true;
  unlockAndStartMusicIfWanted();
}

export function stopLobbyMusic(): void {
  musicActiveWanted = false;
  if (musicInterval !== null) {
    clearInterval(musicInterval);
    musicInterval = null;
  }
  if (audioCtx && musicMasterGain) {
    musicMasterGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.15);
  }
}

/** Zar atma / yuvarlanma tıkırtısı efekti */
export function playDiceRoll(): void {
  const vol = getEffectiveSfxVolume();
  if (vol <= 0) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const rattles = 5 + Math.floor(Math.random() * 4);

  for (let i = 0; i < rattles; i++) {
    const time = now + i * 0.12 + Math.random() * 0.04;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(180 + Math.random() * 120, time);
    osc.frequency.exponentialRampToValueAtTime(80, time + 0.06);

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(400 + Math.random() * 300, time);
    filter.Q.setValueAtTime(3, time);

    gain.gain.setValueAtTime((0.25 * vol) / (1 + i * 0.2), time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.07);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(time);
    osc.stop(time + 0.08);
  }
}

/** Piyon kare adım sesi (tok taş/tahta tıkırtısı) */
export function playStep(): void {
  const vol = getEffectiveSfxVolume();
  if (vol <= 0) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc.type = "sine";
  osc.frequency.setValueAtTime(260, now);
  osc.frequency.exponentialRampToValueAtTime(110, now + 0.07);

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(800, now);

  gain.gain.setValueAtTime(0.3 * vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.09);
}
