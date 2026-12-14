'use strict';

// ============================================================
// 6. WEB AUDIO SYNTHESIZER
// ============================================================
let audioCtx = null;
let soundEnabled = true;

function ensureAudio() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
}

function playTone(freq, dur, type, vol, slideTo) {
  if (!soundEnabled) return;
  ensureAudio();
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type || 'square';
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
  gain.gain.setValueAtTime(vol || 0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + dur);
}

const SFX = {
  punch: () => playTone(165, 0.065, 'triangle', 0.11, 72),
  break: () => { playTone(215, 0.085, 'sawtooth', 0.09, 58); setTimeout(() => playTone(125, 0.075, 'square', 0.06, 48), 28); },
  place: () => playTone(320, 0.055, 'sine', 0.08, 450),
  jump: () => playTone(240, 0.1, 'sine', 0.075, 520),
  doubleJump: () => playTone(430, 0.12, 'triangle', 0.085, 790),
  bounce: () => playTone(210, 0.17, 'sine', 0.11, 820),
  gem: () => { playTone(880, 0.065, 'sine', 0.075, 1320); setTimeout(() => playTone(1360, 0.08, 'sine', 0.065, 1740), 42); },
  plant: () => playTone(370, 0.085, 'triangle', 0.075, 560),
  splice: () => { playTone(520, 0.09, 'sine', 0.085, 780); setTimeout(() => playTone(780, 0.13, 'triangle', 0.085, 1220), 70); },
  buy: () => { playTone(600, 0.075, 'sine', 0.085, 920); setTimeout(() => playTone(920, 0.11, 'sine', 0.085, 1280), 65); },
  lock: () => { playTone(440, 0.08, 'square', 0.07, 660); setTimeout(() => playTone(660, 0.14, 'triangle', 0.085, 990), 75); },
  hit: () => playTone(195, 0.085, 'square', 0.09, 90),
  hurt: () => playTone(175, 0.15, 'sawtooth', 0.1, 62),
  death: () => {
    playTone(300, 0.12, 'sawtooth', 0.09, 180);
    setTimeout(() => playTone(180, 0.16, 'sawtooth', 0.09, 85), 95);
    setTimeout(() => playTone(110, 0.24, 'triangle', 0.09, 55), 200);
  }
};
