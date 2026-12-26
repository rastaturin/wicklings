// A village without a screen. Each test file runs in a process of its own, and newGame() starts afresh within it.
import { updateWorld } from '../src/sim/update.js';
import { newWorld } from '../src/sim/new-world.js';
import { hearth, state } from '../src/sim/state.js';
import { addBuilding, canBuild, placeBuilding } from '../src/sim/buildings.js';
import { plot } from '../src/sim/plot.js';
import { deepenQuarry } from '../src/sim/veins.js';
import { addTrail } from '../src/sim/trails.js';
import { distancesFrom } from '../src/world/paths.js';
import { planTrail } from '../src/world/trail-plan.js';
import { canStand } from '../src/world/grid.js';

export { hearth, state };

const FRAME = 1 / 30; // the step the game itself uses

export function newGame(seed = 1) {
  newWorld(seed);
  return state;
}

/** Plays on for some seconds, or until something is true. Says whether it became true. */
export function play(seconds, until) {
  for (let t = 0; t < seconds; t += FRAME) {
    updateWorld(FRAME);
    if (until && until()) return true;
  }
  return !until;
}

/** Sets what the hearth holds; what is not named is gone */
export function store(goods) {
  hearth().stock = { ...goods };
}

export function give(goods) {
  for (const k in goods) hearth().stock[k] = (hearth().stock[k] || 0) + goods[k];
}

/** The nearest place around (x, z) where a building may stand */
export function findPlace(type, x, z) {
  for (let far = 0; far < 25; far++)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2,
        p = canBuild(type, x + Math.cos(a) * far, z + Math.sin(a) * far);
      if (!p.error && distancesFrom(hearth().c, hearth().r)[p.r * 170 + p.c] >= 0) return p;
    }
  throw new Error(`no place for ${type} near ${x}, ${z}`);
}

/** Marks out a building for the people to build */
export const plan = (type, x = 60, z = 90) => placeBuilding(type, findPlace(type, x, z));

/** Puts up a finished building, with no work and no materials */
export function ready(type, x = 60, z = 90) {
  const b = plan(type, x, z);
  b.done = true;
  b.progress = 1;
  if (type === 'mine') deepenQuarry(b);
  return b;
}

/** Plans a trail the way dragging does */
export const drawTrail = (x0, z0, x1, z1) => planTrail(x0, z0, x1, z1, distancesFrom(hearth().c, hearth().r));

export function startTrail(...ends) {
  const p = drawTrail(...ends);
  if (p.error) throw new Error(p.error);
  return addTrail(p);
}

export const reachable = (c, r) => distancesFrom(hearth().c, hearth().r)[r * 170 + c] >= 0;

export { addBuilding, canStand, plot };
