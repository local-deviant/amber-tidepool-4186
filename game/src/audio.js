// Tiny WebAudio chimes, synthesised on the fly: no audio files, no network.
// Every call is safe before the first user gesture and when sound is off.

let ctx = null;
let enabled = true;

export function setSoundEnabled(on) {
  enabled = on;
}

export function soundEnabled() {
  return enabled;
}

function ensureContext() {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, start, dur, type = "sine", gain = 0.16) {
  const ac = ensureContext();
  if (!ac || !enabled) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const t0 = ac.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function playFound(streak = 1) {
  const base = 660 + Math.min(streak, 8) * 40;
  tone(base, 0, 0.22, "sine", 0.18);
  tone(base * 1.5, 0.09, 0.3, "sine", 0.15);
}

export function playWrong() {
  tone(196, 0, 0.2, "triangle", 0.14);
  tone(165, 0.1, 0.26, "triangle", 0.12);
}

export function playHint() {
  tone(880, 0, 0.16, "sine", 0.1);
  tone(1175, 0.12, 0.22, "sine", 0.09);
}

export function playClear() {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.4, "sine", 0.16));
}

export function playTimeUp() {
  [392, 330, 262].forEach((f, i) => tone(f, i * 0.18, 0.4, "triangle", 0.14));
}

export function playClick() {
  tone(740, 0, 0.07, "sine", 0.06);
}
