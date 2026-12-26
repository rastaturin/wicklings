import { ground, resetGround, setGround, terrain } from '../world/grid.js';
import { ix } from '../world/map.js';
import { nearestStandable } from '../world/paths.js';
import { MESA } from '../world/shape.js';
import { addBuilding } from './buildings.js';
import { addFolk } from './folk.js';
import { campfire } from './needs.js';
import { plot } from './plot.js';
import { hearth, state } from './state.js';
import { plantWoods } from './woods.js';

const SETTLERS = 5;

/**
 * A valley as it is when a game starts
 * @param {number} [seed]
 */
export function newWorld(seed = 1) {
  resetGround();
  resetState(seed);
  const home = addLevelled('hearth', 62, 78);
  home.stock = { log: 14, plank: 6, stone: 6, berry: 14, firewood: 4 };
  home.auto = { plank: 12, firewood: 8 };
  addLevelled('lantern', 134, 24);
  addBuilding('chest', MESA.c, MESA.r);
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
  state.clock = 0.3;
  state.age = 0;
  state.won = false;
  state.nextId = 1;
  state.rng = seed;
  state.coins = 0;
  state.market = {};
  state.flow = {};
  state.sliced = 0;
  state.slowTimer = 0;
  state.wanted = new Set();
  state.firewoodOwed = 0;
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
