import { coverAll, isSeen, revealWestOf, uncoverAll } from '../world/fog.js';
import { ground, layLand, resetGround, setGround, terrain } from '../world/grid.js';
import { ix } from '../world/map.js';
import { nearestStandable } from '../world/paths.js';
import { LANTERN, MESA, river } from '../world/shape.js';
import { addBuilding } from './buildings.js';
import { addFolk } from './folk.js';
import { hideFinds, isFind } from './finds.js';
import { isGoodValley } from './good-valley.js';
import { campfire } from './needs.js';
import { plot } from './plot.js';
import { forgetSights } from './scouting.js';
import { hearth, state } from './state.js';
import { freshWorld, raiseGate } from './world.js';
import { plantWoods } from './woods.js';

const SETTLERS = 5;
const FAR_BANK = 11; // metres past the middle of the river that can be seen from the start

/**
 * A valley as it is when a game starts
 * @param {number} [seed]
 * @param {number | null} [valley] which valley it is; null for the one of version 4, which had no fog and no finds
 */
export function newWorld(seed = 1, valley = seed) {
  state.buildings = [];
  state.trails = [];
  layLand(valley);
  resetGround();
  while (valley !== null && !isGoodValley()) {
    layLand(++valley);
    resetGround();
  }
  forgetSights();
  if (valley === null) uncoverAll();
  else coverAll();
  resetState(seed);
  state.valley = valley;
  const home = addLevelled('hearth', 62, 78);
  home.stock = { log: 14, plank: 6, stone: 6, berry: 14, firewood: 4 };
  addLevelled('lantern', LANTERN.c, LANTERN.r);
  addBuilding('chest', MESA.c, MESA.r);
  if (valley !== null) {
    raiseGate();
    hideFinds();
    revealWestOf((r) => river(r) + FAR_BANK);
    for (const building of state.buildings)
      if (isFind(building)) building.found = isSeen(building.c, building.r);
  }
  raiseGate();
  plantWoods();
  for (let i = 0; i < SETTLERS; i++) settle((i / SETTLERS) * 6.28);
  terrain.shaped++;
}

/**
 * @param {number} seed
 */
function resetState(seed) {
  state.folk = [];
  state.buildings = [];
  state.trails = [];
  state.trees = [];
  state.particles = [];
  state.made = {};
  state.age = 0;
  state.won = false;
  state.nextId = 1;
  state.rng = seed;
  state.coins = 0;
  state.known = {};
  state.world = freshWorld();
  state.guest = null;
  state.settled = 0;
  state.market = {};
  state.flow = {};
  state.sliced = 0;
  state.slowTimer = 0;
  state.wanted = new Set();
  state.boat = { t: 150, on: 0, note: '' };
}

/**
 * A building that stands from the start, on level ground
 * @param {string} type
 * @param {number} c
 * @param {number} r
 */
function addLevelled(type, c, r) {
  const y = ground[ix(c, r)];
  for (const [i] of plot(type, c, r)) setGround(i, y);
  return addBuilding(type, c, r, type === 'hearth');
}

/**
 * One of the first people, by the fire and facing it
 * @param {number} angle
 */
function settle(angle) {
  const fire = campfire(),
    spot = nearestStandable(fire.x + Math.cos(angle) * 2, fire.z + Math.sin(angle) * 2, 2) || hearth(),
    person = addFolk(spot.c, spot.r);
  person.yaw = person.turn = Math.atan2(fire.x - person.x, fire.z - person.z);
}

/**
 * Leaves this valley for another one. Five people go, the most skilled, and take along what the village has learned.
 * @param {number} seed
 */
export function settleNextValley(seed) {
  const skillOf = (/** @type {Folk} */ person) => Object.values(person.skill).reduce((sum, n) => sum + n, 0),
    who = state.folk
      .slice()
      .sort((a, b) => skillOf(b) - skillOf(a))
      .slice(0, SETTLERS),
    { lore, nth } = state.world;
  newWorld(seed);
  who.forEach(({ name, look, skill }, i) => Object.assign(state.folk[i], { name, look, skill }));
  Object.assign(state.world, { lore, nth: nth + 1 });
}
