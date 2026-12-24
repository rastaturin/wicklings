import { block, canStand, distanceCache, ladder, paved, topOf } from './grid.js';
import { CELL_COUNT, MAP_WIDTH, inside, ix } from './map.js';

export const STEEP = 0.82; // the most a person steps up from one metre to the next

/**
 * @param {number} k
 * @param {number} kc
 * @param {number} kr
 * @param {number} nc
 * @param {number} nr
 * @returns {number}
 */
export function stepCost(k, kc, kr, nc, nr) {
  // of walking between two neighbours; 0 where one cannot
  if (!canStand(nc, nr)) return 0;
  const n = ix(nc, nr),
    d = Math.abs(topOf(n) - topOf(k)),
    slant = kc !== nc && kr !== nr;
  if (slant) {
    if (d > 1.05) return 0;
    let o = 0;
    for (const [a, b] of [
      [kc, nr],
      [nc, kr],
    ]) {
      const q = ix(a, b);
      if (block[q]) return 0;
      if (canStand(a, b) && Math.abs(topOf(q) - topOf(k)) <= STEEP && Math.abs(topOf(q) - topOf(n)) <= STEEP)
        o++;
    }
    return o ? (paved[n] && paved[k] ? 6 : 7) : 0;
  }
  if (d <= STEEP) return paved[n] && paved[k] ? 4 : 5;
  return ladder[k] && ladder[n] ? 5 + Math.ceil(d * 7) : 0;
}

export const ROUND = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

// How far every place is from (c, r) on foot; -1 where there is no way. Cached until the ground changes.
/**
 * @param {number} c
 * @param {number} r
 * @returns {Int16Array}
 */
export function distancesFrom(c, r) {
  const key = ix(c, r);
  let d = distanceCache.get(key);
  if (d) return d;
  if (distanceCache.size > 260) distanceCache.clear();
  d = new Int16Array(CELL_COUNT).fill(-1);
  distanceCache.set(key, d);
  if (!canStand(c, r)) return d;
  /** @type {number[][]} */
  const rings = [];
  const put = (/** @type {number} */ k, /** @type {number} */ v) => {
    d[k] = v;
    (rings[v] = rings[v] || []).push(k);
  };
  put(key, 0);
  for (let v = 0; v < rings.length; v++)
    if (rings[v]) {
      for (const k of rings[v]) {
        if (d[k] !== v) continue;
        const kc = k % MAP_WIDTH,
          kr = (k - kc) / MAP_WIDTH;
        for (const [a, b] of ROUND) {
          const n = ix(kc + a, kr + b),
            w = stepCost(k, kc, kr, kc + a, kr + b);
          if (w && (d[n] < 0 || d[n] > v + w)) put(n, v + w);
        }
      }
      rings[v] = [];
    }
  return d;
}

/**
 * @param {number} x
 * @param {number} z
 * @param {number} [reach]
 * @param {(c: number, r: number) => boolean} [ok]
 * @returns {Standable | null}
 */
export function nearestStandable(x, z, reach = 3, ok) {
  // the nearest cell a person can stand in
  const c0 = Math.floor(x),
    r0 = Math.floor(z);
  let best = null,
    bd = reach * reach + 0.1;
  const n = Math.ceil(reach);
  for (let r = r0 - n; r <= r0 + n; r++)
    for (let c = c0 - n; c <= c0 + n; c++) {
      if (!inside(c, r) || !canStand(c, r) || (ok && !ok(c, r))) continue;
      const d = (c + 0.5 - x) ** 2 + (r + 0.5 - z) ** 2;
      if (d < bd) {
        bd = d;
        best = { c, r, y: topOf(ix(c, r)) };
      }
    }
  return best;
}
