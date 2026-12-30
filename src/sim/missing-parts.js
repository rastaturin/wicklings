import { RECIPES } from '../data/recipes.js';
import { isHome } from './geometry.js';
import { state } from './state.js';
import { totalOf } from './stock.js';
import { tierNeed } from './trails.js';
import { wantsNow } from './wants.js';
import { tierOf } from './tools.js';

const DEEPEST = 8; // parts of parts of parts
const STEEL = 3;

/** Works out what to make because the player has planned something that needs it, and the parts of those parts. */
export function planMissingParts() {
  state.wanted = new Set();
  /** @type {Goods} */
  const needed = {};
  /** @type {Goods} */
  const planned = {};
  const ask = (/** @type {string} */ good, /** @type {number} */ n, /** @type {number} */ depth = 0) => {
    needed[good] = (needed[good] || 0) + n;
    const short = needed[good] - totalOf(good) - (planned[good] || 0);
    if (short <= 0 || depth > DEEPEST) return;
    const recipe = RECIPES.find((other) => other.id === good);
    if (!recipe) return;
    const rounds = Math.ceil(short / recipe.makes);
    planned[good] = (planned[good] || 0) + rounds * recipe.makes;
    state.wanted.add(good);
    for (const part in recipe.in) ask(part, recipe.in[part] * rounds, depth + 1);
  };
  for (const building of state.buildings) {
    if (building.type === 'dock') {
      for (const good in building.orders) if (building.orders[good] < 0) ask(good, -building.orders[good]);
    }
    if (wantsSteelPick(building)) ask('pick' + STEEL, 1);
    if (building.done || building.type === 'chest' || !isHome(building)) continue;
    for (const good in building.need) {
      const here = (building.stock[good] || 0) + (building.incoming[good] || 0);
      ask(good, Math.max(0, building.need[good] - here));
    }
  }
  for (const { good, n } of wantsNow()) ask(good, n);
  if (state.trails.some(waitsForSteel)) ask('pick' + STEEL, 1);
}

/** Glowstone is the one thing that nothing softer breaks
 * @type {(building: Building) => boolean} */
const wantsSteelPick = (building) =>
  building.type === 'mine' &&
  building.done &&
  building.left.glow > 0 &&
  isHome(building) &&
  !state.folk.some((person) => person.job === building && tierOf(person) >= STEEL);

/** @type {(trail: Trail) => boolean} */
const waitsForSteel = (trail) =>
  tierNeed(trail) >= STEEL &&
  !trail.crew &&
  !state.folk.some((person) => !person.job && tierOf(person) >= STEEL);
