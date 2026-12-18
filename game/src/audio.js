// Ember Ledger — synthesized sound: every effect is a WebAudio oscillator
// envelope, so the game ships no audio files and loads nothing.

let audioCtx = null;
let muted = false;

function ensureContext() {
  if (!audioCtx) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

// One pitched blip with a soft attack and exponential decay.
function tone(freqFrom, freqTo, seconds, type, gainPeak, delay = 0) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), start + seconds);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

// Filtered noise burst for card swishes and impacts.
function noiseBurst(seconds, filterFreq, gainPeak, delay = 0) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  filter.Q.value = 0.9;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainPeak, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(start);
}

export const sfx = {
  click() { tone(660, 520, 0.07, 'triangle', 0.08); },
  deal() { noiseBurst(0.12, 1800, 0.10); },
  playCard() { noiseBurst(0.16, 1200, 0.16); tone(392, 587, 0.14, 'triangle', 0.10, 0.02); },
  hit() { noiseBurst(0.18, 420, 0.30); tone(160, 55, 0.22, 'sawtooth', 0.16); },
  shieldUp() { tone(523, 784, 0.18, 'sine', 0.14); tone(784, 1046, 0.16, 'sine', 0.08, 0.07); },
  heal() { tone(440, 660, 0.22, 'sine', 0.12); tone(660, 880, 0.22, 'sine', 0.10, 0.10); },
  draw() { noiseBurst(0.10, 2400, 0.08); },
  combo(step) {
    const base = 523 * Math.pow(1.335, step - 1);
    tone(base, base * 1.5, 0.16, 'square', 0.07);
    tone(base * 1.5, base * 2, 0.20, 'square', 0.06, 0.08);
  },
  charge() { tone(196, 392, 0.4, 'sawtooth', 0.08); },
  hurt() { tone(220, 110, 0.25, 'sawtooth', 0.18); noiseBurst(0.14, 600, 0.18); },
  victory() {
    [523, 659, 784, 1046, 1318].forEach((freq, i) => tone(freq, freq, 0.34, 'triangle', 0.16, i * 0.13));
    noiseBurst(0.5, 3200, 0.05, 0.5);
  },
  defeat() {
    [392, 330, 262, 196].forEach((freq, i) => tone(freq, freq * 0.94, 0.4, 'triangle', 0.15, i * 0.2));
  },
};
