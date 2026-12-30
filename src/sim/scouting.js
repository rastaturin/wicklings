// Seeing the valley: the fog lifts around people and what they build
import { FIND_TYPES } from '../data/finds.js';
import { BUILDINGS } from '../data/buildings.js';
import { fog, isSeen, reveal } from '../world/fog.js';
import { ground, nearRiver } from '../world/grid.js';
import { ix } from '../world/map.js';
import { LANTERN, SITES } from '../world/shape.js';
import { emit } from './events.js';
import { distance } from './geometry.js';
import { state } from './state.js';

const SIGHT = 12; // metres somebody sees while they go about their work
const MEADOW = 5; // the height of the meadow; from higher up one sees further
const ACROSS = 9; // metres more over open water, enough to see the other bank
const TOWER_SHOWS = 34; // metres

/** @type {(person: Folk) => number} */
const sightOf = (person) => {
  const high = Math.max(0, ground[ix(person.c, person.r)] - MEADOW - 1);
  const water = nearRiver(person.c, person.r) ? ACROSS : 0;
  return SIGHT + water + Math.min(12, high * 1.6);
};

/** Lifts the fog where people are, and tells what they found */
export function lookAround() {
  for (const person of state.folk) reveal(person.c, person.r, sightOf(person));
  // the lantern is tall, and shows from below the cliff
  if (state.folk.some((person) => distance(person, LANTERN) < TOWER_SHOWS)) reveal(LANTERN.c, LANTERN.r, 15);
  if (fog.version === lookedAt) return;
  lookedAt = fog.version;
  for (const building of state.buildings) {
    if (building.found || !FIND_TYPES[building.type] || !isSeen(building.c, building.r - 1)) continue;
    building.found = true;
    emit('find', building);
    return; // one at a time
  }
  for (const [what, text] of SIGHTS) {
    if (state.known[what] || !hasSeen(what)) continue;
    state.known[what] = 1;
    if (state.age > 3) emit('say', text);
    return;
  }
  lookedAt = fog.version;
}

let lookedAt = -1;

/** After another game was opened */
export function forgetSights() {
  lookedAt = -1;
}

const SIGHTS = [
  ['ore', 'Rusty ground: that is iron ore'],
  ['glow', 'A ring of granite, and something glows behind it'],
  ['lantern', 'There it stands, up on the cliff: the Old Lantern'],
  ['sand', 'A beach. Good sand for glass'],
  ['coal', 'Black ground: that is coal'],
  ['clay', 'Red ground: that is clay'],
  ['stone', 'Grey ground: good limestone'],
];

/** Whether anybody has seen a place for this good, or the lantern
 * @type {(what: string) => boolean} */
export const hasSeen = (what) =>
  what === 'lantern' ? isSeen(LANTERN.c, LANTERN.r) : SITES[what].some(({ x, z }) => isSeen(x, z));

/** What a new building shows of the land around it
 * @param {Building} building */
export const seeAround = ({ cx, cz, type }) =>
  reveal(cx, cz, type === 'belfry' ? 30 : BUILDINGS[type].w + 12);
