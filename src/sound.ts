// Web Audio API synthesizer for tactile board game sound effects
let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  try {
    if (!audioCtx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        audioCtx = new AudioCtx();
      }
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

/** Zar atma / yuvarlanma tıkırtısı efekti */
export function playDiceRoll(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const rattles = 5 + Math.floor(Math.random() * 4);

  for (let i = 0; i < rattles; i++) {
    const time = now + (i * 0.12) + (Math.random() * 0.04);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(180 + Math.random() * 120, time);
    osc.frequency.exponentialRampToValueAtTime(80, time + 0.06);

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(400 + Math.random() * 300, time);
    filter.Q.setValueAtTime(3, time);

    gain.gain.setValueAtTime(0.25 / (1 + i * 0.2), time);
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

  gain.gain.setValueAtTime(0.3, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.09);
}
