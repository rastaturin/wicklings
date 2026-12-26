import { BUILDINGS } from '../data/buildings.js';
import { GOODS } from '../data/goods.js';
import { RECIPES, recipeFor } from '../data/recipes.js';
import { emit } from './events.js';
import { canReach } from './geometry.js';
import { hearth, state } from './state.js';
import {
  add,
  available,
  hasAll,
  recordFlow,
  release,
  reserve,
  spendsLastLogs,
  totalOf,
  useUp,
} from './stock.js';
import { dropTask } from './tasks.js';

/** @type {(id: string) => Building | undefined} */
export const stationFor = (id) =>
  state.buildings.find((building) => building.type === recipeFor(id).at && building.done);

/** Whether things are made here to order: at a station, or by hand at the hearth
 * @type {(building: Building) => boolean} */
export const takesOrders = (building) =>
  building.done && (building.type === 'hearth' || !!BUILDINGS[building.type].station);

/* ---------- what to make next ---------- */

/** @type {(recipe: Recipe) => boolean} */
const canPay = (recipe) => hasAll(hearth(), recipe.in);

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
  const recipe = orderedRecipe(building) || neededRecipe(building) || recipeToKeep(building);
  if (recipe) building.making = recipe.id;
  return recipe;
}

/**
 * Whether what it was going to make has run short of something everywhere
 * @param {Building} building
 * @param {Recipe} recipe
 */
const isStuck = (building, { in: uses }) =>
  !building.crafting &&
  building.type !== 'hearth' &&
  Object.keys(uses).some(
    (good) =>
      (building.stock[good] || 0) + (building.incoming[good] || 0) < uses[good] && totalOf(good) < uses[good],
  );

/**
 * The first order of the player that can be paid for. It leaves the queue.
 * @param {Building} building
 */
function orderedRecipe(building) {
  const i = building.queue.findIndex((id) => canPay(recipeFor(id)));
  return i < 0 ? null : recipeFor(building.queue.splice(i, 1)[0]);
}

/**
 * Ladders for a trail, or a part that something else is waiting for
 * @param {Building} building
 */
function neededRecipe(building) {
  const ladder = recipeFor('ladder');
  if (building.type === ladder.at && laddersShort() > available(hearth(), 'ladder') && canPay(ladder))
    return ladder;
  return RECIPES.find(
    (recipe) => recipe.at === building.type && state.wanted.has(recipe.id) && canPay(recipe),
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
const recipeToKeep = ({ type, auto }) =>
  RECIPES.find(
    (recipe) =>
      recipe.at === type &&
      auto[recipe.id] &&
      totalOf(recipe.id) < auto[recipe.id] &&
      canPay(recipe) &&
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
        work: recipe.sec,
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
  building.making = null;
  building.crafting = false;
}
