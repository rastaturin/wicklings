// Things to find in a valley: where they lie, and what happens once the player has chosen what to do with one
import { CHOICES, FIND_TYPES } from '../data/finds.js';
import { GOODS } from '../data/goods.js';
import { RANK_XP, TRADES } from '../data/people.js';
import { hash } from '../util/math.js';
import { reveal } from '../world/fog.js';
import { canStand, nearRiver, terrain } from '../world/grid.js';
import { SITES, river } from '../world/shape.js';
import { addBuilding, fitsHere } from './buildings.js';
import { puff } from './effects.js';
import { emit } from './events.js';
import { addFolk } from './folk.js';
import { canReach, distance } from './geometry.js';
import { random } from './random.js';
import { hearth, state } from './state.js';
import { add, available } from './stock.js';
import { deepenQuarry } from './veins.js';

export const isFind = (/** @type {Building} */ building) => !!FIND_TYPES[building.type];

/* ---------- hiding them ---------- */

const NEAR = 2; // finds on the bank where the hearth stands
const FAR = 3; // finds across the river
const ROOM = 17; // metres between two finds

/** Picks five of the finds and hides them. Every valley has others. */
export function hideFinds() {
  const never = [state.lacks.includes('ore') && 'shaft', state.lacks.includes('food') && 'orchard'];
  const kinds = Object.keys(FIND_TYPES)
    .filter((type) => !never.includes(type))
    .map((type) => ({ type, order: random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ type }) => type);
  for (let i = 0; i < NEAR + FAR; i++) hide(kinds[i], i < NEAR);
}

/**
 * @param {string} type
 * @param {boolean} near
 */
function hide(type, near) {
  const home = hearth();
  for (let tries = 0; tries < 500; tries++) {
    const r = 48 + Math.floor(random() * 50),
      bank = river(r);
    let c = near
      ? 30 + Math.floor(random() * (bank - 42))
      : Math.floor(bank + 14 + random() * (150 - bank - 14));
    if (type === 'wreck') c = Math.round(bank + (near ? -1 : 1) * (9 + random() * 3));
    if (distance({ c, r }, home) < 24) continue;
    if (type === 'wreck' && !nearRiver(c, r - 2)) continue;
    if (!canStand(c, r) || fitsHere(type, c, r)) continue;
    if (state.buildings.some((other) => distance(other, { c, r }) < ROOM)) continue;
    if (
      Object.values(SITES)
        .flat()
        .some(({ x, z }) => Math.hypot(x - c, z - r) < 9)
    )
      continue;
    addBuilding(type, c, r, true);
    return;
  }
}

/* ---------- settling one ---------- */

/** The trade of the person at a camp
 * @type {(camp: Building) => string} */
export const tradeAt = ({ c, r }) => {
  const trades = Object.keys(TRADES);
  return trades[Math.floor(hash(c * 3.1 + r * 7.3) * trades.length)];
};

/** @type {(cost: Goods | undefined) => string[]} what the hearth lacks for a choice */
export const lacksFor = (cost = {}) =>
  Object.keys(cost).filter((good) => available(hearth(), good) < cost[good]);

/**
 * The player decides. Somebody then goes there to do it.
 * @param {Building} find
 * @param {number} choice 0 or 1
 * @returns {boolean}
 */
export function chooseFind(find, choice) {
  const { cost = {} } = CHOICES[find.type][choice];
  if (find.choice !== undefined || lacksFor(cost).length) return false;
  for (const good in cost) add(hearth().stock, good, -cost[good]);
  find.choice = choice;
  return true;
}

/**
 * Goes to a find that the player has decided about
 * @param {Folk} person
 * @returns {boolean}
 */
export function settleFind(person) {
  const find = state.buildings.find(
    (b) => isFind(b) && b.choice !== undefined && !b.crew && canReach(person, b),
  );
  if (!find) return false;
  find.crew = 1;
  person.task = {
    refs: [find],
    says: `Going to the ${FIND_TYPES[find.type].name.toLowerCase()}`,
    undo() {
      find.crew = 0;
    },
    steps: [
      { go: find },
      { work: 6, act: find.type === 'camp' ? 'tend' : 'hammer', at: { x: find.cx, z: find.cz } },
      { do: () => settle(find) },
    ],
  };
  return true;
}

/** @param {Building} find */
function settle(find) {
  const { type, choice = 0 } = find,
    { gives = {}, coins = 0 } = CHOICES[type][choice];
  state.buildings = state.buildings.filter((building) => building !== find);
  for (const good in gives) {
    add(hearth().stock, good, gives[good]);
    state.made[good] = 1;
  }
  state.coins += coins;
  puff(find.cx, find.y + 0.8, find.cz, 24, '#d9b45a', 3);
  terrain.shaped++;
  state.settled++;
  emit('say', (choice ? SECOND : FIRST)[type]?.(find) || broughtHome(gives, coins));
  emit('sound', 'win');
}

/** @type {(gives: Goods, coins: number) => string} */
const broughtHome = (gives, coins) =>
  `Brought home: ${[
    ...Object.keys(gives).map((good) => `${gives[good]} ${GOODS[good].toLowerCase()}`),
    ...(coins ? [`${coins} coins`] : []),
  ].join(', ')}`;

/** What the first choice does besides goods, and what to say about it
 * @type {Record<string, (find: Building) => string>} */
const FIRST = {
  ruin({ c, r }) {
    addBuilding('mill', c, r, true);
    return 'The old windmill turns again';
  },
  camp(camp) {
    const trade = tradeAt(camp),
      person = addFolk(camp.c, camp.r);
    person.skill[trade] = RANK_XP[3];
    return `${person.name} joins you, an expert at ${TRADES[trade].toLowerCase()}`;
  },
  orchard({ c, r }) {
    addBuilding('farm', c, r, true);
    return 'The old orchard is a berry garden now';
  },
  shaft({ c, r }) {
    const mine = addBuilding('mine', c, r, true);
    mine.veins = { 4: 60, 3: 14 }; // iron ore, and some coal
    mine.left = { 4: 90, 3: 20 };
    mine.full = 110;
    deepenQuarry(mine);
    return 'The old mine is open, and full of iron ore';
  },
};

/** @type {Record<string, (find: Building) => string>} */
const SECOND = {
  camp(camp) {
    const trade = tradeAt(camp);
    for (const person of state.folk) person.skill[trade] = Math.max(person.skill[trade] || 0, RANK_XP[2]);
    return `Everybody is skilled at ${TRADES[trade].toLowerCase()} now`;
  },
  stones({ c, r }) {
    reveal(c, r, 46);
    return 'The lines were a map. You can see far now';
  },
};
