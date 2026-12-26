import { ENOUGH, GOODS } from '../../data/goods.js';
import { emit } from '../events.js';
import { canReach, spotIn } from '../geometry.js';
import { deepenQuarry, veinGood, veinTier } from '../veins.js';
import { random } from '../random.js';
import { state } from '../state.js';
import { add, inStore, recordFlow, sumOf } from '../stock.js';
import { bestPickInStore, fetchPick, tierOf, wearPick } from '../tools.js';

const HOLDS = 8; // goods that can wait at the quarry
const WEAR = 3; // on the pick, each time it digs something that hands cannot

/** @type {(building: Building) => string[]} */
const veinsLeft = (building) => Object.keys(building.veins).filter((vein) => building.left[vein] > 0);

/** @type {Work['hasPlenty']} */
export function hasPlenty(building, share) {
  // the best pick that somebody could bring here
  let tier = bestPickInStore();
  for (const person of state.folk)
    if (person.job === building || (share < 1 && !person.job)) tier = Math.max(tier, tierOf(person));
  const veins = veinsLeft(building),
    open = veins.filter((vein) => veinTier(vein) <= tier);
  building.lack = veins.length > 0 && !open.length;
  return !open.some((vein) => inStore(veinGood(vein)) < ENOUGH[veinGood(vein)] * share);
}

/** @type {Work['startWork']} */
export function startWork(person, building) {
  if (!canReach(person, building)) return false;
  // the veins worth digging that a pick opens up
  const open = (/** @type {number} */ tier) =>
    veinsLeft(building).filter(
      (vein) => veinTier(vein) <= tier && inStore(veinGood(vein)) < ENOUGH[veinGood(vein)],
    );
  const veins = open(tierOf(person)),
    best = bestPickInStore();
  if (best > tierOf(person) && (tierOf(person) === 0 || open(best).length > veins.length))
    return fetchPick(person, best);
  if (!veins.length || sumOf(building.stock) >= HOLDS) return false;
  digOut(person, building, pickVein(building, veins));
  return true;
}

/**
 * A vein by chance: the more there is of it, the likelier
 * @param {Building} building
 * @param {string[]} veins
 */
function pickVein(building, veins) {
  let rest = veins.reduce((sum, vein) => sum + building.veins[vein], 0) * random();
  for (const vein of veins) {
    rest -= building.veins[vein];
    if (rest <= 0) return vein;
  }
  return veins[0];
}

/**
 * @param {Folk} person
 * @param {Building} building
 * @param {string} vein
 */
function digOut(person, building, vein) {
  const good = veinGood(vein);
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
          const n = Math.min(2, building.left[vein]);
          building.left[vein] -= n;
          add(building.stock, good, n);
          recordFlow(good, n);
          deepenQuarry(building);
          if (!veinsLeft(building).length) emit('say', 'A quarry is worked out');
          if (veinTier(vein)) wearPick(person, WEAR);
          emit('sound', 'tap');
        },
      },
    ],
  };
}
