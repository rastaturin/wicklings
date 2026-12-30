// What stands in the way right now, one step deep: which building, add-on or tool is missing for something.
import { BUILDINGS } from '../data/buildings.js';
import { RECIPES } from '../data/recipes.js';
import { addonOf } from './addons.js';
import { hasSeen } from './scouting.js';
import { isMissingHere, shipments } from './realm.js';
import { friends } from './world.js';
import { state } from './state.js';
import { totalOf } from './stock.js';
import { veinGood, veinTier, veinsLeft } from './veins.js';

const DUG = ['stone', 'clay', 'sand', 'coal', 'ore', 'glow'];
const BY_HAND = ['clay', 'sand']; // everything else takes a pick

/**
 * What has to be built before the village can have these goods. Goods that it can make by itself do not count.
 * @param {Goods | undefined} goods
 * @returns {Requirement[]}
 */
export function requirementsFor(goods = {}) {
  /** @type {Requirement[]} */
  const list = [];
  for (const good in goods) {
    const missing = totalOf(good) < goods[good] && blockerOf(good, []);
    if (!missing) continue;
    const same = list.find((other) => other.type === missing.type && other.dig === missing.dig);
    if (same) same.goods.push(good);
    else list.push({ ...missing, goods: [good] });
  }
  return list;
}

/** What a kind of building needs before anybody can begin it
 * @type {(type: string) => Requirement[]} */
export const requirementsOf = (type) => {
  const { out } = BUILDINGS[type];
  return GROWS.includes(type) && out && isMissingHere(out)
    ? [{ type: 'valley', dig: out, goods: [out] }]
    : requirementsFor(BUILDINGS[type].cost);
};

const GROWS = ['wood', 'farm', 'field']; // useless where the land does not give it

/** Whether wagons bring a good, so that the village need not make it
 * @type {(good: string) => boolean} */
const arrives = (good) =>
  shipments().some((one) => one.good === good) || friends().some(({ goods }) => goods[good] > 0);

/** What a building still needs that stands unfinished
 * @type {(building: Building) => Requirement[]} */
export const requirementsLeft = ({ need, stock, incoming }) =>
  requirementsFor(
    Object.fromEntries(
      Object.keys(need).map((good) => [good, need[good] - (stock[good] || 0) - (incoming[good] || 0)]),
    ),
  );

/** What a trail needs before it can be made
 * @type {(plan: TrailPlan) => Requirement[]} */
export const requirementsOfTrail = ({ need, tier }) =>
  requirementsFor(tier && !hasPick(tier) ? { ...need, ['pick' + tier]: 1 } : need);

/** Whether a pick this good is in store or in somebody's hands
 * @type {(tier: number) => boolean} */
export const hasPick = (tier) =>
  [1, 2, 3].some((k) => k >= tier && totalOf('pick' + k) > 0) ||
  state.folk.some((person) => person.pick && person.pick.t >= tier);

/**
 * The nearest thing that keeps the village from getting more of a good, or null
 * @param {string} good
 * @param {string[]} above goods that this one is for, against going round in a circle
 * @returns {Omit<Requirement, 'goods'> | null}
 */
function blockerOf(good, above) {
  if (above.includes(good) || arrives(good)) return null;
  if (isMissingHere(good)) return { type: 'valley', dig: good };
  if (DUG.includes(good)) return digBlocker(good) || (good === 'coal' ? null : pickBlocker(good, above));
  if (good === 'copperore') return missingType('pump');
  const recipe = RECIPES.find((other) => other.id === good);
  if (recipe)
    return (
      (recipe.with ? missingType(recipe.with) : missingType(recipe.at)) ||
      partsBlocker(recipe.in, [...above, good])
    );
  if (good === 'log') return null; // people gather fallen wood
  const maker = Object.keys(BUILDINGS).find((type) => BUILDINGS[type].out === good);
  return maker ? missingType(maker) || partsBlocker(BUILDINGS[maker].in || {}, [...above, good]) : null;
}

/** @type {(parts: Goods, above: string[]) => Omit<Requirement, 'goods'> | null} */
function partsBlocker(parts, above) {
  for (const part in parts) {
    const missing = totalOf(part) < parts[part] && blockerOf(part, above);
    if (missing) return missing;
  }
  return null;
}

/** @type {(type: string) => Omit<Requirement, 'goods'> | null} */
function missingType(type) {
  const all = state.buildings.filter((building) => building.type === type);
  if (type === 'hearth' || all.some((building) => building.done)) return null;
  const { fits } = BUILDINGS[type],
    hosts = state.buildings.filter((building) => building.type === fits);
  return { type, going: all.length > 0, another: hosts.length > 0 && hosts.every(addonOf) };
}

/** @type {(good: string) => Omit<Requirement, 'goods'> | null} */
function digBlocker(good) {
  if (good === 'coal' && !missingType('kiln')) return null; // the kiln burns charcoal
  const quarries = state.buildings.filter(
    (building) => building.type === 'mine' && veinsLeft(building).some((vein) => veinGood(vein) === good),
  );
  if (quarries.some((building) => building.done)) return null;
  if (!quarries.length && !hasSeen(good)) return { type: 'fog', dig: good };
  return { type: 'mine', dig: good, going: quarries.length > 0 };
}

/** @type {(good: string, above: string[]) => Omit<Requirement, 'goods'> | null} */
function pickBlocker(good, above) {
  if (BY_HAND.includes(good)) return null;
  const tier = good === 'glow' ? veinTier('glow') : 1;
  return hasPick(tier) ? null : blockerOf('pick' + tier, [...above, good]);
}
