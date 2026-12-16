// Procedural WebAudio: soft marimba finds, a low thud for misses,
// a hint shimmer and a small fanfare. No audio files, no network.
let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type = 'sine', gain = 0.16) {
  const ac = ensure(); if (!ac || muted) return;
  const t0 = ac.currentTime + at;
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5, 1568, 1760];

export const sfx = {
  unlock() { ensure(); },
  click() { tone(740, 0, 0.09, 'triangle', 0.08); },
  found(streak) {
    const base = SCALE[Math.min(streak, SCALE.length - 1)];
    tone(base, 0, 0.34, 'sine', 0.2);
    tone(base * 2, 0.02, 0.22, 'sine', 0.07);
    tone(base * 1.5, 0.07, 0.3, 'triangle', 0.1);
  },
  miss() { tone(148, 0, 0.22, 'sine', 0.18); tone(110, 0.03, 0.26, 'triangle', 0.1); },
  hint() { [1318.5, 1568, 2093].forEach((f, i) => tone(f, i * 0.09, 0.3, 'sine', 0.07)); },
  tick() { tone(1180, 0, 0.06, 'square', 0.035); },
  win() { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, i * 0.11, 0.5, 'triangle', 0.14)); },
  lose() { [392, 349.23, 311.13, 261.63].forEach((f, i) => tone(f, i * 0.16, 0.42, 'sine', 0.12)); },
};
