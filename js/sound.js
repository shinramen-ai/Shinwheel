// Tiny Web Audio sound effects. The AudioContext is created on the first tap (iOS requires a gesture).
const MUTE_KEY = 'wheelspinner.muted';
let ctx = null;
let muted = false;
try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch {}

export const isMuted = () => muted;
export function setMuted(m) {
  muted = !!m;
  try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch {}
}

export function unlock() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!ctx && AC) ctx = new AC();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  } catch { ctx = null; }
}

function blip(freq, start, dur, vol, type = 'sine') {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(vol, start);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(ctx.destination);
  o.start(start);
  o.stop(start + dur + 0.02);
}

export function tick() {
  if (muted || !ctx) return;
  try { blip(1700, ctx.currentTime, 0.035, 0.18, 'triangle'); } catch {}
}

export function chime() {
  if (muted || !ctx) return;
  try {
    const t = ctx.currentTime;
    [1046.5, 1318.5, 1568].forEach((f, i) => blip(f, t + i * 0.09, 0.5, 0.16));
  } catch {}
}
