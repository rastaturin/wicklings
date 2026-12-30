import { BUILDINGS } from '../data/buildings.js';
import { GOODS } from '../data/goods.js';
import { recipeFor } from '../data/recipes.js';
import { canMakeAt, takesOrders } from './crafting.js';
import { hearth, state } from './state.js';
import { available } from './stock.js';

/** Everything ordered or under way, for the lists on screen */
export const craftList = () =>
  state.buildings
    .filter(takesOrders)
    .flatMap((building) => [
      ...(building.making ? [underWay(building, building.making)] : []),
      ...building.queue.map((id, i) => ordered(building, id, i)),
    ]);

/** @type {(good: string) => string} */
const nameOf = (good) => GOODS[good].toLowerCase();

/**
 * @param {Building} building
 * @param {string} id
 * @returns {CraftEntry}
 */
function underWay(building, id) {
  const atWork = !!building.crafting && building.busy > 0;
  return {
    building,
    id,
    place: 'now',
    part: building.crafting ? building.part || 0 : 0,
    state: atWork ? 'work' : 'wait',
    text: building.crafting
      ? `${building.maker ? building.maker.name : 'Someone'} is ${atWork ? 'making it' : 'on the way'}`
      : waitsFor(building, id),
  };
}

/**
 * @param {Building} building
 * @param {string} id
 */
function waitsFor(building, id) {
  const uses = recipeFor(id).in,
    missing = Object.keys(uses).filter((good) => (building.stock[good] || 0) < uses[good]);
  return missing.length ? 'Fetching ' + missing.map(nameOf).join(', ') : 'Waiting for a free helper';
}

/**
 * @param {Building} building
 * @param {string} id
 * @param {number} place
 * @returns {CraftEntry}
 */
function ordered(building, id, place) {
  const recipe = recipeFor(id),
    uses = recipe.in;
  if (recipe.with && !canMakeAt(building, recipe))
    return {
      building,
      id,
      place,
      part: 0,
      state: 'short',
      text: `Needs ${BUILDINGS[recipe.with].name.toLowerCase()} here`,
    };
  const missing = Object.keys(uses)
    .filter((good) => available(hearth(), good) < uses[good])
    .map((good) => `${uses[good]} ${nameOf(good)}${state.wanted.has(good) ? ' (being made)' : ''}`);
  return {
    building,
    id,
    place,
    part: 0,
    state: missing.length ? 'short' : 'next',
    text: missing.length ? `Needs ${missing.join(', ')}` : 'Next in line',
  };
}
