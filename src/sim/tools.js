import { PICK } from '../data/goods.js';
import { emit } from './events.js';
import { canReach } from './geometry.js';
import { hearth } from './state.js';
import { available, recordFlow, release, reserve, takeOut } from './stock.js';

/**
 * The simplest pick in store that is good enough, or 0
 * @type {(tier: number) => number}
 */
export const pickIn = (tier) => {
  for (let k = Math.max(1, tier); k <= 3; k++) if (available(hearth(), 'pick' + k) > 0) return k;
  return 0;
};

/** The best pick in store, or 0 */
export const bestPickInStore = () => [3, 2, 1].find((k) => available(hearth(), 'pick' + k) > 0) || 0;

/** @type {(person?: Folk) => number} */
export const tierOf = (person) => (person && person.pick ? person.pick.t : 0);

/**
 * Sends somebody to the hearth for a tool
 * @param {Folk} person
 * @param {string} good
 * @param {string} says
 * @param {() => void} onTake
 * @param {() => void} [onDrop]
 * @returns {boolean} whether they can get there
 */
function fetchTool(person, good, says, onTake, onDrop) {
  const home = hearth();
  if (!canReach(person, home)) return false;
  reserve(home, { [good]: 1 });
  let took = false;
  person.task = {
    refs: [],
    says,
    undo() {
      if (!took) release(home, { [good]: 1 });
      onDrop?.();
    },
    steps: [
      { go: home },
      {
        do() {
          took = true;
          takeOut(home, { [good]: 1 });
          onTake();
        },
      },
    ],
  };
  return true;
}

/**
 * Somebody goes to swap for a good enough pick
 * @param {Folk} person
 * @param {number} tier
 * @param {() => void} [then] called when they have it, and when they give up
 * @returns {boolean}
 */
export function fetchPick(person, tier, then) {
  const k = pickIn(tier);
  if (!k) return false;
  const take = () => {
    person.pick = { t: k, n: PICK[k].uses };
    then?.();
  };
  return fetchTool(person, 'pick' + k, 'Fetching a ' + PICK[k].n, take, then);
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
 * Somebody goes for a tool that wears out with use
 * @param {Folk} person
 * @param {'axe' | 'hammer' | 'scythe'} tool
 * @param {number} uses
 * @returns {boolean}
 */
export function takeGear(person, tool, uses) {
  return fetchTool(person, tool, 'Fetching ' + (tool === 'axe' ? 'an axe' : 'a ' + tool), () => {
    recordFlow(tool, -1);
    person[tool] = uses;
  });
}
