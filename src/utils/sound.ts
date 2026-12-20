let audioCtx: AudioContext | null = null;
let soundEnabled = true;

export function setSoundEnabled(enabled: boolean) {
  soundEnabled = enabled;
}

function getContext(): AudioContext | null {
  if (!soundEnabled || typeof window === 'undefined') return null;
  try {
    if (!audioCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      audioCtx = new Ctor();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function tone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delay = 0,
  freqEnd?: number
) {
  const ctx = getContext();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(gainPeak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  } catch {
    // Ignore audio errors silently
  }
}

export function playTap() {
  tone(520, 0.055, 'triangle', 0.05, 0, 620);
}

export function playSelect() {
  tone(460, 0.07, 'sine', 0.055, 0, 580);
}

export function playCorrect(combo = 1) {
  const boost = Math.min(combo - 1, 6) * 28;
  tone(523.25 + boost, 0.12, 'triangle', 0.09, 0);
  tone(659.25 + boost, 0.14, 'triangle', 0.09, 0.075);
  if (combo >= 3) {
    tone(783.99 + boost, 0.18, 'sine', 0.08, 0.15);
  }
}

export function playWrong() {
  tone(280, 0.14, 'sawtooth', 0.045, 0, 220);
  tone(215, 0.2, 'sawtooth', 0.04, 0.09, 175);
}

export function playVictory() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, idx) => {
    tone(n, idx === notes.length - 1 ? 0.38 : 0.14, 'triangle', 0.085, idx * 0.085);
  });
}

export function playBadge() {
  tone(698.46, 0.12, 'sine', 0.07, 0);
  tone(880, 0.12, 'sine', 0.07, 0.09);
  tone(1046.5, 0.26, 'triangle', 0.08, 0.18);
}
