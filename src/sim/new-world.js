import { GRANITE } from '../data/materials.js';
import { hash, smooth, valueNoise } from '../util/math.js';
import { canStand, ground, mat, resetGround, setGround, terrain } from '../world/grid.js';
import { ix } from '../world/map.js';
import { ROUND, nearestStandable } from '../world/paths.js';
import { MESA, river } from '../world/shape.js';
import { addBuilding, plot } from './buildings.js';
import { addFolk } from './folk.js';
import { campfire } from './needs.js';
import { hearth, state } from './state.js';

/**
 * @param {number} [seed]
 */
export function newWorld(seed = 1) {
  resetGround();
  state.folk = [];
  state.builds = [];
  state.trails = [];
  state.trees = [];
  state.parts = [];
  state.made = {};
  state.clock = 0.3;
  state.age = 0;
  state.won = false;
  state.uid = 1;
  state.rng = seed;
  state.coins = 0;
  state.market = {};
  state.flow = {};
  state.sliced = 0;
  state.slow = 0;
  state.wanted = new Set();
  state.fire = 0;
  state.boat = { t: 150, on: 0, note: '' };
  const flat = (/** @type {string} */ type, /** @type {number} */ c, /** @type {number} */ r) => {
    const y = ground[ix(c, r)];
    for (const [i] of plot(type, c, r)) setGround(i, y);
    return addBuilding(type, c, r, type === 'hearth');
  };
  const h = flat('hearth', 62, 78);
  h.stock = { log: 14, plank: 6, stone: 6, berry: 14, firewood: 4 };
  h.auto.plank = 12;
  h.auto.firewood = 8;
  flat('lantern', 134, 24);
  addBuilding('chest', MESA.c, MESA.r);
  // woods: thin on the meadow, thick across the river
  const free = (/** @type {number} */ c, /** @type {number} */ r) =>
    canStand(c, r) &&
    ground[ix(c, r)] > 3 &&
    mat[ix(c, r)] !== GRANITE &&
    !state.builds.some((b) => Math.abs(b.x - c) < b.w / 2 + 2.5 && c && r > b.r - b.d - 2 && r < b.r + 5) &&
    Math.hypot(c - 57, r - 80) > 6;
  for (let r = 20; r < 112; r += 2)
    for (let c = 18; c < 160; c += 2) {
      const n = hash(c * 3.7 + r * 91.3),
        west = c < river(r),
        e = Math.hypot(c - 62, (r - 77) * 1.1),
        k = valueNoise(c * 0.09 + 3, r * 0.09 + 7),
        C = c + (((n * 20) | 0) % 2),
        R = r + (((n * 50) | 0) % 2),
        i = ix(C, R);
      if (!free(C, R)) continue;
      let slope = 0;
      for (const [a, b] of ROUND) slope = Math.max(slope, Math.abs(ground[ix(C + a, R + b)] - ground[i]));
      if (slope > 0.8) continue;
      const thick = west
        ? e < 13
          ? 0
          : smooth(0.42, 0.7, k) * 0.75 + (e > 30 ? 0.12 : 0.03)
        : smooth(0.36, 0.7, k) * 0.5 + 0.05;
      if (hash(c * 1.9 + r * 17.7) > thick) continue;
      const pine = west ? (r < 45 && n > 0.3) || n > 0.86 : n > 0.25;
      state.trees.push(
        makeTree(C, R, pine ? 3 + (((n * 90) | 0) % 2) : ((n * 90) | 0) % 3, 0.8 + hash(n * 77) * 0.45, 1),
      );
    }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 6.28,
      F = campfire(),
      p = nearestStandable(F.x + Math.cos(a) * 2, F.z + Math.sin(a) * 2, 2) || hearth(),
      f = addFolk(p.c, p.r);
    f.yaw = f.turn = Math.atan2(F.x - f.x, F.z - f.z);
  }
  terrain.shaped++;
}

/** @type {(c: number, r: number, v: number, s: number, g: number) => Tree} */
export const makeTree = (c, r, v, s, g) => ({
  c,
  r,
  x: c + 0.5 + (hash(c * 5.1 + r) - 0.5) * 0.5,
  z: r + 0.5 + (hash(r * 3.3 + c) - 0.5) * 0.5,
  y: ground[ix(c, r)],
  v,
  s,
  g,
});
