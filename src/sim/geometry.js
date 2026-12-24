import { canStand } from '../world/grid.js';
import { ix } from '../world/map.js';
import { distancesFrom } from '../world/paths.js';
import { random } from './random.js';
import { hearth } from './state.js';

/** @type {(a: Cell, b: Cell) => number} */
export const distance = (a, b) => Math.hypot(a.c - b.c, a.r - b.r);
/** @type {(f: Cell, p: Cell) => boolean} */
export const canReach = (f, p) => distancesFrom(p.c, p.r)[ix(f.c, f.r)] >= 0;
/** @type {(p: Cell) => boolean} */
export const isHome = (p) => distancesFrom(hearth().c, hearth().r)[ix(p.c, p.r)] >= 0;

// The first open cell beside something, nearest its south-east, and the way to turn once there
/**
 * @param {Cell} p
 * @param {Folk} f
 * @returns {Cell | null}
 */
export function cellBeside(p, f) {
  for (const [a, b] of [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
    [1, 1],
    [-1, 1],
  ]) {
    const q = { c: p.c + a, r: p.r + b };
    if (canStand(q.c, q.r) && canReach(f, q)) return q;
  }
  return null;
}

// Somewhere to stand inside an open plot, and around a building site
/**
 * @param {Building} b
 * @param {Folk} f
 * @returns {Cell}
 */
export function spotIn(b, f) {
  const n = b.d - 2;
  for (let k = 0; k < 8; k++) {
    const q = {
      c: b.c - (b.w >> 1) + 1 + Math.floor(random() * (b.w - 2)),
      r: b.r - 2 - Math.floor(random() * n),
    };
    if (canReach(f, q)) return q;
  }
  return b;
}
