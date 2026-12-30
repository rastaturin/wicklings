import { BUILDINGS } from '../data/buildings.js';
import { GOODS } from '../data/goods.js';
import { RECIPES, recipeFor } from '../data/recipes.js';
import { fitted } from './addons.js';
import { emit } from './events.js';
import { canReach, isHome } from './geometry.js';
import { planMissingParts } from './missing-parts.js';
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
import { dropTask } from './tasks.js';

/** @type {(id: string) => Building | undefined} */
export const stationFor = (id) => stationsFor(id)[0];

/** @type {(id: string) => Building[]} */
const stationsFor = (id) =>
  state.buildings.filter((building) => building.done && canMakeAt(building, recipeFor(id)));

/** Whether this kind of building makes it, and has the add-on for it
 * @type {(building: Building, recipe: Recipe) => boolean} */
export const canMakeAt = (building, recipe) =>
  building.type === recipe.at && (!recipe.with || fitted(building) === recipe.with);

/** Whether things are made here to order: at a station, or by hand at the hearth
 * @type {(building: Building) => boolean} */
export const takesOrders = (building) =>
  building.done && (building.type === 'hearth' || !!BUILDINGS[building.type].station);

/* ---------- what the player orders ---------- */

/**
 * Orders one round of a good
 * @param {string} id
 * @returns {boolean} false when there is nowhere to make it yet
 */
export function orderGood(id) {
  // the station with the shortest line
  const [station] = stationsFor(id).sort((a, b) => a.queue.length - b.queue.length);
  if (!station) return false;
  station.queue.push(id);
  planMissingParts();
  return true;
}

/**
 * Changes how many of a good the village always keeps in store
 * @param {string} id
 * @param {number} rounds how many rounds more, or fewer when below 0
 * @returns {boolean} false when there is nowhere to make it yet
 */
export function keepInStore(id, rounds) {
  const station = stationFor(id);
  if (!station) return false;
  const n = Math.max(0, (station.auto[id] || 0) + rounds * recipeFor(id).makes);
  if (n) station.auto[id] = n;
  else delete station.auto[id];
  return true;
}

/* ---------- what to make next ----------
 * An order of the player waits in `queue`. When its turn comes it moves to `making`, with `ordered` set, and it is
 * done only once the good is made or the player cancels it. Until then it can always go back in line: see putOff().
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
    putOff(building);
  }
  const order = building.queue.findIndex(
    (id) => canMakeAt(building, recipeFor(id)) && canPay(building, recipeFor(id)),
  );
  if (order >= 0) {
    [building.making] = building.queue.splice(order, 1);
    building.ordered = true;
  } else building.making = (neededRecipe(building) || recipeToKeep(building))?.id || null;
  return building.making ? recipeFor(building.making) : null;
}

/**
 * Stops making something for now. An order of the player goes back to the front of the line.
 * @param {Building} building
 */
function putOff(building) {
  if (building.making && building.ordered) building.queue.unshift(building.making);
  nothingToMake(building);
}

/** @param {Building} building */
function nothingToMake(building) {
  building.making = null;
  building.ordered = false;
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
 * Something the player always wants in store. It must not use up the logs for a woodcutter.
 * @param {Building} building
 */
const recipeToKeep = (building) =>
  RECIPES.find(
    (recipe) =>
      canMakeAt(building, recipe) &&
      building.auto[recipe.id] &&
      totalOf(recipe.id) < building.auto[recipe.id] &&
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
    if (!takesOrders(building) || building.crafting || !canReach(person, building)) continue;
    const recipe = chooseRecipe(building);
    if (!recipe) continue;
    if (hasAll(building, recipe.in)) {
      craft(person, building, recipe);
      return true;
    }
    if (building.type === 'hearth') putOff(building);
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
          nothingToMake(building);
          useUp(building, recipe.in);
          add(building.stock, recipe.id, recipe.makes);
          recordFlow(recipe.id, recipe.makes);
          emit('sound', 'make');
          if (!building.auto[recipe.id]) emit('say', `Made ${GOODS[recipe.id].toLowerCase()}`);
        },
      },
    ],
  };
}

/**
 * Cancels an order by its place in the queue, or what is being made now
 * @param {Building} building
 * @param {number | 'now'} [i]
 */
export function cancelCraft(building, i) {
  if (i !== undefined && i !== 'now') {
    building.queue.splice(i, 1);
    return;
  }
  const person = building.maker;
  if (person && person.task && person.task.craft === building) dropTask(person);
  nothingToMake(building);
  building.crafting = false;
}
