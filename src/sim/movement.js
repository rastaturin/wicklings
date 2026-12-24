import { WALK_SPEED } from '../data/balance.js';
import { clamp, lerp } from '../util/math.js';
import { deck, ladder, reshaped, topOf, wear } from '../world/grid.js';
import { ix } from '../world/map.js';
import { ROUND, STEEP, distancesFrom, stepCost } from '../world/paths.js';
import { pace } from './folk.js';

/**
 * @param {Folk} f
 * @param {number} dt
 * @returns {boolean | null}
 */
export function stepToward(f, dt) {
  // move toward the current goal; true on arrival, null when there is no way
  const goal = f.task && f.task.steps[0].go;
  if (!goal) return null;
  if (!f.next) {
    if (f.c === goal.c && f.r === goal.r) return true;
    const d = distancesFrom(goal.c, goal.r),
      k = ix(f.c, f.r),
      here = d[k];
    if (here < 0) return null;
    let best = 1e9;
    for (const [a, b] of ROUND) {
      const c = f.c + a,
        r = f.r + b,
        n = ix(c, r);
      if (d[n] < 0 || d[n] >= here) continue;
      const w = stepCost(k, f.c, f.r, c, r);
      if (!w) continue;
      const v = d[n] + w + (f.way === a + b * 3 ? 0 : 0.4);
      if (v < best) {
        best = v;
        f.next = { c, r, w: a + b * 3 };
      }
    }
    if (!f.next) return null;
    f.way = f.next.w;
    f.p = 0;
    const n = ix(f.next.c, f.next.r);
    if (Math.abs(topOf(n) - topOf(k)) > STEEP + 0.3 && ladder[n] && ladder[k])
      f.next.up = Math.abs(topOf(n) - topOf(k)) + 1;
  }
  return (moveAlong(f, dt), false);
}

/**
 * @param {Folk} f
 * @param {number} dt
 */
export function moveAlong(f, dt) {
  const n = f.next;
  if (!n) return;
  const k = ix(n.c, n.r),
    y0 = (n.y0 ??= f.y),
    x0 = (n.x0 ??= f.x),
    z0 = (n.z0 ??= f.z),
    x1 = n.c + 0.5,
    z1 = n.r + 0.5,
    y1 = topOf(k),
    far = n.up || Math.hypot(x1 - x0, z1 - z0) || 0.01;
  f.moving = 1;
  f.p +=
    ((dt *
      WALK_SPEED *
      (f.carry && !f.barrow ? 0.88 : 1) *
      (f.task && f.task.idle ? 0.72 : 1) *
      (wear[k] > 0.6 ? 1.12 : 1) *
      pace(f)) /
      far) *
    (n.up ? 0.55 : 1);
  if (f.p >= 1) {
    f.c = n.c;
    f.r = n.r;
    f.x = x1;
    f.z = z1;
    f.y = y1;
    f.climb = 0;
    f.next = null;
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
      q = clamp((f.p - 0.12) / 0.76, 0, 1),
      side = rise ? 0.3 : 0.7,
      u = f.p < 0.12 ? (f.p / 0.12) * side : f.p > 0.88 ? lerp(side, 1, (f.p - 0.88) / 0.12) : side;
    f.x = lerp(x0, x1, u);
    f.z = lerp(z0, z1, u);
    f.y = lerp(y0, y1, q);
    f.climb = f.p > 0.08 && f.p < 0.92 ? 1 : 0;
    f.turn = Math.atan2(x1 - x0, z1 - z0) + (rise ? 0 : Math.PI);
  } else {
    f.climb = 0;
    f.x = lerp(x0, x1, f.p);
    f.z = lerp(z0, z1, f.p);
    f.y = lerp(y0, y1, f.p);
    f.turn = Math.atan2(x1 - x0, z1 - z0);
  }
}

/** @type {(f: Folk, x: number, z: number) => void} */
export const faceToward = (f, x, z) => {
  if (Math.hypot(x - f.x, z - f.z) > 0.05) f.turn = Math.atan2(x - f.x, z - f.z);
};
