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
 * @param {Folk} f
 * @param {Building} b
 * @returns {boolean}
 */
export function workAt(f, b) {
  // one round of a workshop's trade
  const T = BUILDINGS[b.type];
  if (!canReach(f, b)) return false;
  const h = hearth();
  if (b.type === 'wood') {
    if ((b.stock.log || 0) >= 6 || (h.stock.log || 0) >= ENOUGH.log) return false;
    if (f.axe <= 0 && available(h, 'axe') > 0 && takeGear(f, 'axe', 30)) return true;
    /** @type {Tree | null} */
    let best = null;
    /** @type {Cell | null} */
    let by = null;
    let bd = 24;
    for (const t of state.trees)
      if (t.g >= 1 && !t.claim) {
        const d = Math.hypot(t.x - b.x, t.z - b.z);
        if (d < bd) {
          const q = cellBeside(t, f);
          if (q) {
            bd = d;
            best = t;
            by = q;
          }
        }
      }
    if (!best || !by) return false;
    best.claim = true;
    f.task = {
      refs: [b],
      says: 'Felling a tree',
      undo() {
        best.claim = false;
        best.shake = 0;
      },
      steps: [
        { go: by },
        {
          work: f.axe > 0 ? 4 : 8,
          act: 'chop',
          at: best,
          trade: 'forestry',
          tick() {
            best.shake = 1;
          },
        },
        {
          do() {
            best.g = 0;
            best.fell = state.age;
            best.away = Math.atan2(best.x - f.x, best.z - f.z);
            best.claim = false;
            best.shake = 0;
            f.axe--;
            f.carry = 'log';
            f.n = 2;
            puff(best.x, best.y + 2.6, best.z, 16, '#6f8a4a', 2);
            emit('sound', 'chop');
          },
        },
        { go: b },
        {
          do() {
            f.carry = null;
            add(b.stock, 'log', 2);
            recordFlow('log', 2);
          },
        },
      ],
    };
    return true;
  }
  if (b.type === 'mine') {
    const open = (/** @type {number} */ t) =>
      Object.keys(b.veins).filter(
        (k) => b.left[k] > 0 && veinTier(k) <= t && (h.stock[veinGood(k)] || 0) < ENOUGH[veinGood(k)],
      );
    let best = pickIn(1) ? 3 : 0;
    while (best > 0 && available(h, 'pick' + best) <= 0) best--;
    if (best > tierOf(f) && (tierOf(f) === 0 || open(best).length > open(tierOf(f)).length))
      return fetchPick(f, best);
    const ks = open(tierOf(f));
    if (!ks.length || Object.values(b.stock).reduce((a, n) => a + n, 0) >= 8) return false;
    let sum = ks.reduce((a, k) => a + b.veins[k], 0) * random(),
      pick = ks[0];
    for (const k of ks) {
      sum -= b.veins[k];
      if (sum <= 0) {
        pick = k;
        break;
      }
    }
    const g = veinGood(pick);
    f.task = {
      refs: [b],
      says: 'Digging out ' + GOODS[g].toLowerCase(),
      steps: [
        { go: spotIn(b, f) },
        {
          work: 8 - 1.6 * tierOf(f),
          act: 'dig',
          trade: 'mining',
          tick() {
            b.busy = 0.3;
          },
        },
        {
          do() {
            const n = Math.min(2, b.left[pick]);
            b.left[pick] -= n;
            add(b.stock, g, n);
            recordFlow(g, n);
            deepenQuarry(b);
            if (!Object.keys(b.left).some((k) => b.left[k] > 0)) emit('say', 'A quarry is worked out');
            if (veinTier(pick)) wearPick(f, 3);
            emit('sound', 'tap');
          },
        },
      ],
    };
    return true;
  }
  if (b.type === 'field') {
    if ((b.crop > 0 && b.crop < 1) || (b.stock.grain || 0) >= 9) return false;
    const cut = b.crop >= 1;
    if (cut && f.scythe <= 0 && available(h, 'scythe') > 0 && takeGear(f, 'scythe', 12)) return true;
    if (!cut && (h.stock.grain || 0) >= ENOUGH.grain) return false;
    const rows = [-4, -2, 0, 2, 4]
      .map((k, i) => ({ c: b.c + k, r: b.r - (i % 2 ? 5 : 2) }))
      .filter((p) => canReach(f, p));
    if (!rows.length) return false;
    if (f.c > b.c) rows.reverse(); // along the field, a few paces at a time
    f.task = {
      refs: [b],
      says: cut ? 'Cutting the wheat' : 'Sowing the field',
      steps: [
        ...rows.flatMap((p, i) => [
          { go: p },
          {
            work: (cut && f.scythe <= 0 ? 12 : 6) / rows.length,
            act: cut ? 'reap' : 'tend',
            trade: i ? null : 'farming',
            tick(/** @type {number} */ k) {
              b.busy = 0.3;
              if (cut) b.cut = (i + k) / rows.length;
            },
          },
        ]),
        {
          do() {
            b.cut = 0;
            if (cut) {
              b.crop = 0;
              f.scythe--;
              add(b.stock, 'grain', T.n || 0);
              recordFlow('grain', T.n || 0);
            } else b.crop = 0.01;
          },
        },
      ],
      undo() {
        b.cut = 0;
      },
    };
    return true;
  }
  // the plain workshops: so much in, so much out
  const { out, n = 1 } = T;
  if (!out || (b.stock[out] || 0) >= 6 || (h.stock[out] || 0) >= ENOUGH[out]) return false;
  for (const r in T.in) if (available(b, r) < T.in[r]) return false;
  for (const r in T.in) add(b.rsv, r, T.in[r]);
  let ate = false;
  f.task = {
    refs: [b],
    says: ROUND_SAYS[b.type],
    undo() {
      if (!ate) for (const r in T.in) add(b.rsv, r, -T.in[r]);
    },
    steps: [
      { go: b.type === 'farm' ? spotIn(b, f) : b },
      {
        work: T.sec,
        act: T.act || 'hammer',
        trade: T.trade,
        tick(k) {
          b.busy = 0.3;
          b.grow = k;
        },
      },
      {
        do() {
          ate = true;
          for (const r in T.in) {
            add(b.rsv, r, -T.in[r]);
            add(b.stock, r, -T.in[r]);
            recordFlow(r, -T.in[r]);
          }
          add(b.stock, out, n);
          recordFlow(out, n);
          emit('sound', 'make');
        },
      },
    ],
  };
  return true;
}
