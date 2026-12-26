import { clamp } from '../../util/math.js';
import { effectRandom } from '../effects.js';
import { learn, speedAt } from '../folk.js';
import { faceToward } from '../movement.js';
import { finishStep } from '../tasks.js';

// Which way somebody turns to work at each building
/** @type {Record<string, number>} */
const FACE = { hearth: 1.57, bench: 1.57, kiln: 1.57, forge: 1.57, saw: 1.57, bake: 1.57, mill: 1.57 };

/**
 * Work that takes a set time, such as felling a tree, baking or sleeping
 * @param {Folk} person
 * @param {Task} task
 * @param {Step} step
 * @param {number} seconds
 * @param {number} dt
 */
export function workOn(person, task, step, seconds, dt) {
  turnToWork(person, task, step);
  step.t = (step.t || 0) + dt * (step.trade ? speedAt(person, step.trade) : 1);
  person.act = step.act;
  step.tick?.(clamp(step.t / seconds, 0, 1));
  if (step.t < seconds) return;
  if (step.trade) learn(person, step.trade, 1);
  finishStep(person, task);
}

/** @type {(person: Folk, task: Task, step: Step) => void} */
function turnToWork(person, task, step) {
  if (step.at) return faceToward(person, step.at.x, step.at.z);
  if (step.t) return;
  const place = task.refs[0];
  if (place && 'type' in place && FACE[place.type]) person.turn = FACE[place.type];
  else if (step.act === 'dig') person.turn = effectRandom() * 6.28;
}
