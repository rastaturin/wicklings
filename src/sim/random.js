import { state } from './state.js';

// The next number, 0 up to 1, in the sequence that this world's seed starts (mulberry32).
// Every random choice in the rules goes through here, so the same seed and the same orders give the same game.
export function random() {
  state.rng = (state.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(state.rng ^ (state.rng >>> 15), 1 | state.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// A seed for a new game, different each time
export const freshSeed = () => (Math.random() * 0x7fffffff) | 0;
