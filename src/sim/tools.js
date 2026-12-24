import { PICK } from '../data/goods.js';
import { emit } from './events.js';
import { canReach } from './geometry.js';
import { hearth } from './state.js';
import { add, available, recordFlow } from './stock.js';

/** @type {(tier: number) => number} */
export const pickIn = (tier) => {
  for (let k = Math.max(1, tier); k <= 3; k++) if (available(hearth(), 'pick' + k) > 0) return k;
  return 0;
};

/** @type {(f?: Folk) => number} */
export const tierOf = (f) => (f && f.pick ? f.pick.t : 0);

/**
 * @param {Folk} f
 * @param {number} tier
 * @param {() => void} [then]
 * @returns {boolean}
 */
export function fetchPick(f, tier, then) {
  // the steps to swap for a good enough pick at the hearth
  const k = pickIn(tier);
  if (!k || !canReach(f, hearth())) return false;
  const g = 'pick' + k,
    h = hearth();
  add(h.rsv, g, 1);
  let took = false;
  f.task = {
    refs: [],
    says: 'Fetching a ' + PICK[k].n,
    undo() {
      if (!took) add(h.rsv, g, -1);
      then && then();
    },
    steps: [
      { go: h },
      {
        do() {
          took = true;
          add(h.rsv, g, -1);
          add(h.stock, g, -1);
          f.pick = { t: k, n: PICK[k].uses };
          then && then();
        },
      },
    ],
  };
  return true;
}

/**
 * @param {Folk} f
 * @param {number} n
 */
export function wearPick(f, n) {
  if (!f.pick || (f.pick.n -= n) > 0) return;
  recordFlow('pick' + f.pick.t, -1);
  emit('say', `${f.name}’s ${PICK[f.pick.t].n} wore out`);
  f.pick = null;
}

/**
 * @param {Folk} f
 * @param {'axe' | 'hammer' | 'scythe'} g
 * @param {number} uses
 * @returns {boolean}
 */
export function takeGear(f, g, uses) {
  const h = hearth();
  if (!canReach(f, h)) return false;
  add(h.rsv, g, 1);
  let took = false;
  f.task = {
    refs: [],
    says: 'Fetching ' + (g === 'axe' ? 'an axe' : 'a ' + g),
    undo() {
      if (!took) add(h.rsv, g, -1);
    },
    steps: [
      { go: h },
      {
        do() {
          took = true;
          add(h.rsv, g, -1);
          add(h.stock, g, -1);
          recordFlow(g, -1);
          f[g] = uses;
        },
      },
    ],
  };
  return true;
}
