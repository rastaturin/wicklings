import { BUILDINGS } from '../data/buildings.js';
import { GOODS, HEAVY } from '../data/goods.js';
import { recipe } from '../data/recipes.js';
import { nearestStandable } from '../world/paths.js';
import { nextRecipe } from './crafting.js';
import { canReach, distance } from './geometry.js';
import { random } from './random.js';
import { hearth, state } from './state.js';
import { add, available, recordFlow, totalOf } from './stock.js';
import { pickIn } from './tools.js';

/**
 * @param {Folk} f
 * @param {string} r
 * @param {Building} src
 * @param {Building | Trail} dst
 * @param {number} want
 */
function startHaul(f, r, src, dst, want) {
  const n = Math.max(1, Math.min(f.barrow ? 8 : HEAVY[r] ? 2 : 4, available(src, r), want));
  add(src.rsv, r, n);
  add(dst.inc, r, n);
  let took = false,
    gave = false;
  f.task = {
    refs: [src, dst],
    says: `Carrying ${GOODS[r].toLowerCase()} to ${'cells' in dst ? 'a trail' : 'the ' + BUILDINGS[dst.type].name.toLowerCase()}`,
    undo() {
      if (!took) add(src.rsv, r, -n);
      if (!gave) add(dst.inc, r, -n);
    },
    steps: [
      { go: src },
      {
        do() {
          took = true;
          add(src.rsv, r, -n);
          add(src.stock, r, -n);
          f.carry = r;
          f.n = n;
        },
      },
      { go: dst },
      {
        do() {
          gave = true;
          add(dst.inc, r, -n);
          add(dst.stock, r, n);
          f.carry = null;
        },
      },
    ],
  };
}

/** @type {(b: Building, r: string) => boolean} */
const canTakeFrom = (b, r) => {
  const t = BUILDINGS[b.type];
  return (
    b.type === 'hearth' ||
    b.type === 'pile' ||
    (b.type === 'dock'
      ? !(b.orders[r] < 0)
      : t.station
        ? !(b.now && recipe(b.now).in[r])
        : !(t.in && t.in[r]))
  );
};

/**
 * @param {Folk} f
 * @param {string} r
 * @param {Site} dst
 * @returns {Building | null}
 */
function findSource(f, r, dst) {
  let best = null,
    bd = 1e9;
  for (const b of state.builds)
    if (
      b !== dst &&
      b.done &&
      b.type !== 'lantern' &&
      canTakeFrom(b, r) &&
      available(b, r) > 0 &&
      canReach(f, b)
    ) {
      const d = distance(b, dst) + distance(f, b) * 0.5;
      if (d < bd) {
        bd = d;
        best = b;
      }
    }
  return best;
}

/**
 * @param {Folk} f
 * @param {Building | Trail} site
 * @param {Goods} lim
 * @returns {boolean}
 */
function supplySite(f, site, lim) {
  if (!canReach(f, site)) return false;
  for (const r in lim) {
    const w = lim[r] - (site.stock[r] || 0) - (site.inc[r] || 0);
    if (w > 0) {
      const s = findSource(f, r, site);
      if (s) {
        startHaul(f, r, s, site, w);
        return true;
      }
    }
  }
  return false;
}

/**
 * @param {Folk} f
 * @returns {boolean}
 */
export function carrying(f) {
  const h = hearth();
  if (f.role === 'carrier' && !f.barrow && available(h, 'barrow') > 0) {
    add(h.stock, 'barrow', -1);
    f.barrow = true;
  }
  for (const t of state.trails) if (supplySite(f, t, t.need)) return true;
  for (const b of state.builds)
    if (!b.done && b.type !== 'chest' && b.type !== 'lantern' && supplySite(f, b, b.need)) return true;
  for (const b of state.builds)
    if (b.done) {
      const T = BUILDINGS[b.type];
      if (T.station) {
        const r = nextRecipe(b);
        if (r && supplySite(f, b, r.in)) return true;
      } else if (T.in) {
        /** @type {Goods} */
        const lim = {};
        for (const r in T.in) lim[r] = T.in[r] * 2;
        if (supplySite(f, b, lim)) return true;
      }
    }
  for (const b of state.builds) if (!b.done && b.type === 'lantern' && supplySite(f, b, b.need)) return true;
  for (const b of state.builds)
    if (b.type === 'dock' && b.done) {
      /** @type {Goods} */
      const lim = {};
      for (const r in b.orders) if (b.orders[r] < 0) lim[r] = -b.orders[r];
      if (supplySite(f, b, lim)) return true;
    }
  let best = null,
    n = 0,
    good = '';
  for (const b of state.builds)
    if (b.done && b !== h && b.type !== 'lantern')
      for (const r in b.stock)
        if (
          canTakeFrom(b, r) &&
          available(b, r) > 0 &&
          available(b, r) + (BUILDINGS[b.type].station ? 20 : 0) > n &&
          canReach(f, b)
        ) {
          n = available(b, r) + (BUILDINGS[b.type].station ? 20 : 0); // finished gear comes home first
          best = b;
          good = r;
        }
  if (best) {
    startHaul(f, good, best, h, 9);
    return true;
  }
  // never let a village run dry of wood
  if (
    totalOf('log') + totalOf('plank') < 4 &&
    !state.builds.some((b) => b.type === 'wood' && b.done) &&
    !state.folk.some((o) => o.task && o.task.twig)
  ) {
    const a = random() * 6.3,
      p = nearestStandable(h.x + Math.cos(a) * 12, h.z + Math.sin(a) * 12, 4);
    if (p && canReach(f, p)) {
      f.task = {
        twig: true,
        refs: [],
        says: 'Gathering fallen wood',
        steps: [
          { go: p },
          { work: 4, act: 'tend' },
          {
            do() {
              f.carry = 'log';
              f.n = 1;
            },
          },
          { go: h },
          {
            do() {
              f.carry = null;
              add(h.stock, 'log', 1);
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
    !state.folk.some((o) => o.pick) &&
    !state.folk.some((o) => o.task && o.task.twig)
  ) {
    const p = nearestStandable(74 + random() * 4 - 2, 60 + random() * 4 - 2, 4);
    if (p && canReach(f, p)) {
      f.task = {
        twig: true,
        refs: [],
        says: 'Gathering fieldstones',
        steps: [
          { go: p },
          { work: 4, act: 'tend' },
          {
            do() {
              f.carry = 'stone';
              f.n = 2;
            },
          },
          { go: h },
          {
            do() {
              f.carry = null;
              add(h.stock, 'stone', 2);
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
