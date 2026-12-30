// All the valleys of a game. One of them is played; the others live on, and each sends one good with every wagon.
import { FIND_TYPES } from '../data/finds.js';
import { BUILDINGS } from '../data/buildings.js';
import { GOODS, PRICE } from '../data/goods.js';
import { RECIPES } from '../data/recipes.js';
import { LACKS, VALLEY_NAMES } from '../data/valleys.js';
import { fitted } from './addons.js';
import { newWorld } from './new-world.js';
import { loadSave, makeSave } from './save.js';
import { hearth, state } from './state.js';
import { add } from './stock.js';
import { veinGood, veinsLeft } from './veins.js';

const WAGON_WORTH = 20; // coins that one workplace fills a wagon with
const MOST = 12; // things from one workplace
const LEAVE = 5; // people who go to a new valley
/** @type {Goods} */
const LUGGAGE = { log: 10, plank: 20, stone: 8, bread: 16, ladder: 4 };

export const thisValley = () => state.realm.valleys[state.realm.at];

/** The other valleys, with their place in the list
 * @returns {{ valley: Valley, i: number }[]} */
export const otherValleys = () =>
  state.realm.valleys.map((valley, i) => ({ valley, i })).filter(({ i }) => i !== state.realm.at);

/** What the wagons from the other valleys bring each time
 * @returns {{ from: string, good: string, n: number }[]} */
export const shipments = () =>
  otherValleys().flatMap(({ valley: { name, sends, makes } }) =>
    sends && makes[sends] ? [{ from: name, good: sends, n: makes[sends] }] : [],
  );

/* ---------- what a valley can send ---------- */

const perWorkplace = (/** @type {string} */ good) =>
  Math.min(MOST, Math.max(1, Math.round(WAGON_WORTH / (PRICE[good] || WAGON_WORTH))));

/** What this valley could send with each wagon. Two kilns fill it with twice as many bricks as one.
 * @returns {Goods} */
export function makesHere() {
  /** @type {Goods} */
  const goods = {};
  for (const good in GOODS) {
    if (!PRICE[good] || good.startsWith('pick') || good === 'firewood' || !canMake(good, [])) continue;
    goods[good] = Math.min(60, makersOf(good) * perWorkplace(good));
  }
  return goods;
}

const standing = (/** @type {string} */ type) =>
  state.buildings.filter((building) => building.type === type && building.done);

/** How many workplaces bring out a good
 * @param {string} good */
function makersOf(good) {
  const recipe = RECIPES.find(({ id }) => id === good),
    dug = standing('mine').filter((mine) => veinsLeft(mine).some((vein) => veinGood(vein) === good)).length,
    made = recipe ? standing(recipe.at).filter((b) => !recipe.with || fitted(b) === recipe.with).length : 0,
    type = Object.keys(BUILDINGS).find((one) => BUILDINGS[one].out === good && !FIND_TYPES[one]);
  return dug + made + (type ? standing(type).length : 0);
}

/** @type {(good: string, above: string[]) => boolean} */
function canMake(good, above) {
  if (above.includes(good) || !makersOf(good)) return false;
  const recipe = RECIPES.find(({ id }) => id === good);
  if (!recipe || standing('mine').some((mine) => veinsLeft(mine).some((vein) => veinGood(vein) === good)))
    return true;
  const parts = Object.keys(recipe.in);
  return parts.every((part) => part === 'firewood' || canMake(part, [...above, good]));
}

/**
 * The player decides what a valley sends
 * @param {number} i
 * @param {string} good
 */
export function sendFrom(i, good) {
  state.realm.valleys[i].sends = good;
}

/** What another valley had best send here: what this one lacks, or what is made from it
 * @param {Valley} valley
 * @param {string[]} lacks */
function bestFor({ makes }, lacks) {
  const useful = lacks.flatMap((lack) => HELP[lack]);
  return (
    useful.find((good) => makes[good]) || Object.keys(makes).sort((a, b) => PRICE[b] - PRICE[a])[0] || null
  );
}

/** @type {Record<string, string[]>} */
const HELP = {
  clay: ['clay', 'brick'],
  stone: ['stone', 'lime'],
  ore: ['ore', 'iron'],
  wood: ['log', 'plank'],
  food: ['bread', 'berry'],
};

/* ---------- going from one to another ---------- */

/** Puts this valley away as it is now */
function leaveValley() {
  const here = thisValley(),
    { realm: _, ...save } = makeSave();
  here.save = structuredClone(save);
  here.makes = makesHere();
  here.lit = !!state.won;
  here.people = state.folk.length;
  if (here.sends && !here.makes[here.sends]) here.sends = null;
}

/**
 * Goes back to a valley of this game
 * @param {number} i
 */
export function goToValley(i) {
  const { realm } = state,
    { save } = realm.valleys[i];
  if (i === realm.at || !save) return;
  leaveValley();
  const next = structuredClone({ ...realm, at: i });
  next.valleys[i].save = null;
  loadSave({ ...save, realm: next });
  for (const { valley } of otherValleys()) valley.sends ||= bestFor(valley, state.lacks);
  hurryWagon();
}

/**
 * Leaves for a valley that nobody lives in yet. The most skilled go, and this valley lives on without them.
 * @param {number} seed
 * @param {string[]} lacks see LACKS
 */
export function foundValley(seed, lacks) {
  const skillOf = (/** @type {Folk} */ person) => Object.values(person.skill).reduce((sum, n) => sum + n, 0),
    who = state.folk
      .slice()
      .sort((a, b) => skillOf(b) - skillOf(a))
      .slice(0, Math.min(LEAVE, Math.max(0, state.folk.length - 3)));
  state.folk = state.folk.filter((person) => !who.includes(person));
  leaveValley();
  const { realm } = state,
    n = realm.valleys.length;
  for (const valley of realm.valleys) valley.sends = bestFor(valley, lacks) || valley.sends;
  newWorld(seed, seed, lacks);
  state.realm = realm;
  realm.at = n;
  realm.valleys.push(freshValley(n, lacks));
  who.forEach(({ name, look, skill }, i) => Object.assign(state.folk[i], { name, look, skill }));
  for (const good in LUGGAGE) add(hearth().stock, good, LUGGAGE[good]);
  hurryWagon();
}

const hurryWagon = () => {
  state.world.deliverAt = Math.min(state.world.deliverAt, state.age + 20);
};

/** @type {(n: number, lacks: string[]) => Valley} */
export const freshValley = (n, lacks) => ({
  name: VALLEY_NAMES[n] || `Valley ${n + 1}`,
  lacks,
  sends: null,
  makes: {},
  save: null,
  lit: false,
  people: 0,
});

/** Whether this valley lacks a good by nature
 * @type {(good: string) => boolean} */
export const isMissingHere = (good) => state.lacks.some((lack) => LACKS[lack].goods.includes(good));
