import { BUILDINGS } from '../data/buildings.js';
import { ENOUGH } from '../data/goods.js';
import { veinGood, veinTier } from './quarry.js';
import { hearth, state } from './state.js';
import { available } from './stock.js';
import { dropTask } from './tasks.js';
import { pickIn, tierOf } from './tools.js';

/* ---------- jobs ---------- */
/** @type {(b: Building) => Folk[]} */
export const crewOf = (building) => state.folk.filter((person) => person.job === building);

/** @type {(f: Folk) => string} */
export const jobName = (person) =>
  person.job
    ? /** @type {string} */ (BUILDINGS[person.job.type].job)
    : person.role === 'carrier'
      ? 'Carrier'
      : person.role === 'builder'
        ? 'Builder'
        : 'Helper';

/**
 * @param {Folk} person
 * @param {string | Building} to
 */
export function assign(person, to) {
  // to: 'any', 'carrier', 'builder', or a workplace
  if (person.job && person.job !== to) {
    const building = person.job;
    person.job = null;
    if (person.pin && !crewOf(building).some((person) => person.pin))
      building.want = Math.max(1, crewOf(building).length);
    person.shy = building;
  }
  if (typeof to === 'string') {
    person.role = to;
    person.pin = false;
  } else {
    const crew = crewOf(to).filter((other) => other !== person);
    if (crew.length >= 2) {
      const person = crew.find((person) => !person.pin) || crew[0];
      person.job = null;
      person.pin = false;
      person.shy = to;
    }
    person.role = 'any';
    person.job = to;
    person.pin = true;
    person.shy = null;
    to.want = Math.max(to.want, crewOf(to).length);
  }
  if (person.task && !person.carry && !person.inside) dropTask(person);
  person.wait = 0;
}

// A workshop with nothing useful to do lets its worker go until stocks run down
/**
 * @param {Building} building
 * @param {number} share
 * @returns {boolean}
 */
export function hasPlenty(building, share) {
  const store = hearth().stock,
    spec = BUILDINGS[building.type],
    low = (/** @type {string} */ good) => (store[good] || 0) < ENOUGH[good] * share;
  if (building.type === 'field' && building.crop > 0 && building.crop < 1) return true;
  if (building.type === 'field' && building.crop >= 1) return false;
  if (building.type !== 'mine')
    return !low(building.type === 'wood' ? 'log' : /** @type {string} */ (spec.out));
  let t = pickIn(1) ? 3 : 0;
  while (t > 0 && available(hearth(), 'pick' + t) <= 0) t--;
  for (const person of state.folk)
    if (person.job === building || (share < 1 && !person.job)) t = Math.max(t, tierOf(person));
  building.lack =
    Object.values(building.left).some((n) => n > 0) &&
    !Object.keys(building.veins).some((k) => building.left[k] > 0 && veinTier(k) <= t);
  return !Object.keys(building.veins).some(
    (k) => building.left[k] > 0 && veinTier(k) <= t && low(veinGood(k)),
  );
}
