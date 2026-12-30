import { BUILDINGS } from '../data/buildings.js';
import { GOODS } from '../data/goods.js';
import { ALWAYS_KEPT, RECIPES, recipeFor } from '../data/recipes.js';
import { fitted } from './addons.js';
import { emit } from './events.js';
import { canReach, isHome } from './geometry.js';
import { hearth, state } from './state.js';
import {
  add,
  available,
  hasAll,
  looseGoods,
  recordFlow,
  release,
  reserve,
  spendsLastLogs,
  totalOf,
  useUp,
} from './stock.js';

/** Whether this kind of building makes it, and has the add-on for it
 * @type {(building: Building, recipe: Recipe) => boolean} */
export const canMakeAt = (building, recipe) =>
  building.type === recipe.at && (!recipe.with || fitted(building) === recipe.with);

/** Whether things are made here from recipes: at a station, or by hand at the hearth
 * @type {(building: Building) => boolean} */
export const makesThings = (building) =>
  building.done && (building.type === 'hearth' || !!BUILDINGS[building.type].station);

/* ---------- what to make next ----------
 * Nobody orders anything. What the player plans needs goods, see missing-parts.js, and the stations make them.
 */

/**
 * Whether the hearth has everything for it, besides what other stations are still to get from there
 * @param {Building} building
 * @param {Recipe} recipe
 */
const canPay = (building, { in: uses }) =>
  Object.keys(uses).every((good) => available(hearth(), good) - spokenFor(good, building) >= uses[good]);

/**
 * How much of a good the other stations have chosen to use, but do not have yet
 * @param {string} good
 * @param {Building} building
 */
const spokenFor = (good, building) =>
  state.buildings.reduce((sum, other) => {
    if (other === building || !other.making || other.crafting || !isHome(other)) return sum;
    const uses = recipeFor(other.making).in[good] || 0,
      here = other.type === 'hearth' ? 0 : (other.stock[good] || 0) + (other.incoming[good] || 0);
    return sum + Math.max(0, uses - here);
  }, 0);

/**
 * What a station is making, or else what it should make now. It stays with the choice until that is made.
 * @param {Building} building
 * @returns {Recipe | null}
 */
export function chooseRecipe(building) {
  if (building.making) {
    const recipe = recipeFor(building.making);
    if (!isStuck(building, recipe)) return recipe;
    building.making = null;
  }
  building.making = (neededRecipe(building) || recipeToKeep(building))?.id || null;
  return building.making ? recipeFor(building.making) : null;
}

/**
 * Whether something for what it was going to make can no longer be brought here
 * @param {Building} building
 * @param {Recipe} recipe
 */
const isStuck = (building, recipe) =>
  !building.crafting && (!canMakeAt(building, recipe) || lacksParts(building, recipe));

/** @type {(building: Building, recipe: Recipe) => boolean} */
const lacksParts = (building, { in: uses }) =>
  building.type !== 'hearth' &&
  Object.keys(uses).some(
    (good) =>
      (building.stock[good] || 0) + (building.incoming[good] || 0) + looseGoods(good, building) < uses[good],
  );

/**
 * Ladders for a trail, or a part that something else is waiting for
 * @param {Building} building
 */
function neededRecipe(building) {
  const ladder = recipeFor('ladder');
  if (
    building.type === ladder.at &&
    laddersShort() > available(hearth(), 'ladder') &&
    canPay(building, ladder)
  )
    return ladder;
  return RECIPES.find(
    (recipe) => state.wanted.has(recipe.id) && canMakeAt(building, recipe) && canPay(building, recipe),
  );
}

const laddersShort = () =>
  state.trails.reduce(
    (sum, { need, stock, incoming }) =>
      sum + Math.max(0, (need.ladder || 0) - (stock.ladder || 0) - (incoming.ladder || 0)),
    0,
  );

/**
 * Something the village always keeps in store. It must not use up the logs for a woodcutter.
 * @param {Building} building
 */
const recipeToKeep = (building) =>
  RECIPES.find(
    (recipe) =>
      canMakeAt(building, recipe) &&
      totalOf(recipe.id) < (ALWAYS_KEPT[building.type]?.[recipe.id] || 0) &&
      canPay(building, recipe) &&
      !spendsLastLogs(recipe.in),
  ) || null;

/* ---------- making it ---------- */

/**
 * Finds something to make for which everything is at hand
 * @param {Folk} person
 * @returns {boolean}
 */
export function startCraft(person) {
  for (const building of state.buildings) {
    if (!makesThings(building) || building.crafting || !canReach(person, building)) continue;
    const recipe = chooseRecipe(building);
    if (!recipe) continue;
    if (hasAll(building, recipe.in)) {
      craft(person, building, recipe);
      return true;
    }
    if (building.type === 'hearth') building.making = null;
  }
  return false;
}

/**
 * @param {Folk} person
 * @param {Building} building
 * @param {Recipe} recipe
 */
function craft(person, building, recipe) {
  reserve(building, recipe.in);
  building.crafting = true;
  building.maker = person;
  building.part = 0;
  let used = false;
  const leave = () => {
    building.crafting = false;
    building.maker = null;
  };
  person.task = {
    refs: [building],
    says: 'Making ' + GOODS[recipe.id].toLowerCase(),
    craft: building,
    undo() {
      leave();
      if (!used) release(building, recipe.in);
    },
    steps: [
      { go: building },
      {
        work: recipe.sec / (BUILDINGS[fitted(building)]?.speed || 1),
        act: building.type === 'kiln' ? 'tend' : 'hammer',
        trade: 'craft',
        tick(part) {
          building.busy = 0.3;
          building.part = part;
        },
      },
      {
        do() {
          used = true;
          leave();
          building.making = null;
          useUp(building, recipe.in);
          if (!state.made[recipe.id]) emit('say', `The first ${GOODS[recipe.id].toLowerCase()}!`);
          add(building.stock, recipe.id, recipe.makes);
          recordFlow(recipe.id, recipe.makes);
          emit('sound', 'make');
        },
      },
    ],
  };
}
