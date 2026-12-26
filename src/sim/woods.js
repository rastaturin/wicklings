import { GRANITE } from '../data/materials.js';
import { hash, smooth, valueNoise } from '../util/math.js';
import { canStand, ground, mat } from '../world/grid.js';
import { ix } from '../world/map.js';
import { ROUND } from '../world/paths.js';
import { river } from '../world/shape.js';
import { state } from './state.js';

/** The woods of a new valley: thin on the meadow, thick across the river */
export function plantWoods() {
  for (let r = 20; r < 112; r += 2) for (let c = 18; c < 160; c += 2) plantTree(c, r);
}

/**
 * Perhaps a tree, near this cell
 * @param {number} c0
 * @param {number} r0
 */
function plantTree(c0, r0) {
  const chance = hash(c0 * 3.7 + r0 * 91.3),
    c = c0 + (((chance * 20) | 0) % 2),
    r = r0 + (((chance * 50) | 0) % 2);
  if (!isFree(c, r) || slopeAt(c, r) > 0.8) return;
  if (hash(c0 * 1.9 + r0 * 17.7) > thickness(c0, r0)) return;
  const pine = c0 < river(r0) ? (r0 < 45 && chance > 0.3) || chance > 0.86 : chance > 0.25,
    n = (chance * 90) | 0,
    kind = pine ? 3 + (n % 2) : n % 3;
  state.trees.push(makeTree(c, r, kind, 0.8 + hash(chance * 77) * 0.45, 1));
}

/** @type {(c: number, r: number) => boolean} */
const isFree = (c, r) =>
  canStand(c, r) &&
  ground[ix(c, r)] > 3 &&
  mat[ix(c, r)] !== GRANITE &&
  Math.hypot(c - 57, r - 80) > 6 &&
  !state.buildings.some((b) => Math.abs(b.x - c) < b.w / 2 + 2.5 && r > b.r - b.d - 2 && r < b.r + 5);

/** @type {(c: number, r: number) => number} */
const slopeAt = (c, r) =>
  Math.max(...ROUND.map(([dc, dr]) => Math.abs(ground[ix(c + dc, r + dr)] - ground[ix(c, r)])));

/**
 * How likely a tree is here, 0 to 1. None grow close to the hearth.
 * @type {(c: number, r: number) => number}
 */
function thickness(c, r) {
  const patch = valueNoise(c * 0.09 + 3, r * 0.09 + 7);
  if (c >= river(r)) return smooth(0.36, 0.7, patch) * 0.5 + 0.05;
  const fromHearth = Math.hypot(c - 62, (r - 77) * 1.1);
  if (fromHearth < 13) return 0;
  return smooth(0.42, 0.7, patch) * 0.75 + (fromHearth > 30 ? 0.12 : 0.03);
}

/** @type {(c: number, r: number, kind: number, size: number, grown: number) => Tree} */
export const makeTree = (c, r, kind, size, grown) => ({
  c,
  r,
  x: c + 0.5 + (hash(c * 5.1 + r) - 0.5) * 0.5,
  z: r + 0.5 + (hash(r * 3.3 + c) - 0.5) * 0.5,
  y: ground[ix(c, r)],
  kind,
  size,
  grown,
});
