import { DAY } from '../data/balance.js';
import { BUILDINGS } from '../data/buildings.js';
import { recipeFor } from '../data/recipes.js';
import { hearth, state } from './state.js';

/** @type {(b: Site, r: string) => number} */
export const available = (site, good) => (site.stock[good] || 0) - (site.reserved[good] || 0);

/** @type {(o: Record<string, number>, r: string | number, n: number) => void} */
export const add = (o, r, n) => {
  o[r] = (o[r] || 0) + n;
};

/** @type {(good: string) => number} */
export const inStore = (good) => hearth().stock[good] || 0;

/** @type {(goods: Goods) => number} */
export const sumOf = (goods) => Object.values(goods).reduce((sum, n) => sum + n, 0);

/* ---------- goods that somebody is about to use ---------- */

/** @type {(site: Site, goods: Goods) => boolean} */
export const hasAll = (site, goods) =>
  Object.keys(goods).every((good) => available(site, good) >= goods[good]);

/**
 * Promises goods to a task, so that nobody else takes them
 * @param {Site} site
 * @param {Goods} goods
 */
export function reserve(site, goods) {
  for (const good in goods) add(site.reserved, good, goods[good]);
}

/**
 * Gives back what reserve() promised
 * @param {Site} site
 * @param {Goods} goods
 */
export function release(site, goods) {
  for (const good in goods) add(site.reserved, good, -goods[good]);
}

/**
 * Takes away what reserve() promised, to be carried or worn
 * @param {Site} site
 * @param {Goods} goods
 */
export function takeOut(site, goods) {
  release(site, goods);
  for (const good in goods) add(site.stock, good, -goods[good]);
}

/**
 * Takes away what reserve() promised, for good
 * @param {Site} site
 * @param {Goods} goods
 */
export function useUp(site, goods) {
  takeOut(site, goods);
  for (const good in goods) recordFlow(good, -goods[good]);
}

/* ---------- goods that anybody may fetch ---------- */

/**
 * Whether a place needs a good for itself
 * @param {Building} building
 * @param {string} good
 * @returns {boolean}
 */
export function isKept(building, good) {
  if (building.type === 'hearth' || building.type === 'pile') return false;
  if (building.type === 'dock') return building.orders[good] < 0;
  const spec = BUILDINGS[building.type],
    uses = spec.station ? building.making && recipeFor(building.making).in : spec.in;
  return !!(uses && uses[good]);
}

/** @type {(building: Building, good: string) => boolean} */
export const canSpare = (building, good) =>
  building.done && building.type !== 'lantern' && !isKept(building, good) && available(building, good) > 0;

/**
 * How much of a good could still be brought to a building, with what is on its way to the hearth
 * @param {string} good
 * @param {Building} to
 */
export const looseGoods = (good, to) =>
  state.buildings.reduce(
    (sum, building) => (building !== to && canSpare(building, good) ? sum + available(building, good) : sum),
    hearth().incoming[good] || 0,
  );

/* ---------- what was made and used ---------- */

// A running record of what was made and used over the last day, in ten slices
/**
 * @param {string} good
 * @param {number} n
 */
export function recordFlow(good, n) {
  const q = (state.flow[good] = state.flow[good] || { up: Array(10).fill(0), down: Array(10).fill(0) }),
    i = Math.floor(state.age / (DAY / 10)) % 10;
  if (n > 0) {
    q.up[i] += n;
    state.made[good] = 1;
  } else q.down[i] -= n;
}

export function turnSlice() {
  const i = Math.floor(state.age / (DAY / 10));
  if (i === state.sliced) return;
  state.sliced = i;
  for (const good in state.flow) state.flow[good].up[i % 10] = state.flow[good].down[i % 10] = 0;
}

/** @type {(r: string) => [made: number, used: number]} */
export const flowPerDay = (good) => {
  const q = state.flow[good],
    a = (/** @type {number[]} */ v) => v.reduce((x, y) => x + y, 0);
  return q ? [a(q.up), a(q.down)] : [0, 0];
};

export const mealsInStore = () => (hearth().stock.bread || 0) + (hearth().stock.berry || 0) * 0.5;

/** @type {(r: string) => number} */
export const totalOf = (good) =>
  state.buildings.reduce(
    (n, building) => n + (building.done && building.type !== 'lantern' ? building.stock[good] || 0 : 0),
    0,
  ) + state.folk.reduce((n, person) => n + (person.carry === good ? person.carryCount : 0), 0);

// Until a woodcutter stands, the logs it takes to build one are spoken for. Without them nobody could ever fell a tree.
const WOODCUTTER_LOGS = BUILDINGS.wood.cost?.log || 0;
const woodcutterStands = () => state.buildings.some((building) => building.type === 'wood' && building.done);
export const shortOfLogs = () => !woodcutterStands() && totalOf('log') < WOODCUTTER_LOGS;
/** @type {(uses: Goods) => boolean} */
export const spendsLastLogs = (uses) =>
  !!uses.log && !woodcutterStands() && available(hearth(), 'log') - uses.log < WOODCUTTER_LOGS;
