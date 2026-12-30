import { state } from '../sim/state.js';
import { hash } from '../util/math.js';
import { CELL_COUNT, ix, inside } from '../world/map.js';
import { FIND_TYPES } from '../data/finds.js';
import { BUILDINGS } from '../data/buildings.js';

/* ---------- the earth under and around buildings, trodden bare so that they do not look set down on a lawn ---------- */

/** How bare the ground of each cell is, from 0 to 1. ground.js and plants.js read it. */
export const footing = new Float32Array(CELL_COUNT);

// fields and gardens bring their own earth, and these stand in the grass
const NONE = ['field', 'farm', 'pile', 'lamp', 'chest', 'gate', 'road', ...Object.keys(FIND_TYPES)];

/** Lays the earth anew for the buildings that stand now, and says which cells changed */
export function layFootings() {
  const next = new Float32Array(CELL_COUNT);
  const tread = (c, r, much) => {
    if (inside(c, r)) next[ix(c, r)] = Math.max(next[ix(c, r)], much);
  };
  for (const { type, c, r } of state.buildings) {
    if (NONE.includes(type)) continue;
    const { w, d } = BUILDINGS[type],
      west = c - (w >> 1);
    for (let row = r - d - 1; row <= r; row++)
      for (let column = west - 1; column <= west + w; column++) {
        const within = row >= r - d && row < r && column >= west && column < west + w;
        tread(column, row, within ? 1 : 0.5 + hash(column * 3.7 + row * 9.1) * 0.5);
      }
    // the way up to the door
    for (let step = 0; step < 3; step++)
      for (const side of [-1, 0, 1]) tread(c + side, r + step, (side ? 0.7 : 1) - step * 0.12);
  }
  const changed = [];
  for (let i = 0; i < CELL_COUNT; i++)
    if (next[i] !== footing[i]) {
      footing[i] = next[i];
      changed.push(i);
    }
  return changed;
}
