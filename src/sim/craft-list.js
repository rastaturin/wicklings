import { GOODS } from '../data/goods.js';
import { recipeFor } from '../data/recipes.js';
import { state } from './state.js';

/** Everything being made, for the lists on screen */
export const craftList = () =>
  state.buildings.flatMap((building) =>
    building.done && building.making ? [underWay(building, building.making)] : [],
  );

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
  return missing.length
    ? 'Fetching ' + missing.map((good) => GOODS[good].toLowerCase()).join(', ')
    : 'Waiting for a free helper';
}
