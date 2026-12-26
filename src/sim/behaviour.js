import { DAY } from '../data/balance.js';
import { canStand } from '../world/grid.js';
import { nearestStandable } from '../world/paths.js';
import { startCraft } from './crafting.js';
import { haul } from './hauling.js';
import { findLabour } from './labour.js';
import { moveAlong } from './movement.js';
import { meetNeeds, restByFire } from './needs.js';
import { hearth, state } from './state.js';
import { takeStep } from './steps/index.js';
import { dropTask } from './tasks.js';
import { startWork } from './work/index.js';

const THINK_EVERY = 0.3; // seconds between looks for something to do
const PARTY = 14; // seconds of cheering once the lantern is lit

/**
 * What somebody does next, the most pressing thing first
 * @param {Folk} person
 */
function chooseTask(person) {
  if (state.won && state.age - state.won < PARTY) return cheer(person);
  if (meetNeeds(person)) return;
  if (person.job && startWork(person, person.job)) return;
  if (person.role !== 'carrier' && (findLabour(person) || startCraft(person))) return;
  if (person.role !== 'builder' && haul(person)) return;
  restByFire(person);
}

/**
 * @param {Folk} person
 */
function cheer(person) {
  person.task = { idle: true, refs: [], says: 'Celebrating', steps: [{ work: 1.5, act: 'cheer' }] };
}

/**
 * @param {Folk} person
 * @param {number} dt
 */
export function updateFolk(person, dt) {
  person.food = Math.max(0, person.food - dt / DAY);
  if (!person.inside) person.rest = Math.max(0, person.rest - dt / (DAY * 1.15));
  person.moving = 0;
  person.love = Math.max(0, person.love - dt);
  if (!person.next && !canStand(person.c, person.r)) stepAside(person);
  const { task } = person;
  if (!task) lookAround(person, dt);
  else if (task.refs.some((site) => site.gone)) dropTask(person);
  else takeStep(person, task, dt);
}

/**
 * Something now stands where this person is
 * @param {Folk} person
 */
function stepAside(person) {
  const spot = nearestStandable(person.x, person.z, 9) || hearth();
  person.next = { c: spot.c, r: spot.r };
  person.stepProgress = 0;
}

/**
 * @param {Folk} person
 * @param {number} dt
 */
function lookAround(person, dt) {
  if (person.next) return moveAlong(person, dt);
  person.wait -= dt;
  if (person.wait > 0) {
    person.act = null;
    return;
  }
  person.wait = THINK_EVERY;
  chooseTask(person);
}
