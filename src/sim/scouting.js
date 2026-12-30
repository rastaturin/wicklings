// Seeing the valley: the fog lifts around people and buildings, and scouts go where nobody has been
import { FIND_TYPES } from '../data/finds.js';
import { BUILDINGS } from '../data/buildings.js';
import { fog, isSeen, reveal } from '../world/fog.js';
import { ground, nearRiver } from '../world/grid.js';
import { MAP_DEPTH, MAP_WIDTH, ix } from '../world/map.js';
import { distancesFrom } from '../world/paths.js';
import { LANTERN, SITES } from '../world/shape.js';
import { emit } from './events.js';
import { distance } from './geometry.js';
import { state } from './state.js';
import { dropTask } from './tasks.js';

const SIGHT = 9; // metres somebody sees while they go about their work
const SCOUT_SIGHT = 17;
const MEADOW = 5; // the height of the meadow; from higher up one sees further
const ACROSS = 9; // metres more over open water, enough to see the other bank
const TOWER_SHOWS = 34; // metres
const STOPS = 4; // places a scout looks at before coming home

/** @type {(person: Folk) => number} */
const sightOf = (person) => {
  const high = Math.max(0, ground[ix(person.c, person.r)] - MEADOW - 1);
  const water = nearRiver(person.c, person.r) ? ACROSS : 0;
  return (person.task?.scouts ? SCOUT_SIGHT : SIGHT) + water + Math.min(12, high * 1.6);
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

/* ---------- scouts ---------- */

/**
 * Sends somebody to look at a place, as close as they can get on foot
 * @param {number} x
 * @param {number} z
 * @returns {{ person: Folk, short: number } | null} who goes, and how far from the place they have to stop
 */
export function sendScout(x, z) {
  const person = freeScout(x, z);
  if (!person) return null;
  const goal = nearestTo(person, x, z);
  if (!goal) return null;
  if (person.task) dropTask(person);
  person.wait = 0;
  person.task = {
    scouts: true,
    refs: [],
    says: 'Scouting',
    steps: [{ go: goal }, { work: 1.5 }],
  };
  goOn(person, person.task, STOPS - 1);
  state.scouted++;
  return { person, short: Math.hypot(goal.c - x, goal.r - z) };
}

/** After each stop a scout looks where the fog is nearest, and goes there too
 * @type {(person: Folk, task: Task, stops: number) => void} */
function goOn(person, task, stops) {
  task.steps.push({
    do() {
      const next = stops > 0 ? edgeOfFog(person) : null;
      if (!next) return;
      task.steps.push({ go: next }, { work: 1 });
      goOn(person, task, stops - 1);
    },
  });
}

/** @type {(x: number, z: number) => Folk | undefined} */
function freeScout(x, z) {
  const far = (/** @type {Folk} */ person) =>
    Math.hypot(person.x - x, person.z - z) +
    (person.task?.idle || !person.task ? 0 : 60) +
    (person.job ? 60 : 0) +
    (person.pin || person.role !== 'any' ? 120 : 0);
  return state.folk
    .filter((person) => !person.carry && !person.task?.scouts && !person.task?.craft)
    .sort((a, b) => far(a) - far(b))[0];
}

/**
 * The cell nearest to a place that somebody can walk to
 * @param {Folk} person
 * @param {number} x
 * @param {number} z
 * @returns {Cell | null}
 */
function nearestTo(person, x, z) {
  return bestCell(person, (c, r) => Math.hypot(c + 0.5 - x, r + 0.5 - z));
}

/** Where a scout goes next: close by, and with fog still around
 * @param {Folk} person */
function edgeOfFog(person) {
  const ways = distancesFrom(person.c, person.r);
  return bestCell(person, (c, r) => {
    const way = ways[ix(c, r)] / 5;
    if (way < 8 || way > 45 || c % 3 || r % 3) return Infinity;
    let hidden = 0;
    for (const [a, b] of AROUND) {
      const u = c + a * 11,
        v = r + b * 11;
      if (u > 8 && v > 8 && u < MAP_WIDTH - 8 && v < MAP_DEPTH - 14 && !isSeen(u, v)) hidden++;
    }
    return hidden ? way - hidden * 9 : Infinity;
  });
}

const AROUND = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [0.7, 0.7],
  [-0.7, 0.7],
  [0.7, -0.7],
  [-0.7, -0.7],
];

/** @type {(person: Folk, badness: (c: number, r: number) => number) => Cell | null} */
function bestCell(person, badness) {
  const ways = distancesFrom(person.c, person.r);
  let best = null,
    least = Infinity;
  for (let r = 3; r < MAP_DEPTH - 3; r++)
    for (let c = 3; c < MAP_WIDTH - 3; c++) {
      if (ways[ix(c, r)] < 0) continue;
      const bad = badness(c, r);
      if (bad >= least) continue;
      least = bad;
      best = { c, r };
    }
  return best;
}

/** What a new building shows of the land around it
 * @param {Building} building */
export const seeAround = ({ cx, cz, type }) => reveal(cx, cz, type === 'belfry' ? 30 : BUILDINGS[type].w + 8);
