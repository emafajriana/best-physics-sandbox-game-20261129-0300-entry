// audio.js — all sound is synthesized with WebAudio: no audio files, no
// network. Thuds, clanks, glass, booms and chimes from oscillators + noise.
let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ac.currentTime + dur);
  g.gain.setValueAtTime(vol || 0.15, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination);
  o.start();
  o.stop(ac.currentTime + dur + 0.02);
}

function noise(dur, vol, lowpass) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filt = ac.createBiquadFilter();
  filt.type = 'lowpass';
  filt.frequency.value = lowpass || 1200;
  const g = ac.createGain();
  g.gain.setValueAtTime(vol || 0.2, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  src.connect(filt).connect(g).connect(ac.destination);
  src.start();
}

export function playThud(strength) {
  const s = Math.min(1, strength / 900);
  if (s < 0.12) return;
  tone(90 + Math.random() * 40, 0.12, 'sine', 0.10 + s * 0.25, 45);
  noise(0.08, 0.05 + s * 0.12, 500);
}

export function playClank() { tone(420 + Math.random() * 120, 0.09, 'square', 0.06, 180); }
export function playGlass() { tone(1400 + Math.random() * 500, 0.18, 'triangle', 0.08, 900); noise(0.12, 0.06, 4000); }
export function playBoom() { tone(70, 0.5, 'sine', 0.4, 28); noise(0.45, 0.35, 900); }
export function playPop() { tone(500, 0.08, 'sine', 0.12, 900); }
export function playChime() { tone(660, 0.25, 'triangle', 0.12); setTimeout(() => tone(990, 0.35, 'triangle', 0.12), 110); }
export function playClick() { tone(800, 0.04, 'square', 0.05); }
export function playFanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.12), i * 120)); }
