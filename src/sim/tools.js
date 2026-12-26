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
export const tierOf = (person) => (person && person.pick ? person.pick.t : 0);

/**
 * @param {Folk} person
 * @param {number} tier
 * @param {() => void} [then]
 * @returns {boolean}
 */
export function fetchPick(person, tier, then) {
  // the steps to swap for a good enough pick at the hearth
  const k = pickIn(tier);
  if (!k || !canReach(person, hearth())) return false;
  const good = 'pick' + k,
    home = hearth();
  add(home.reserved, good, 1);
  let took = false;
  person.task = {
    refs: [],
    says: 'Fetching a ' + PICK[k].n,
    undo() {
      if (!took) add(home.reserved, good, -1);
      then && then();
    },
    steps: [
      { go: home },
      {
        do() {
          took = true;
          add(home.reserved, good, -1);
          add(home.stock, good, -1);
          person.pick = { t: k, n: PICK[k].uses };
          then && then();
        },
      },
    ],
  };
  return true;
}

/**
 * @param {Folk} person
 * @param {number} n
 */
export function wearPick(person, n) {
  if (!person.pick || (person.pick.n -= n) > 0) return;
  recordFlow('pick' + person.pick.t, -1);
  emit('say', `${person.name}’s ${PICK[person.pick.t].n} wore out`);
  person.pick = null;
}

/**
 * @param {Folk} person
 * @param {'axe' | 'hammer' | 'scythe'} g
 * @param {number} uses
 * @returns {boolean}
 */
export function takeGear(person, g, uses) {
  const home = hearth();
  if (!canReach(person, home)) return false;
  add(home.reserved, g, 1);
  let took = false;
  person.task = {
    refs: [],
    says: 'Fetching ' + (g === 'axe' ? 'an axe' : 'a ' + g),
    undo() {
      if (!took) add(home.reserved, g, -1);
    },
    steps: [
      { go: home },
      {
        do() {
          took = true;
          add(home.reserved, g, -1);
          add(home.stock, g, -1);
          recordFlow(g, -1);
          person[g] = uses;
        },
      },
    ],
  };
  return true;
}
