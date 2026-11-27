// Short feedback sounds, made with the Web Audio API so no sound files are needed.
// Browsers only allow audio after a tap or key press; every caller runs from one, so this is safe.

let context = null;

function audio() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context ??= new AudioContext();
    if (context.state === 'suspended') context.resume();
    return context;
  } catch {
    return null;
  }
}

function tone(ctx, { frequency, endFrequency, start, duration, type = 'sine', volume = 0.18 }) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  if (endFrequency) osc.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

/** A bright two-note "ting-ting" for a right answer. */
export function playCorrect() {
  const ctx = audio();
  if (!ctx) return;
  const now = ctx.currentTime;
  tone(ctx, { frequency: 988, start: now, duration: 0.16, type: 'triangle' });
  tone(ctx, { frequency: 1319, start: now + 0.09, duration: 0.28, type: 'triangle' });
}

/** A soft falling "drop" for a wrong answer. */
export function playWrong() {
  const ctx = audio();
  if (!ctx) return;
  const now = ctx.currentTime;
  tone(ctx, { frequency: 330, endFrequency: 140, start: now, duration: 0.32, type: 'sine', volume: 0.22 });
}
