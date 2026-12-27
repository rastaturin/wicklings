// A task is a list of steps, see Step in types.d.ts. Each kind of step that takes time is a file here.
import { moveAlong, stepToward } from '../movement.js';
import { dropTask, finishStep } from '../tasks.js';
import { buildOn } from './build.js';
import { digOn } from './trail.js';
import { workOn } from './work.js';

/**
 * Goes on with the first step of somebody's task
 * @param {Folk} person
 * @param {Task} task
 * @param {number} dt
 */
export function takeStep(person, task, dt) {
  const step = task.steps[0];
  person.act = null;
  if (!step) {
    person.task = null;
    return;
  }
  if (step.go) walkOn(person, task, dt);
  else if (person.next) moveAlong(person, dt);
  else if (step.do) {
    step.do();
    finishStep(person, task);
  } else if (step.work !== undefined) workOn(person, task, /** @type {WorkStep} */ (step), dt);
  else if (step.site) buildOn(person, step.site, dt);
  else if (step.trail) digOn(person, task, step.trail, dt);
}

/**
 * @param {Folk} person
 * @param {Task} task
 * @param {number} dt
 */
function walkOn(person, task, dt) {
  const arrived = stepToward(person, dt);
  if (arrived) finishStep(person, task);
  else if (arrived === null) {
    dropTask(person);
    person.wait = 1;
  }
}
