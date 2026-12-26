import { RECIPES, recipeFor } from '../data/recipes.js';
import { isHome } from './geometry.js';
import { state } from './state.js';
import { totalOf } from './stock.js';

const DEEPEST = 6; // parts of parts of parts

/**
 * Works out which parts to make because something that was ordered needs them, and the parts of those parts.
 * The great lens is never made unasked.
 */
export function planMissingParts() {
  state.wanted = new Set();
  /** @type {Goods} */
  const needed = {};
  /** @type {Goods} */
  const planned = {};
  const ask = (/** @type {string} */ good, /** @type {number} */ n, /** @type {number} */ depth) => {
    needed[good] = (needed[good] || 0) + n;
    const short = needed[good] - totalOf(good) - (planned[good] || 0);
    if (short <= 0 || depth > DEEPEST) return;
    const recipe = RECIPES.find((other) => other.id === good);
    if (!recipe) return;
    const rounds = Math.ceil(short / recipe.makes);
    planned[good] = (planned[good] || 0) + rounds * recipe.makes;
    if (good !== 'lens') state.wanted.add(good);
    for (const part in recipe.in) ask(part, recipe.in[part] * rounds, depth + 1);
  };
  for (const building of state.buildings) {
    for (const id of building.queue) {
      const uses = recipeFor(id).in;
      for (const good in uses) ask(good, uses[good], 0);
    }
    if (building.done || building.type === 'chest' || !isHome(building)) continue;
    for (const good in building.need) {
      if (good === 'lens') continue;
      const here = (building.stock[good] || 0) + (building.incoming[good] || 0);
      ask(good, Math.max(0, building.need[good] - here), 0);
    }
  }
}
