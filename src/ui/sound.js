import { view } from '../render/camera.js';
import { on } from '../sim/events.js';
import { ui } from './ui-state.js';

/* ---------- sound ---------- */
/** @type {AudioContext | null} */
let ac = null;
let lastTap = 0;

// Browsers only allow sound once the player has touched the page
export function startAudio() {
  if (ac) return;
  try {
    ac = new AudioContext();
  } catch {
    // no sound on this device; the game plays on without it
  }
}

/**
 * @param {number} f
 * @param {number} [d]
 * @param {number} [v]
 * @param {OscillatorType} [w]
 * @param {number} [at]
 */
export function ping(f, d = 0.16, v = 0.05, w = 'sine', at = 0) {
  if (!ac || ui.muted) return;
  const o = ac.createOscillator(),
    g = ac.createGain(),
    t = ac.currentTime + at;
  o.type = w;
  o.frequency.value = f;
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + d);
}

const tune = (n, v = 0.05) => n.forEach((f, i) => ping(f, 0.3, v, 'triangle', i * 0.09));

on('sound', (k) => {
  if (k === 'tap') {
    if (view.time - lastTap > 0.12) {
      lastTap = view.time;
      ping(300 + Math.random() * 90, 0.06, 0.025, 'triangle');
    }
  } else if (k === 'chop') ping(150, 0.22, 0.06, 'triangle');
  else if (k === 'make') ping(620 + Math.random() * 80, 0.16, 0.02);
  else if (k === 'done') tune([392, 494, 587], 0.035);
  else if (k === 'win') tune([392, 494, 587, 784, 988], 0.06);
});

export const chirp = (f) => ping(300 + f.seed * 160, 0.2, 0.035, 'triangle');
