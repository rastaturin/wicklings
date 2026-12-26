import { hearth } from './state.js';
import { add } from './stock.js';

/**
 * Goes on to the next step, or is done
 * @param {Folk} person
 * @param {Task} task
 */
export function finishStep(person, task) {
  task.steps.shift();
  if (task.steps.length) return;
  person.task = null;
  person.wait = 0;
}

/**
 * Gives up what somebody is doing. What they carry goes to the hearth.
 * @param {Folk} person
 */
export function dropTask(person) {
  const task = person.task;
  person.task = null;
  person.act = null;
  if (task) {
    task.undo && task.undo();
    if (person.carry) {
      add(hearth().stock, person.carry, person.carryCount);
      person.carry = null;
    }
  }
}
