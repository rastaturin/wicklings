// What the village has seen of the valley. The rest lies in fog until somebody comes near.
import { smooth } from '../util/math.js';
import { CELL_COUNT, MAP_DEPTH, MAP_WIDTH, inside, ix } from './map.js';

/** How clearly each cell has been seen, 0 to 255 */
export const seen = new Uint8Array(CELL_COUNT).fill(255);
export const fog = { version: 0 };

const KNOWN = 110;
const SOFT = 5; // metres over which the fog thickens

export function coverAll() {
  seen.fill(0);
  fog.version++;
}

export function uncoverAll() {
  seen.fill(255);
  fog.version++;
}

/** @type {(c: number, r: number) => boolean} */
export const isSeen = (c, r) => seen[ix(Math.floor(c), Math.floor(r))] >= KNOWN;

/**
 * Lifts the fog around a place, for good
 * @param {number} c
 * @param {number} r
 * @param {number} far metres
 */
export function reveal(c, r, far) {
  let more = false;
  const reach = Math.ceil(far);
  for (let b = Math.max(0, Math.floor(r) - reach); b <= Math.min(MAP_DEPTH - 1, r + reach); b++)
    for (let a = Math.max(0, Math.floor(c) - reach); a <= Math.min(MAP_WIDTH - 1, c + reach); a++) {
      const clear = Math.round(255 * smooth(far, far - SOFT, Math.hypot(a - c, b - r))),
        i = ix(a, b);
      if (clear <= seen[i]) continue;
      seen[i] = clear;
      more = true;
    }
  if (more) fog.version++;
}

/** The part of the valley that is known, 0 to 1 */
export function knownShare() {
  let known = 0,
    all = 0;
  for (let r = 0; r < MAP_DEPTH; r++)
    for (let c = 0; c < MAP_WIDTH; c++)
      if (inside(c, r)) {
        all++;
        if (isSeen(c, r)) known++;
      }
  return known / all;
}

/** @returns {number[]} runs of equal cells: value, length, value, length */
export function packSeen() {
  /** @type {number[]} */
  const runs = [];
  for (const v of seen)
    if (runs.length && runs[runs.length - 2] === v) runs[runs.length - 1]++;
    else runs.push(v, 1);
  return runs;
}

/** @param {number[]} runs */
export function unpackSeen(runs) {
  let at = 0;
  for (let i = 0; i < runs.length; i += 2) {
    seen.fill(runs[i], at, at + runs[i + 1]);
    at += runs[i + 1];
  }
  fog.version++;
}
