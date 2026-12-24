import { clamp, lerp } from '../util/math.js';
import { CELL_COUNT, MAP_DEPTH, MAP_WIDTH, inside, ix } from './map.js';
import { originalLand } from './shape.js';

export const terrain = {
  version: 0,
  shaped: 0,
};

export const ground = new Float32Array(CELL_COUNT);

export const originalGround = new Float32Array(CELL_COUNT); // height now, and before anybody dug

export const deck = new Float32Array(CELL_COUNT).fill(NaN); // height of a bridge over the cell, if there is one

export const block = new Uint8Array(CELL_COUNT);
export const ladder = new Uint8Array(CELL_COUNT);
export const paved = new Uint8Array(CELL_COUNT);
export const mat = new Uint8Array(CELL_COUNT);
export const wear = new Float32Array(CELL_COUNT);

for (let r = 0; r < MAP_DEPTH; r++)
  for (let c = 0; c < MAP_WIDTH; c++) {
    const [y, m] = originalLand(c, r);
    originalGround[ix(c, r)] = y;
    mat[ix(c, r)] = m;
  }

export function resetGround() {
  ground.set(originalGround);
  deck.fill(NaN);
  block.fill(0);
  ladder.fill(0);
  paved.fill(0);
  wear.fill(0);
  groundChanged();
}

export const distanceCache = new Map();

export function groundChanged() {
  terrain.version++;
  distanceCache.clear();
}

export const topOf = (i) => (deck[i] === deck[i] ? deck[i] : ground[i]);

export const canStand = (c, r) => {
  const i = ix(c, r);
  return inside(c, r) && !block[i] && topOf(i) > 0.3;
};

// The exact height of the land, smooth between the middles of cells
export function landAt(x, z) {
  const u = clamp(x - 0.5, 0, MAP_WIDTH - 1.001),
    v = clamp(z - 0.5, 0, MAP_DEPTH - 1.001),
    c = u | 0,
    r = v | 0,
    i = ix(c, r),
    a = u - c,
    b = v - r;
  return lerp(
    lerp(ground[i], ground[i + 1], a),
    lerp(ground[i + MAP_WIDTH], ground[i + MAP_WIDTH + 1], a),
    b,
  );
}

export function footAt(x, z, y) {
  // where a sole comes down: the bridge if one is underfoot
  const c = clamp(x | 0, 0, MAP_WIDTH - 1),
    r = clamp(z | 0, 0, MAP_DEPTH - 1),
    i = ix(c, r);
  if (deck[i] === deck[i] && Math.abs(deck[i] - y) < 1.2) return y;
  const g = landAt(x, z);
  return Math.abs(g - y) > 0.7 ? y : g;
}

export const reshaped = []; // cells whose looks have changed since the last frame

export function setGround(i, y) {
  if (ground[i] === y) return;
  ground[i] = y;
  reshaped.push(i);
}

export const nearRiver = (c, r) => {
  for (let k = 2; k <= 6; k++)
    for (const s of [1, -1]) if (ground[ix(clamp(c + s * k, 0, MAP_WIDTH - 1), r)] < 0 && r < 112) return s;
  return 0;
};

export function landAt0(x, z) {
  const c = clamp(x | 0, 1, MAP_WIDTH - 1),
    r = clamp(z | 0, 1, MAP_DEPTH - 1);
  return (
    (originalGround[ix(c, r)] +
      originalGround[ix(c - 1, r)] +
      originalGround[ix(c, r - 1)] +
      originalGround[ix(c - 1, r - 1)]) /
    4
  );
}
