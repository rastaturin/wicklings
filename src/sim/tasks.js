import { hearth } from './state.js';
import { add } from './stock.js';

/* A task is a list of steps: {go}, {work, act}, {do}, {site}, {trail}. */
/**
 * @param {Folk} f
 */
export function dropTask(f) {
  const t = f.task;
  f.task = null;
  f.act = null;
  if (t) {
    t.undo && t.undo();
    if (f.carry) {
      add(hearth().stock, f.carry, f.n);
      f.carry = null;
    }
  }
}
