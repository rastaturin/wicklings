import { BUILDINGS } from '../data/buildings.js';
import { GOODS } from '../data/goods.js';
import { RECIPES, recipeFor } from '../data/recipes.js';
import { emit } from './events.js';
import { canReach, isHome } from './geometry.js';
import { hearth, state } from './state.js';
import { add, available, recordFlow, spendsLastLogs, totalOf } from './stock.js';
import { dropTask } from './tasks.js';

/* ---------- crafting ---------- */
/** @type {(id: string) => Building | undefined} */
export const stationFor = (id) =>
  state.buildings.find((building) => building.type === recipeFor(id).at && building.done);
/** @type {(r: Recipe) => boolean} */
const canPay = (recipe) =>
  Object.keys(recipe.in).every((good) => available(hearth(), good) >= recipe.in[good]);

export function planMissingParts() {
  state.wanted = new Set();
  /** @type {Goods} */
  const need = {};
  /** @type {Goods} */
  const seen = {};
  const ask = (/** @type {string} */ good, /** @type {number} */ n, /** @type {number} */ d) => {
    need[good] = (need[good] || 0) + n;
    const short = need[good] - totalOf(good) - (seen[good] || 0);
    if (short <= 0 || d > 6) return;
    const recipe = RECIPES.find((recipe) => recipe.id === good);
    if (!recipe) return;
    const k = Math.ceil(short / recipe.makes);
    seen[good] = (seen[good] || 0) + k * recipe.makes;
    if (good !== 'lens') state.wanted.add(good);
    for (const good in recipe.in) ask(good, recipe.in[good] * k, d + 1);
  };
  for (const building of state.buildings) {
    for (const id of building.queue)
      for (const good in recipeFor(id).in) ask(good, recipeFor(id).in[good], 0);
    if (!building.done && building.type !== 'chest' && isHome(building))
      for (const good in building.need)
        if (good !== 'lens')
          ask(
            good,
            Math.max(0, building.need[good] - (building.stock[good] || 0) - (building.incoming[good] || 0)),
            0,
          );
  }
}

/**
 * @param {Building} building
 * @returns {Recipe | null}
 */
export function nextRecipe(building) {
  if (building.making) {
    const recipe = recipeFor(building.making);
    if (
      !building.crafting &&
      building.type !== 'hearth' &&
      Object.keys(recipe.in).some(
        (good) =>
          (building.stock[good] || 0) + (building.incoming[good] || 0) < recipe.in[good] &&
          totalOf(good) < recipe.in[good],
      )
    )
      building.making = null;
    else return recipe;
  }
  const q = building.queue.findIndex((id) => canPay(recipeFor(id)));
  if (q >= 0) {
    building.making = building.queue.splice(q, 1)[0];
    return recipeFor(building.making);
  }
  const short = state.trails.reduce(
    (n, trail) =>
      n + Math.max(0, (trail.need.ladder || 0) - (trail.stock.ladder || 0) - (trail.incoming.ladder || 0)),
    0,
  ); // trails ask for their own ladders
  if (building.type === 'bench' && short > available(hearth(), 'ladder') && canPay(recipeFor('ladder'))) {
    building.making = 'ladder';
    return recipeFor('ladder');
  }
  const other = RECIPES.find(
    (recipe) => recipe.at === building.type && state.wanted.has(recipe.id) && canPay(recipe),
  );
  if (other) {
    building.making = other.id;
    return other;
  }
  // what is only kept in store must not use up the logs for a woodcutter
  const a = RECIPES.find(
    (recipe) =>
      recipe.at === building.type &&
      building.auto[recipe.id] &&
      totalOf(recipe.id) < building.auto[recipe.id] &&
      canPay(recipe) &&
      !spendsLastLogs(recipe.in),
  );
  if (a) {
    building.making = a.id;
    return a;
  }
  return null;
}

/**
 * @param {Folk} person
 * @returns {boolean}
 */
export function startCraft(person) {
  for (const building of state.buildings)
    if (
      building.done &&
      !building.crafting &&
      (building.type === 'hearth' || BUILDINGS[building.type].station) &&
      canReach(person, building)
    ) {
      const recipe = nextRecipe(building);
      if (!recipe) continue;
      if (!Object.keys(recipe.in).every((good) => available(building, good) >= recipe.in[good])) {
        if (building.type === 'hearth') building.making = null;
        continue;
      }
      for (const good in recipe.in) add(building.reserved, good, recipe.in[good]);
      building.crafting = true;
      building.maker = person;
      building.part = 0;
      let spent = false;
      person.task = {
        refs: [building],
        says: 'Making ' + GOODS[recipe.id].toLowerCase(),
        craft: building,
        undo() {
          building.crafting = false;
          building.maker = null;
          if (!spent) for (const good in recipe.in) add(building.reserved, good, -recipe.in[good]);
        },
        steps: [
          { go: building },
          {
            work: recipe.sec,
            act: building.type === 'kiln' ? 'tend' : 'hammer',
            trade: 'craft',
            tick(k) {
              building.busy = 0.3;
              building.part = k;
            },
          },
          {
            do() {
              spent = true;
              building.crafting = false;
              building.maker = null;
              building.making = null;
              for (const good in recipe.in) {
                add(building.reserved, good, -recipe.in[good]);
                add(building.stock, good, -recipe.in[good]);
                recordFlow(good, -recipe.in[good]);
              }
              add(building.stock, recipe.id, recipe.makes);
              recordFlow(recipe.id, recipe.makes);
              emit('sound', 'make');
              if (!building.auto[recipe.id]) emit('say', `Made ${GOODS[recipe.id].toLowerCase()}`);
            },
          },
        ],
      };
      return true;
    }
  return false;
}

/**
 * @param {Building} building
 * @param {number | 'now'} [i]
 */
export function cancelCraft(building, i) {
  // an order by its place in the queue, or what is on the bench now
  if (i !== undefined && i !== 'now') {
    building.queue.splice(i, 1);
    return;
  }
  const person = building.maker;
  if (person && person.task && person.task.craft === building) dropTask(person);
  building.making = null;
  building.crafting = false;
}

// Everything ordered or under way, for the list on screen
export function craftList() {
  const o = [];
  for (const building of state.buildings)
    if (building.done && (building.type === 'hearth' || BUILDINGS[building.type].station)) {
      if (building.making) {
        const recipe = recipeFor(building.making),
          no = Object.keys(recipe.in).filter((good) => (building.stock[good] || 0) < recipe.in[good]);
        o.push({
          b: building,
          id: building.making,
          i: 'now',
          part: building.crafting ? building.part || 0 : 0,
          state: building.crafting && building.busy > 0 ? 'work' : 'wait',
          text: building.crafting
            ? building.busy > 0
              ? `${building.maker ? building.maker.name : 'Someone'} is making it`
              : `${building.maker ? building.maker.name : 'Someone'} is on the way`
            : no.length
              ? 'Fetching ' + no.map((k) => GOODS[k].toLowerCase()).join(', ')
              : 'Waiting for a free helper',
        });
      }
      building.queue.forEach((id, i) => {
        const recipe = recipeFor(id),
          no = Object.keys(recipe.in).filter((good) => available(hearth(), good) < recipe.in[good]);
        o.push({
          b: building,
          id,
          i,
          part: 0,
          state: no.length ? 'short' : 'next',
          text: no.length
            ? `Needs ${no.map((k) => `${recipe.in[k]} ${GOODS[k].toLowerCase()}${state.wanted.has(k) ? ' (being made)' : ''}`).join(', ')}`
            : 'Next in line',
        });
      });
    }
  return o;
}
