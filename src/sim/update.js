import { GOODS } from '../data/goods.js';
import { updateBarge } from './barge.js';
import { updateFolk } from './behaviour.js';
import { moveParticles } from './effects.js';
import { emit } from './events.js';
import { forgetOldJobs, staffWorkplaces } from './hiring.js';
import { inviteGuest, updateGuest } from './guests.js';
import { wearHat } from './jobs.js';
import { planMissingParts } from './missing-parts.js';
import { welcomeNewcomer } from './newcomers.js';
import { lookAround } from './scouting.js';
import { state } from './state.js';
import { inStore, sumOf, turnSlice } from './stock.js';
import { supplyWants } from './wants.js';
import { updateWorldBeyond } from './world.js';

/** The game always moves on by this many seconds, whatever the screen does */
export const STEP = 1 / 30;

const WHEAT_RIPENS = 65; // seconds
const TREE_GROWS = 80;
const SLOW_ROUND = 0.5;

/**
 * One step of time in the whole village
 * @param {number} dt
 */
export function updateWorld(dt) {
  state.age += dt;
  turnSlice();
  updateBarge(dt);
  updatePlants(dt);
  for (const building of state.buildings) if (building.busy > 0) building.busy -= dt;
  for (const person of state.folk.slice()) updateFolk(person, dt);
  updateGuest(dt);
  moveParticles(dt);
  state.slowTimer -= dt;
  if (state.slowTimer >= 0) return;
  state.slowTimer = SLOW_ROUND;
  updateSlowly();
}

/**
 * @param {number} dt
 */
function updatePlants(dt) {
  for (const field of state.buildings)
    if (field.crop > 0 && field.crop < 1) field.crop = Math.min(1, field.crop + dt / WHEAT_RIPENS);
  for (const tree of state.trees) if (tree.grown < 1) tree.grown = Math.min(1, tree.grown + dt / TREE_GROWS);
}

/** What need not happen in every frame */
function updateSlowly() {
  planMissingParts();
  staffWorkplaces();
  removeEmptyPiles();
  welcomeNewcomer();
  lookAround();
  inviteGuest();
  updateWorldBeyond();
  supplyWants();
  forgetOldJobs();
  for (const person of state.folk) {
    wearHat(person);
  }
  for (const good in GOODS) if (inStore(good) > 0) state.made[good] = 1;
  emit('tick');
}

/** A heap goes once it is empty, unless somebody is bringing something to it */
function removeEmptyPiles() {
  state.buildings = state.buildings.filter((pile) => {
    if (pile.type !== 'pile' || sumOf(pile.stock) > 0) return true;
    pile.gone = sumOf(pile.incoming) <= 0;
    return !pile.gone;
  });
}
