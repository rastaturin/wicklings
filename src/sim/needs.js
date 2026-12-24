import { BUILDINGS } from '../data/buildings.js';
import { GOODS, MEAL } from '../data/goods.js';
import { nearestStandable } from '../world/paths.js';
import { nightLevel } from './daylight.js';
import { canReach, isHome } from './geometry.js';
import { hearth, state } from './state.js';
import { add, available, recordFlow } from './stock.js';

/* ---------- eating and sleeping ---------- */
/**
 * @param {Folk} f
 * @returns {Building}
 */
export function bedOf(f) {
  let i = state.folk.indexOf(f);
  for (const b of state.builds) {
    const beds = b.done && BUILDINGS[b.type].beds;
    if (beds) {
      if (i < beds) return b;
      i -= beds;
    }
  }
  return hearth();
}

/**
 * @param {Folk} f
 * @returns {boolean}
 */
export function meetNeeds(f) {
  const h = hearth();
  if (f.food < 0.4 && canReach(f, h)) {
    const g = ['bread', 'berry'].find((g) => available(h, g) > 0);
    if (g) {
      add(h.rsv, g, 1);
      let took = false;
      f.task = {
        refs: [],
        says: 'Going for a meal',
        undo() {
          if (!took) add(h.rsv, g, -1);
        },
        steps: [
          { go: h },
          {
            do() {
              took = true;
              add(h.rsv, g, -1);
              add(h.stock, g, -1);
              recordFlow(g, -1);
              f.snack = g;
              if (f.task) f.task.says = 'Eating ' + GOODS[g].toLowerCase();
            },
          },
          { work: 3, act: 'eat' },
          {
            do() {
              f.food = Math.min(1, f.food + MEAL[g]);
              f.snack = null;
            },
          },
        ],
      };
      return true;
    }
  }
  if (f.rest < 0.25 || (nightLevel() > 0.6 && f.rest < 0.55)) {
    let b = bedOf(f);
    if (!canReach(f, b)) b = h;
    if (!canReach(f, b)) return false;
    f.task = {
      refs: [b],
      says: 'Going to bed',
      undo() {
        f.inside = null;
      },
      steps: [
        { go: b },
        {
          do() {
            f.inside = b;
            if (f.task) f.task.says = 'Asleep';
            state.fire += b.type === 'house' ? 0.15 : 0.3;
            f.cold = false;
            if (state.fire >= 1) {
              if (available(h, 'firewood') > 0) {
                state.fire -= 1;
                add(h.stock, 'firewood', -1);
                recordFlow('firewood', -1);
              } else f.cold = true;
            }
          },
        },
        { work: 24, act: 'sleep' },
        {
          do() {
            f.inside = null;
            f.rest = f.cold ? 0.6 : 1;
            state.fire = Math.min(state.fire, 3);
          },
        },
      ],
    };
    return true;
  }
  return false;
}

export const campfire = () => ({ x: hearth().x - 5, z: hearth().z + 1.5 }); // the campfire, where everybody waits

/**
 * @param {Folk} f
 */
export function restByFire(f) {
  // nobody marches off: with nothing to do they go home and sit by the fire
  const i = state.folk.indexOf(f),
    F = campfire(),
    n = i < 8 ? 8 : 14,
    a = ((i % n) / n) * 6.283 + 0.5,
    d = i < 8 ? 2 : 3.4,
    seat = nearestStandable(F.x + Math.cos(a) * d, F.z + Math.sin(a) * d, 1.5);
  if (seat && canReach(f, seat))
    f.task = {
      idle: true,
      refs: [],
      says: 'Resting by the fire',
      steps: [...(f.c !== seat.c || f.r !== seat.r ? [{ go: seat }] : []), { work: 2.5, act: 'sit', at: F }],
    };
  else
    f.task = {
      idle: true,
      refs: [],
      says: isHome(f) ? 'Resting' : 'Waiting for a trail home',
      steps: [{ work: 1.5, act: 'sit' }],
    };
}

export const bedCount = () => state.builds.reduce((n, b) => n + ((b.done && BUILDINGS[b.type].beds) || 0), 0);
