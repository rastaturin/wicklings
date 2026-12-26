import { WALK_SPEED } from '../data/balance.js';
import { clamp, lerp } from '../util/math.js';
import { deck, ladder, reshaped, topOf, wear } from '../world/grid.js';
import { ix } from '../world/map.js';
import { ROUND, STEEP, distancesFrom, stepCost } from '../world/paths.js';
import { pace } from './folk.js';

/**
 * @param {Folk} person
 * @param {number} dt
 * @returns {boolean | null}
 */
export function stepToward(person, dt) {
  // move toward the current goal; true on arrival, null when there is no way
  const goal = person.task && person.task.steps[0].go;
  if (!goal) return null;
  if (!person.next) {
    if (person.c === goal.c && person.r === goal.r) return true;
    const d = distancesFrom(goal.c, goal.r),
      k = ix(person.c, person.r),
      here = d[k];
    if (here < 0) return null;
    let best = 1e9;
    for (const [a, b] of ROUND) {
      const c = person.c + a,
        r = person.r + b,
        n = ix(c, r);
      if (d[n] < 0 || d[n] >= here) continue;
      const w = stepCost(k, person.c, person.r, c, r);
      if (!w) continue;
      const v = d[n] + w + (person.way === a + b * 3 ? 0 : 0.4);
      if (v < best) {
        best = v;
        person.next = { c, r, w: a + b * 3 };
      }
    }
    if (!person.next) return null;
    person.way = person.next.w;
    person.stepProgress = 0;
    const n = ix(person.next.c, person.next.r);
    if (Math.abs(topOf(n) - topOf(k)) > STEEP + 0.3 && ladder[n] && ladder[k])
      person.next.up = Math.abs(topOf(n) - topOf(k)) + 1;
  }
  return (moveAlong(person, dt), false);
}

/**
 * @param {Folk} person
 * @param {number} dt
 */
export function moveAlong(person, dt) {
  const n = person.next;
  if (!n) return;
  const k = ix(n.c, n.r),
    y0 = (n.y0 ??= person.y),
    x0 = (n.x0 ??= person.x),
    z0 = (n.z0 ??= person.z),
    x1 = n.c + 0.5,
    z1 = n.r + 0.5,
    y1 = topOf(k),
    far = n.up || Math.hypot(x1 - x0, z1 - z0) || 0.01;
  person.moving = 1;
  person.stepProgress +=
    ((dt *
      WALK_SPEED *
      (person.carry && !person.barrow ? 0.88 : 1) *
      (person.task && person.task.idle ? 0.72 : 1) *
      (wear[k] > 0.6 ? 1.12 : 1) *
      pace(person)) /
      far) *
    (n.up ? 0.55 : 1);
  if (person.stepProgress >= 1) {
    person.c = n.c;
    person.r = n.r;
    person.x = x1;
    person.z = z1;
    person.y = y1;
    person.climb = 0;
    person.next = null;
    if (wear[k] < 1 && deck[k] !== deck[k]) {
      const w = wear[k];
      wear[k] = Math.min(1, w + 0.012);
      if (((w * 12) | 0) !== ((wear[k] * 12) | 0)) reshaped.push(k);
    }
    return;
  }
  if (n.up) {
    // up or down a ladder: over to the foot of it, along the rungs, then off
    const rise = y1 > y0,
      q = clamp((person.stepProgress - 0.12) / 0.76, 0, 1),
      side = rise ? 0.3 : 0.7,
      u =
        person.stepProgress < 0.12
          ? (person.stepProgress / 0.12) * side
          : person.stepProgress > 0.88
            ? lerp(side, 1, (person.stepProgress - 0.88) / 0.12)
            : side;
    person.x = lerp(x0, x1, u);
    person.z = lerp(z0, z1, u);
    person.y = lerp(y0, y1, q);
    person.climb = person.stepProgress > 0.08 && person.stepProgress < 0.92 ? 1 : 0;
    person.turn = Math.atan2(x1 - x0, z1 - z0) + (rise ? 0 : Math.PI);
  } else {
    person.climb = 0;
    person.x = lerp(x0, x1, person.stepProgress);
    person.z = lerp(z0, z1, person.stepProgress);
    person.y = lerp(y0, y1, person.stepProgress);
    person.turn = Math.atan2(x1 - x0, z1 - z0);
  }
}

/** @type {(f: Folk, x: number, z: number) => void} */
export const faceToward = (person, x, z) => {
  if (Math.hypot(x - person.x, z - person.z) > 0.05) person.turn = Math.atan2(x - person.x, z - person.z);
};
