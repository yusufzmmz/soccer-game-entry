// audio.js — every sound in Kestrel Cup is synthesised with WebAudio: whistles,
// kicks, the post's clang, crowd cheer and groan, and the low crowd bed under a
// match. No audio files. The context wakes on the first key or click (autoplay
// rules), and M toggles mute.

let ctx = null;
let master = null;
let muted = false;
let crowdGain = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startCrowdBed();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() { return muted; }

// A soft looped noise bed: the sound of a full stand, kept low under play.
function startCrowdBed() {
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { // brownish noise reads as a crowd, not static
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 640;
  crowdGain = ctx.createGain();
  crowdGain.gain.value = 0.05;
  src.connect(filter); filter.connect(crowdGain); crowdGain.connect(master);
  src.start();
}

// Swell the crowd bed briefly (a goal, a near miss, full time).
export function crowdSwell(amount = 0.22, seconds = 1.6) {
  if (!ctx || !crowdGain) return;
  const t = ctx.currentTime;
  crowdGain.gain.cancelScheduledValues(t);
  crowdGain.gain.setValueAtTime(crowdGain.gain.value, t);
  crowdGain.gain.linearRampToValueAtTime(amount, t + 0.12);
  crowdGain.gain.exponentialRampToValueAtTime(0.05, t + seconds);
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g); g.connect(master);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, vol, freq = 1200, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const len = Math.ceil(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(t);
}

export function whistle(times = 1) {
  for (let i = 0; i < times; i++) {
    tone(2350, 0.16, 'square', 0.06, 2100, i * 0.22);
    tone(2480, 0.16, 'square', 0.05, 2200, i * 0.22);
  }
}

export function kickSound(power = 0.5) {
  tone(150, 0.09, 'sine', 0.25 + power * 0.2, 55);
  noiseBurst(0.05, 0.10, 900);
}

export function clangSound() { // off the post
  tone(620, 0.35, 'square', 0.10, 590);
  tone(932, 0.28, 'square', 0.06, 900);
}

export function cheerSound() {
  crowdSwell(0.30, 2.4);
  noiseBurst(0.7, 0.16, 1600);
  tone(523, 0.18, 'triangle', 0.08, null, 0.05);
  tone(659, 0.18, 'triangle', 0.08, null, 0.16);
  tone(784, 0.30, 'triangle', 0.09, null, 0.27);
}

export function groanSound() {
  crowdSwell(0.14, 1.2);
  tone(300, 0.4, 'sawtooth', 0.04, 190);
}

export function clickSound() { tone(700, 0.05, 'triangle', 0.10, 500); }
export function fanfareSound() { // cup lifted
  [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.12, null, i * 0.15));
  crowdSwell(0.32, 3.2);
}
