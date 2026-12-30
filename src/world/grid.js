import { GRANITE, MATERIALS, SAND, SOIL } from '../data/materials.js';
import { clamp, lerp } from '../util/math.js';
import { CELL_COUNT, MAP_DEPTH, MAP_WIDTH, inside, ix } from './map.js';
import { SITES, layOut, originalLand, river } from './shape.js';

export const terrain = {
  version: 0,
  shaped: 0,
  /** how often a valley was laid down, and which one it is now */
  laid: 0,
  /** @type {number | null | undefined} */
  seed: undefined,
  without: '',
};

export const ground = new Float32Array(CELL_COUNT);

export const originalGround = new Float32Array(CELL_COUNT); // height now, and before anybody dug

export const deck = new Float32Array(CELL_COUNT).fill(NaN); // height of a bridge over the cell, if there is one

export const block = new Uint8Array(CELL_COUNT);
export const ladder = new Uint8Array(CELL_COUNT);
export const paved = new Uint8Array(CELL_COUNT);
export const mat = new Uint8Array(CELL_COUNT);
export const wear = new Float32Array(CELL_COUNT);

layLand(null);

/**
 * Lays down the land of another valley, as it was before anybody dug
 * @param {number | null} seed null for the valley of version 4
 * @param {string[]} [without] goods that cannot be dug here
 */
export function layLand(seed, without = []) {
  const key = without.join();
  if (terrain.seed === seed && terrain.without === key) return;
  terrain.seed = seed;
  terrain.without = key;
  terrain.laid++;
  layOut(seed);
  for (let r = 0; r < MAP_DEPTH; r++)
    for (let c = 0; c < MAP_WIDTH; c++) {
      const [y, m] = originalLand(c, r);
      originalGround[ix(c, r)] = y;
      mat[ix(c, r)] = m !== GRANITE && without.includes(MATERIALS[m].gives || '') ? SOIL : m;
    }
  if (seed !== null) SITES.sand = [bestSand()];
  for (const good of without) if (SITES[good]) SITES[good] = [];
}

/** Where a quarry finds the most sand on the near bank */
function bestSand() {
  let best = SITES.sand[0],
    most = 0;
  for (let r = 98; r < 110; r++)
    for (let c = 44; c < river(r) - 12; c++) {
      let sand = -Math.abs(c - 62) * 0.3;
      for (let dr = -4; dr <= 2; dr++)
        for (let dc = -4; dc <= 4; dc++) {
          const i = ix(c + dc, r + dr);
          if (mat[i] === SAND && originalGround[i] > 0.4) sand++;
        }
      if (sand <= most) continue;
      most = sand;
      best = { x: c, z: r };
    }
  return best;
}

export function resetGround() {
  ground.set(originalGround);
  deck.fill(NaN);
  block.fill(0);
  ladder.fill(0);
  paved.fill(0);
  wear.fill(0);
  reshaped.length = 0;
  for (let i = 0; i < CELL_COUNT; i++) reshaped.push(i);
  groundChanged();
}

/** Has to be called after any change to the ground, bridges, ladders or what stands in the way */
export function groundChanged() {
  terrain.version++;
}

/** @type {(i: number) => number} */
export const topOf = (i) => (deck[i] === deck[i] ? deck[i] : ground[i]);

/** @type {(c: number, r: number) => boolean} */
export const canStand = (c, r) => {
  const i = ix(c, r);
  return inside(c, r) && !block[i] && topOf(i) > 0.3;
};

// The exact height of the land, smooth between the middles of cells
/**
 * @param {number} x
 * @param {number} z
 * @returns {number}
 */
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

/**
 * @param {number} x
 * @param {number} z
 * @param {number} y
 * @returns {number}
 */
export function footAt(x, z, y) {
  // where a sole comes down: the bridge if one is underfoot
  const c = clamp(x | 0, 0, MAP_WIDTH - 1),
    r = clamp(z | 0, 0, MAP_DEPTH - 1),
    i = ix(c, r);
  if (deck[i] === deck[i] && Math.abs(deck[i] - y) < 1.2) return y;
  const g = landAt(x, z);
  return Math.abs(g - y) > 0.7 ? y : g;
}

// Cells whose looks have changed since the last frame
/** @type {number[]} */
export const reshaped = [];

/**
 * @param {number} i
 * @param {number} y
 */
export function setGround(i, y) {
  if (ground[i] === y) return;
  ground[i] = y;
  reshaped.push(i);
}

/** @type {(c: number, r: number) => number} */
export const nearRiver = (c, r) => {
  for (let k = 2; k <= 6; k++)
    for (const s of [1, -1]) {
      const at = clamp(c + s * k, 0, MAP_WIDTH - 1);
      if (ground[ix(at, r)] < 0 && r < 112 && Math.abs(at - river(r)) < 9) return s; // a lake is no river
    }
  return 0;
};

/**
 * @param {number} x
 * @param {number} z
 * @returns {number}
 */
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
