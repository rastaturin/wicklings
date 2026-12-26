import { BUILDINGS } from '../data/buildings.js';
import { ENOUGH, GOODS } from '../data/goods.js';
import { puff } from './effects.js';
import { emit } from './events.js';
import { canReach, cellBeside, spotIn } from './geometry.js';
import { deepenQuarry, veinGood, veinTier } from './quarry.js';
import { random } from './random.js';
import { hearth, state } from './state.js';
import { add, available, recordFlow } from './stock.js';
import { fetchPick, pickIn, takeGear, tierOf, wearPick } from './tools.js';

/** @type {Record<string, string>} */
const ROUND_SAYS = {
  saw: 'Sawing planks',
  farm: 'Tending the berries',
  bake: 'Baking bread',
  mill: 'Grinding flour',
};

/**
 * @param {Folk} person
 * @param {Building} building
 * @returns {boolean}
 */
export function workAt(person, building) {
  // one round of a workshop's trade
  const spec = BUILDINGS[building.type];
  if (!canReach(person, building)) return false;
  const home = hearth();
  if (building.type === 'wood') {
    if ((building.stock.log || 0) >= 6 || (home.stock.log || 0) >= ENOUGH.log) return false;
    if (person.axe <= 0 && available(home, 'axe') > 0 && takeGear(person, 'axe', 30)) return true;
    /** @type {Tree | null} */
    let best = null;
    /** @type {Cell | null} */
    let by = null;
    let bd = 24;
    for (const tree of state.trees)
      if (tree.grown >= 1 && !tree.claim) {
        const d = Math.hypot(tree.x - building.x, tree.z - building.z);
        if (d < bd) {
          const q = cellBeside(tree, person);
          if (q) {
            bd = d;
            best = tree;
            by = q;
          }
        }
      }
    if (!best || !by) return false;
    best.claim = true;
    person.task = {
      refs: [building],
      says: 'Felling a tree',
      undo() {
        best.claim = false;
        best.shake = 0;
      },
      steps: [
        { go: by },
        {
          work: person.axe > 0 ? 4 : 8,
          act: 'chop',
          at: best,
          trade: 'forestry',
          tick() {
            best.shake = 1;
          },
        },
        {
          do() {
            best.grown = 0;
            best.fell = state.age;
            best.away = Math.atan2(best.x - person.x, best.z - person.z);
            best.claim = false;
            best.shake = 0;
            person.axe--;
            person.carry = 'log';
            person.carryCount = 2;
            puff(best.x, best.y + 2.6, best.z, 16, '#6f8a4a', 2);
            emit('sound', 'chop');
          },
        },
        { go: building },
        {
          do() {
            person.carry = null;
            add(building.stock, 'log', 2);
            recordFlow('log', 2);
          },
        },
      ],
    };
    return true;
  }
  if (building.type === 'mine') {
    const open = (/** @type {number} */ t) =>
      Object.keys(building.veins).filter(
        (k) =>
          building.left[k] > 0 && veinTier(k) <= t && (home.stock[veinGood(k)] || 0) < ENOUGH[veinGood(k)],
      );
    let best = pickIn(1) ? 3 : 0;
    while (best > 0 && available(home, 'pick' + best) <= 0) best--;
    if (best > tierOf(person) && (tierOf(person) === 0 || open(best).length > open(tierOf(person)).length))
      return fetchPick(person, best);
    const ks = open(tierOf(person));
    if (!ks.length || Object.values(building.stock).reduce((a, n) => a + n, 0) >= 8) return false;
    let sum = ks.reduce((a, k) => a + building.veins[k], 0) * random(),
      pick = ks[0];
    for (const k of ks) {
      sum -= building.veins[k];
      if (sum <= 0) {
        pick = k;
        break;
      }
    }
    const good = veinGood(pick);
    person.task = {
      refs: [building],
      says: 'Digging out ' + GOODS[good].toLowerCase(),
      steps: [
        { go: spotIn(building, person) },
        {
          work: 8 - 1.6 * tierOf(person),
          act: 'dig',
          trade: 'mining',
          tick() {
            building.busy = 0.3;
          },
        },
        {
          do() {
            const n = Math.min(2, building.left[pick]);
            building.left[pick] -= n;
            add(building.stock, good, n);
            recordFlow(good, n);
            deepenQuarry(building);
            if (!Object.keys(building.left).some((k) => building.left[k] > 0))
              emit('say', 'A quarry is worked out');
            if (veinTier(pick)) wearPick(person, 3);
            emit('sound', 'tap');
          },
        },
      ],
    };
    return true;
  }
  if (building.type === 'field') {
    if ((building.crop > 0 && building.crop < 1) || (building.stock.grain || 0) >= 9) return false;
    const cut = building.crop >= 1;
    if (cut && person.scythe <= 0 && available(home, 'scythe') > 0 && takeGear(person, 'scythe', 12))
      return true;
    if (!cut && (home.stock.grain || 0) >= ENOUGH.grain) return false;
    const rows = [-4, -2, 0, 2, 4]
      .map((k, i) => ({ c: building.c + k, r: building.r - (i % 2 ? 5 : 2) }))
      .filter((p) => canReach(person, p));
    if (!rows.length) return false;
    if (person.c > building.c) rows.reverse(); // along the field, a few paces at a time
    person.task = {
      refs: [building],
      says: cut ? 'Cutting the wheat' : 'Sowing the field',
      steps: [
        ...rows.flatMap((p, i) => [
          { go: p },
          {
            work: (cut && person.scythe <= 0 ? 12 : 6) / rows.length,
            act: cut ? 'reap' : 'tend',
            trade: i ? null : 'farming',
            tick(/** @type {number} */ k) {
              building.busy = 0.3;
              if (cut) building.cut = (i + k) / rows.length;
            },
          },
        ]),
        {
          do() {
            building.cut = 0;
            if (cut) {
              building.crop = 0;
              person.scythe--;
              add(building.stock, 'grain', spec.makes || 0);
              recordFlow('grain', spec.makes || 0);
            } else building.crop = 0.01;
          },
        },
      ],
      undo() {
        building.cut = 0;
      },
    };
    return true;
  }
  // the plain workshops: so much in, so much out
  const { out, makes: n = 1 } = spec;
  if (!out || (building.stock[out] || 0) >= 6 || (home.stock[out] || 0) >= ENOUGH[out]) return false;
  for (const good in spec.in) if (available(building, good) < spec.in[good]) return false;
  for (const good in spec.in) add(building.reserved, good, spec.in[good]);
  let ate = false;
  person.task = {
    refs: [building],
    says: ROUND_SAYS[building.type],
    undo() {
      if (!ate) for (const good in spec.in) add(building.reserved, good, -spec.in[good]);
    },
    steps: [
      { go: building.type === 'farm' ? spotIn(building, person) : building },
      {
        work: spec.sec,
        act: spec.act || 'hammer',
        trade: spec.trade,
        tick(k) {
          building.busy = 0.3;
          building.grow = k;
        },
      },
      {
        do() {
          ate = true;
          for (const good in spec.in) {
            add(building.reserved, good, -spec.in[good]);
            add(building.stock, good, -spec.in[good]);
            recordFlow(good, -spec.in[good]);
          }
          add(building.stock, out, n);
          recordFlow(out, n);
          emit('sound', 'make');
        },
      },
    ],
  };
  return true;
}
