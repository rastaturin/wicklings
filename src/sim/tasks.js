import { hearth } from './state.js';
import { add } from './stock.js';

/* A task is a list of steps: {go}, {work, act}, {do}, {site}, {trail}. */
/**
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
