import { BUILDINGS } from '../data/buildings.js';
import { GOODS, HEAVY } from '../data/goods.js';
import { recipeFor } from '../data/recipes.js';
import { nearestStandable } from '../world/paths.js';
import { nextRecipe } from './crafting.js';
import { canReach, distance } from './geometry.js';
import { random } from './random.js';
import { hearth, state } from './state.js';
import { add, available, recordFlow, shortOfLogs, totalOf } from './stock.js';
import { pickIn } from './tools.js';

/**
 * @param {Folk} person
 * @param {string} good
 * @param {Building} src
 * @param {Building | Trail} dst
 * @param {number} want
 */
function startHaul(person, good, src, dst, want) {
  const n = Math.max(1, Math.min(person.barrow ? 8 : HEAVY[good] ? 2 : 4, available(src, good), want));
  add(src.reserved, good, n);
  add(dst.incoming, good, n);
  let took = false,
    gave = false;
  person.task = {
    refs: [src, dst],
    says: `Carrying ${GOODS[good].toLowerCase()} to ${'cells' in dst ? 'a trail' : 'the ' + BUILDINGS[dst.type].name.toLowerCase()}`,
    undo() {
      if (!took) add(src.reserved, good, -n);
      if (!gave) add(dst.incoming, good, -n);
    },
    steps: [
      { go: src },
      {
        do() {
          took = true;
          add(src.reserved, good, -n);
          add(src.stock, good, -n);
          person.carry = good;
          person.carryCount = n;
        },
      },
      { go: dst },
      {
        do() {
          gave = true;
          add(dst.incoming, good, -n);
          add(dst.stock, good, n);
          person.carry = null;
        },
      },
    ],
  };
}

/** @type {(b: Building, r: string) => boolean} */
const canTakeFrom = (building, good) => {
  const spec = BUILDINGS[building.type];
  return (
    building.type === 'hearth' ||
    building.type === 'pile' ||
    (building.type === 'dock'
      ? !(building.orders[good] < 0)
      : spec.station
        ? !(building.making && recipeFor(building.making).in[good])
        : !(spec.in && spec.in[good]))
  );
};

/**
 * @param {Folk} person
 * @param {string} good
 * @param {Site} dst
 * @returns {Building | null}
 */
function findSource(person, good, dst) {
  let best = null,
    bd = 1e9;
  for (const building of state.buildings)
    if (
      building !== dst &&
      building.done &&
      building.type !== 'lantern' &&
      canTakeFrom(building, good) &&
      available(building, good) > 0 &&
      canReach(person, building)
    ) {
      const d = distance(building, dst) + distance(person, building) * 0.5;
      if (d < bd) {
        bd = d;
        best = building;
      }
    }
  return best;
}

/**
 * @param {Folk} person
 * @param {Building | Trail} site
 * @param {Goods} lim
 * @returns {boolean}
 */
function supplySite(person, site, lim) {
  if (!canReach(person, site)) return false;
  for (const good in lim) {
    const w = lim[good] - (site.stock[good] || 0) - (site.incoming[good] || 0);
    if (w > 0) {
      const building = findSource(person, good, site);
      if (building) {
        startHaul(person, good, building, site, w);
        return true;
      }
    }
  }
  return false;
}

/**
 * @param {Folk} person
 * @returns {boolean}
 */
export function carrying(person) {
  const home = hearth();
  if (person.role === 'carrier' && !person.barrow && available(home, 'barrow') > 0) {
    add(home.stock, 'barrow', -1);
    person.barrow = true;
  }
  for (const trail of state.trails) if (supplySite(person, trail, trail.need)) return true;
  for (const building of state.buildings)
    if (
      !building.done &&
      building.type !== 'chest' &&
      building.type !== 'lantern' &&
      supplySite(person, building, building.need)
    )
      return true;
  for (const building of state.buildings)
    if (building.done) {
      const spec = BUILDINGS[building.type];
      if (spec.station) {
        const recipe = nextRecipe(building);
        if (recipe && supplySite(person, building, recipe.in)) return true;
      } else if (spec.in) {
        /** @type {Goods} */
        const lim = {};
        for (const good in spec.in) lim[good] = spec.in[good] * 2;
        if (supplySite(person, building, lim)) return true;
      }
    }
  for (const building of state.buildings)
    if (!building.done && building.type === 'lantern' && supplySite(person, building, building.need))
      return true;
  for (const building of state.buildings)
    if (building.type === 'dock' && building.done) {
      /** @type {Goods} */
      const lim = {};
      for (const good in building.orders) if (building.orders[good] < 0) lim[good] = -building.orders[good];
      if (supplySite(person, building, lim)) return true;
    }
  let best = null,
    n = 0,
    good = '';
  for (const building of state.buildings)
    if (building.done && building !== home && building.type !== 'lantern')
      for (const item in building.stock)
        if (
          canTakeFrom(building, item) &&
          available(building, item) > 0 &&
          available(building, item) + (BUILDINGS[building.type].station ? 20 : 0) > n &&
          canReach(person, building)
        ) {
          n = available(building, item) + (BUILDINGS[building.type].station ? 20 : 0); // finished gear comes home first
          best = building;
          good = item;
        }
  if (best) {
    startHaul(person, good, best, home, 9);
    return true;
  }
  // never let a village run dry of wood
  if (shortOfLogs() && !state.folk.some((person) => person.task && person.task.twig)) {
    const a = random() * 6.3,
      p = nearestStandable(home.x + Math.cos(a) * 12, home.z + Math.sin(a) * 12, 4);
    if (p && canReach(person, p)) {
      person.task = {
        twig: true,
        refs: [],
        says: 'Gathering fallen wood',
        steps: [
          { go: p },
          { work: 4, act: 'tend' },
          {
            do() {
              person.carry = 'log';
              person.carryCount = 1;
            },
          },
          { go: home },
          {
            do() {
              person.carry = null;
              add(home.stock, 'log', 1);
            },
          },
        ],
      };
      return true;
    }
  }
  // and loose fieldstones make the first pick, or replace a lost one
  if (
    totalOf('stone') < 2 &&
    !pickIn(1) &&
    !state.folk.some((person) => person.pick) &&
    !state.folk.some((person) => person.task && person.task.twig)
  ) {
    const p = nearestStandable(74 + random() * 4 - 2, 60 + random() * 4 - 2, 4);
    if (p && canReach(person, p)) {
      person.task = {
        twig: true,
        refs: [],
        says: 'Gathering fieldstones',
        steps: [
          { go: p },
          { work: 4, act: 'tend' },
          {
            do() {
              person.carry = 'stone';
              person.carryCount = 2;
            },
          },
          { go: home },
          {
            do() {
              person.carry = null;
              add(home.stock, 'stone', 2);
              recordFlow('stone', 2);
            },
          },
        ],
      };
      return true;
    }
  }
  return false;
}
