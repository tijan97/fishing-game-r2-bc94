// audio-synth.js — every sound is two oscillators and good intentions.
// No assets: cast whoosh, splash, bite plip, reel clicks, catch chime.

let ctx = null;
let master = null;
let waterNodes = null;

export function wakeAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    startWaterLoop();
  } catch (err) {
    ctx = null; // silent lake is still a lake
  }
}

function tone(freq, dur, type, gain, slideTo, delay) {
  if (!ctx) return;
  const t0 = ctx.currentTime + (delay || 0);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain || 0.16, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, gain, filterFreq, delay) {
  if (!ctx) return;
  const t0 = ctx.currentTime + (delay || 0);
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq || 900;
  filter.Q.value = 0.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain || 0.2, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

// A soft looping wash under everything, so the pier never feels dead.
function startWaterLoop() {
  if (!ctx || waterNodes) return;
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04; // brown-ish
    data[i] = last * 2.4;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const g = ctx.createGain();
  g.gain.value = 0.055;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.14;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start();
  lfo.start();
  waterNodes = { src, lfo };
}

export function soundCast() { noiseBurst(0.34, 0.13, 1400); }
export function soundSplash(big) {
  noiseBurst(big ? 0.5 : 0.28, big ? 0.3 : 0.17, big ? 620 : 900);
  tone(big ? 210 : 330, 0.22, 'sine', 0.08, 90);
}
export function soundBite() {
  tone(880, 0.09, 'triangle', 0.2);
  tone(1318, 0.14, 'triangle', 0.18, null, 0.07);
}
export function soundHook() { tone(520, 0.16, 'triangle', 0.2, 980); }
export function soundReelClick() { tone(1900, 0.03, 'square', 0.045); }
export function soundSurge() { tone(180, 0.4, 'sawtooth', 0.07, 120); }
export function soundSnap() {
  noiseBurst(0.16, 0.26, 2600);
  tone(1400, 0.2, 'triangle', 0.14, 300);
}
export function soundCatch(rare) {
  const notes = rare ? [659, 880, 1108, 1318, 1760] : [659, 880, 1108];
  notes.forEach((n, i) => tone(n, 0.34, 'triangle', 0.17, null, i * 0.09));
}
export function soundCoin() {
  tone(1568, 0.1, 'square', 0.07);
  tone(2093, 0.22, 'square', 0.07, null, 0.06);
}
export function soundBuy() { soundCoin(); tone(1046, 0.2, 'triangle', 0.12, null, 0.12); }
export function soundDenied() { tone(220, 0.22, 'triangle', 0.14, 174); }
export function soundEveningEnd() {
  [523, 659, 784, 1046].forEach((n, i) => tone(n, 0.6, 'sine', 0.13, null, i * 0.16));
}
