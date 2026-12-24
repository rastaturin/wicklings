import { CLAY, MATERIALS, SOIL, STONE } from '../data/materials.js';
import { ground, groundChanged, mat, setGround, wear } from '../world/grid.js';
import { inside, ix } from '../world/map.js';
import { HOLLOW } from '../world/shape.js';
import { plot } from './buildings.js';
import { add } from './stock.js';

// What a quarry standing here could bring up: material -> share
/**
 * @param {number} c
 * @param {number} r
 * @returns {Goods}
 */
export function deposits(c, r) {
  /** @type {Goods} */
  const n = {};
  const z = r - 3;
  for (let dr = -5; dr <= 5; dr++)
    for (let dc = -5; dc <= 5; dc++) {
      if (Math.hypot(dc, dr) > 5.4 || !inside(c + dc, z + dr)) continue;
      const m = mat[ix(c + dc, z + dr)];
      if (MATERIALS[m].gives) add(n, m, 1);
      if (m === SOIL || m === CLAY) add(n, STONE, 0.22);
    }
  if (Math.hypot(c - HOLLOW.c, z - HOLLOW.r) < HOLLOW.in + 1) {
    for (const k in n) n[k] *= 0.15;
    n.glow = 50;
  }
  return n;
}

/** @type {(k: string) => number} */
export const veinTier = (k) => (k === 'glow' ? 2 : MATERIALS[+k].tier);
/** @type {(k: string) => string} */
export const veinGood = (k) => (k === 'glow' ? 'glow' : /** @type {string} */ (MATERIALS[+k].gives));

/** @type {(n: Goods) => string} */
export const veinNames = (n) => {
  const t = Object.values(n).reduce((a, b) => a + b, 0);
  return Object.keys(n)
    .filter((k) => n[k] / t > 0.04)
    .sort((a, b) => n[b] - n[a])
    .map((k) => (k === 'glow' ? 'glowstone' : MATERIALS[+k].n))
    .join(', ');
};

/**
 * @param {Building} b
 */
export function deepenQuarry(b) {
  // a quarry gets deeper as it is dug out
  const left = Object.values(b.left).reduce((a, n) => a + n, 0),
    deep = 0.35 + 1.75 * Math.sqrt(1 - left / Math.max(1, b.full));
  if (b.deep && deep - b.deep < 0.08) return;
  b.deep = deep;
  for (const [i, c, r] of plot(b.type, b.c, b.r)) {
    const u = Math.min(c - (b.c - 3), b.c + 3 - c, r - (b.r - 6), b.r - 1 - r),
      y = b.y - Math.min(deep, 0.1 + (u + 0.5) * 0.74);
    if (ground[i] > y) {
      setGround(i, y);
      wear[i] = 1;
    }
  }
  groundChanged();
}
