import { MATERIALS } from '../../data/materials.js';
import { applyCell, cellsToCut } from '../../world/trail-plan.js';
import { dropGood } from '../buildings.js';
import { puff } from '../effects.js';
import { emit } from '../events.js';
import { learn, speedAt } from '../folk.js';
import { distance } from '../geometry.js';
import { faceToward } from '../movement.js';
import { add } from '../stock.js';
import { tierOf, wearPick } from '../tools.js';
import {
  clearTreesNear,
  finishTrail,
  tierNeed,
  trailLacks,
  trailTip,
  usePlank,
  useRungs,
} from '../trails.js';

const ARM = 1.6; // metres from which the next cell can be made
const DIGS = 0.3; // metres to clear that make it digging rather than laying

/**
 * Makes a trail cell by cell, from its tip
 * @param {Folk} person
 * @param {Task} task
 * @param {Trail} trail
 * @param {number} dt
 */
export function digOn(person, task, trail, dt) {
  if (trail.i >= trail.cells.length || trailLacks(trail, person) || tierNeed(trail) > tierOf(person)) {
    trail.crew--;
    person.task = null;
    return;
  }
  const tip = trailTip(trail);
  if (distance(person, tip) > ARM) {
    task.steps.unshift({ go: { c: tip.c, r: tip.r } });
    return;
  }
  const cell = trail.cells[trail.i],
    depth = cellsToCut(cell).reduce((sum, [, over]) => sum + over, 0),
    digs = depth > DIGS,
    trade = digs ? 'mining' : 'building';
  faceToward(person, cell[0] + 0.5, cell[1] + 0.5);
  person.act = digs ? 'dig' : 'hammer';
  trail.t += dt * speedAt(person, trade);
  const seconds = digs ? secondsToDig(person, depth, tierNeed(trail)) : secondsToLay(cell);
  if (trail.t <= seconds) return;
  trail.t = 0;
  makeCell(person, trail, cell, depth);
}

/** @type {(person: Folk, depth: number, tier: number) => number} */
const secondsToDig = (person, depth, tier) => 0.5 + depth * (0.1 + tier * 0.06) * (1 - tierOf(person) * 0.15);

/** @type {(cell: TrailCell) => number} */
const secondsToLay = ([, , , kind, rungs]) =>
  kind === 'plank' ? 0.8 : kind === 'rung' ? 1.2 + rungs * 0.5 : 0.45;

/**
 * @param {Folk} person
 * @param {Trail} trail
 * @param {TrailCell} cell
 * @param {number} depth
 */
function makeCell(person, trail, cell, depth) {
  const [c, r, y, kind, rungs] = cell,
    tier = tierNeed(trail);
  if (kind === 'plank') usePlank(trail);
  if (kind === 'rung') useRungs(trail, rungs);
  keepWhatWasDug(trail, applyCell(cell, trailTip(trail)));
  if (tier) wearPick(person, Math.ceil(depth));
  learn(person, depth > DIGS ? 'mining' : 'building', 0.3);
  trail.i++;
  clearTreesNear(cell);
  puff(c + 0.5, y + 0.4, r + 0.5, 4, tier ? '#8f8a84' : depth > DIGS ? '#7d5f45' : '#c2a06d');
  emit('sound', 'tap');
  if (trail.i >= trail.cells.length) finishTrail(trail);
}

/**
 * Heaps up whole goods at the start of the trail, and remembers the rest for the next cell
 * @param {Trail} trail
 * @param {Record<string, number>} dug cubic metres of each material
 */
function keepWhatWasDug(trail, dug) {
  for (const m in dug) {
    const { gives, per } = MATERIALS[+m];
    if (!gives || !per) continue;
    add(trail.dust, m, dug[m]);
    while (trail.dust[m] >= per) {
      trail.dust[m] -= per;
      dropGood(trail.from.c, trail.from.r, gives, 1);
    }
  }
}
