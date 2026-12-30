// What a choice costs and what it brings, whoever offers it: a place beyond the mountains, or a guest by the fire
import { RANK_XP, TRADES } from '../data/people.js';
import { reveal } from '../world/fog.js';
import { SITES, river } from '../world/shape.js';
import { emit } from './events.js';
import { addFolk } from './folk.js';
import { campfire } from './needs.js';
import { hearth, state } from './state.js';
import { add, available, recordFlow } from './stock.js';

const DAY_OF_SONG = 300; // seconds
const COMES_BACK = 220; // seconds until a promise is kept
const MAP_SHOWS = 20; // metres around what the miner remembers

/** What is missing for a choice: goods, and 'coins'
 * @type {(option: FindChoice) => string[]} */
export const lacksOf = ({ cost = {}, pays = 0 }) => [
  ...Object.keys(cost).filter((good) => available(hearth(), good) < cost[good]),
  ...(state.coins < pays ? ['coins'] : []),
];

/**
 * Pays for a choice and lets everything happen that it says. Daily goods are counted in sim/world.js.
 * @param {FindChoice} option
 * @returns {boolean} false when the village cannot pay
 */
export function strike(option) {
  if (lacksOf(option).length) return false;
  const { stock } = hearth(),
    { cost = {}, gives = {}, coins = 0, pays = 0, lore, folk = 0, trade, later } = option;
  for (const good in cost) {
    add(stock, good, -cost[good]);
    recordFlow(good, -cost[good]);
  }
  receive(gives);
  state.coins += coins - pays;
  if (lore) state.world.lore[lore] = 1;
  for (let i = 0; i < folk; i++) moveIn(trade);
  if (option.teach)
    for (const person of state.folk)
      for (const each in TRADES) person.skill[each] = Math.max(person.skill[each] || 0, RANK_XP[2]);
  if (option.boost) state.world.song = state.age + DAY_OF_SONG;
  if (option.half) state.world.half = true;
  if (option.more) state.world.more += 0.5;
  if (later) state.world.later.push({ at: state.age + COMES_BACK, gives: later });
  if (option.shows) showWayTo(option.shows);
  return true;
}

/** @param {Goods} goods */
export function receive(goods) {
  for (const good in goods) {
    add(hearth().stock, good, goods[good]);
    recordFlow(good, goods[good]);
  }
}

/** @param {string} [trade] */
function moveIn(trade = 'craft') {
  const { x, z } = campfire(),
    person = addFolk(Math.floor(x) + 1, Math.floor(z) + 2);
  person.skill[trade] = RANK_XP[3];
}

/** The fog lifts around a place, and on the way there from the river
 * @param {string} good */
function showWayTo(good) {
  const { x, z } = SITES[good][0],
    bank = river(z);
  for (let c = bank; c < x; c += 5) reveal(c, z, 11);
  reveal(x, z, MAP_SHOWS);
  emit('look', { x, z });
}
