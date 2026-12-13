// audio.js — every sound synthesised with WebAudio: cast whoosh, splash,
// bite plip, reel clicks, tension creak, catch fanfare, coin chime, and a
// gentle water-lap ambience. No audio files, no network.
let ctx = null, master = null, muted = false;
export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    ambience();
  } catch { /* silent is fine */ }
}
export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; }
function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol, filterFreq, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filterFreq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(master); src.start(t);
}
function ambience() { // slow filtered noise = lapping water, loops forever
  const len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = 0.035;
  const lfo = ctx.createOscillator(), lg = ctx.createGain();
  lfo.frequency.value = 0.14; lg.gain.value = 0.02;
  lfo.connect(lg).connect(g.gain);
  src.connect(f).connect(g).connect(master); src.start(); lfo.start();
}
export const sfx = {
  cast: () => noise(0.35, 0.16, 1800),
  splash: () => { noise(0.3, 0.25, 900); tone(320, 0.18, 'sine', 0.08, 140); },
  plip: () => tone(880, 0.12, 'sine', 0.16, 1320),
  bite: () => { tone(1180, 0.1, 'square', 0.1); tone(1560, 0.14, 'square', 0.1, null, 0.09); },
  hook: () => tone(520, 0.16, 'triangle', 0.2, 980),
  reel: () => tone(2100, 0.03, 'square', 0.03),
  creak: () => tone(140, 0.22, 'sawtooth', 0.05, 90),
  snap: () => { noise(0.12, 0.3, 3000); tone(900, 0.2, 'sawtooth', 0.12, 200); },
  coin: () => { tone(1320, 0.09, 'square', 0.08); tone(1760, 0.16, 'square', 0.08, null, 0.07); },
  catchFanfare: (legendary) => {
    const notes = legendary ? [523, 659, 784, 1046, 1318] : [523, 659, 784];
    notes.forEach((n, i) => tone(n, 0.32, 'triangle', 0.18, null, i * 0.11));
    if (legendary) noise(0.6, 0.1, 4000, 0.2);
  },
  win: () => [392, 523, 659, 784, 1046].forEach((n, i) => tone(n, 0.45, 'triangle', 0.18, null, i * 0.14)),
  click: () => tone(700, 0.05, 'triangle', 0.08),
};
