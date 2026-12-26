import { BUILDINGS } from '../data/buildings.js';
import { GOODS, HEAVY } from '../data/goods.js';
import { recipeFor } from '../data/recipes.js';
import { chooseRecipe } from './crafting.js';
import { gather } from './gathering.js';
import { canReach, distance } from './geometry.js';
import { hearth, state } from './state.js';
import { add, available, release, reserve, takeOut } from './stock.js';

const ALL = 1e9;

/**
 * Finds something to carry: first what somebody waits for, then what has been made
 * @param {Folk} person
 * @returns {boolean}
 */
export function haul(person) {
  takeBarrow(person);
  return supplySites(person) || bringFinishedGoods(person) || gather(person);
}

/**
 * @param {Folk} person
 */
function takeBarrow(person) {
  const home = hearth();
  if (person.role !== 'carrier' || person.barrow || available(home, 'barrow') <= 0) return;
  add(home.stock, 'barrow', -1);
  person.barrow = true;
}

/* ---------- to where goods are needed ---------- */

/**
 * In order: trails, building sites, workplaces, the lantern, the barge
 * @param {Folk} person
 * @returns {boolean}
 */
function supplySites(person) {
  const { buildings, trails } = state;
  const isSite = (/** @type {Building} */ b) => !b.done && b.type !== 'chest';
  return (
    trails.some((trail) => supply(person, trail, trail.need)) ||
    buildings.some((b) => isSite(b) && b.type !== 'lantern' && supply(person, b, b.need)) ||
    buildings.some((b) => b.done && supply(person, b, needsForWork(b))) ||
    buildings.some((b) => isSite(b) && b.type === 'lantern' && supply(person, b, b.need)) ||
    buildings.some((b) => b.done && b.type === 'dock' && supply(person, b, goodsForSale(b)))
  );
}

/**
 * What a workplace should have at hand: one order at a station, two rounds elsewhere
 * @param {Building} building
 * @returns {Goods}
 */
function needsForWork(building) {
  const spec = BUILDINGS[building.type];
  if (spec.station) return chooseRecipe(building)?.in || {};
  /** @type {Goods} */
  const needs = {};
  for (const good in spec.in) needs[good] = spec.in[good] * 2;
  return needs;
}

/** @type {(dock: Building) => Goods} */
function goodsForSale(dock) {
  /** @type {Goods} */
  const goods = {};
  for (const good in dock.orders) if (dock.orders[good] < 0) goods[good] = -dock.orders[good];
  return goods;
}

/**
 * Brings the first thing that a place still lacks
 * @param {Folk} person
 * @param {Building | Trail} site
 * @param {Goods} needs
 * @returns {boolean}
 */
function supply(person, site, needs) {
  if (!canReach(person, site)) return false;
  for (const good in needs) {
    const lacks = needs[good] - (site.stock[good] || 0) - (site.incoming[good] || 0);
    const source = lacks > 0 && findSource(person, good, site);
    if (source) {
      carry(person, good, source, site, lacks);
      return true;
    }
  }
  return false;
}

/**
 * The place to take a good from that makes the shortest way
 * @param {Folk} person
 * @param {string} good
 * @param {Site} to
 * @returns {Building | null}
 */
function findSource(person, good, to) {
  let best = null,
    shortest = 1e9;
  for (const building of state.buildings) {
    if (building === to || !canTakeFrom(person, building, good)) continue;
    const far = distance(building, to) + distance(person, building) * 0.5;
    if (far < shortest) {
      shortest = far;
      best = building;
    }
  }
  return best;
}

/* ---------- to the hearth ---------- */

/**
 * @param {Folk} person
 * @returns {boolean}
 */
function bringFinishedGoods(person) {
  const home = hearth();
  let from = null,
    most = 0,
    what = '';
  for (const building of state.buildings) {
    if (building === home) continue;
    const first = BUILDINGS[building.type].station ? 20 : 0; // finished gear comes home first
    for (const good in building.stock) {
      const n = available(building, good) + first;
      if (n <= most || !canTakeFrom(person, building, good)) continue;
      most = n;
      from = building;
      what = good;
    }
  }
  if (!from) return false;
  carry(person, what, from, home, ALL);
  return true;
}

/* ---------- both ---------- */

/**
 * @param {Folk} person
 * @param {Building} building
 * @param {string} good
 */
const canTakeFrom = (person, building, good) =>
  building.done &&
  building.type !== 'lantern' &&
  !isKept(building, good) &&
  available(building, good) > 0 &&
  canReach(person, building);

/**
 * Whether a place needs a good for itself
 * @param {Building} building
 * @param {string} good
 * @returns {boolean}
 */
function isKept(building, good) {
  if (building.type === 'hearth' || building.type === 'pile') return false;
  if (building.type === 'dock') return building.orders[good] < 0;
  const spec = BUILDINGS[building.type],
    uses = spec.station ? building.making && recipeFor(building.making).in : spec.in;
  return !!(uses && uses[good]);
}

/**
 * @param {Folk} person
 * @param {string} good
 * @param {Building} from
 * @param {Building | Trail} to
 * @param {number} want
 */
function carry(person, good, from, to, want) {
  const load = person.barrow ? 8 : HEAVY[good] ? 2 : 4,
    n = Math.max(1, Math.min(load, available(from, good), want));
  reserve(from, { [good]: n });
  add(to.incoming, good, n);
  let took = false,
    gave = false;
  person.task = {
    refs: [from, to],
    says: `Carrying ${GOODS[good].toLowerCase()} to ${'cells' in to ? 'a trail' : 'the ' + BUILDINGS[to.type].name.toLowerCase()}`,
    undo() {
      if (!took) release(from, { [good]: n });
      if (!gave) add(to.incoming, good, -n);
    },
    steps: [
      { go: from },
      {
        do() {
          took = true;
          takeOut(from, { [good]: n });
          person.carry = good;
          person.carryCount = n;
        },
      },
      { go: to },
      {
        do() {
          gave = true;
          add(to.incoming, good, -n);
          add(to.stock, good, n);
          person.carry = null;
        },
      },
    ],
  };
}
