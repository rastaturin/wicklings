import { DAY } from '../data/balance.js';
import { BUILDINGS } from '../data/buildings.js';
import { GOODS } from '../data/goods.js';
import { updateBarge } from './barge.js';
import { updateFolk } from './behaviour.js';
import { planMissingParts } from './crafting.js';
import { isInDark } from './daylight.js';
import { emit } from './events.js';
import { addFolk } from './folk.js';
import { canReach, distance, isHome } from './geometry.js';
import { crewOf, hasPlenty } from './jobs.js';
import { bedCount } from './needs.js';
import { hearth, state } from './state.js';
import { mealsInStore, turnSlice } from './stock.js';

/**
 * @param {number} dt
 */
export function updateWorld(dt) {
  state.age += dt;
  state.clock = (state.clock + dt / DAY) % 1;
  turnSlice();
  updateBarge(dt);
  for (const b of state.builds) if (b.crop > 0 && b.crop < 1) b.crop = Math.min(1, b.crop + dt / 65);
  for (const t of state.trees) if (t.g < 1) t.g = Math.min(1, t.g + dt / 80);
  for (const b of state.builds) if (b.busy > 0) b.busy -= dt;
  for (const f of state.folk.slice()) updateFolk(f, dt);
  for (const p of state.parts) {
    p.t -= dt * 1.1;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    p.vy -= 4 * dt;
  }
  state.parts = state.parts.filter((p) => p.t > 0);
  if ((state.slow -= dt) < 0) {
    state.slow = 0.5;
    const h = hearth();
    planMissingParts();
    for (const b of state.builds)
      if (b.done && BUILDINGS[b.type].job) {
        const crew = crewOf(b),
          loose = crew.filter((f) => !f.pin);
        b.idle = hasPlenty(b, crew.length ? 1 : 0.7);
        if (b.want === 0)
          for (const f of crew) {
            f.job = null;
            f.pin = false;
          }
        else if (loose.length && crew.length > (b.idle ? 0 : b.want)) loose[loose.length - 1].job = null;
        else if (!b.idle && crew.length < b.want) {
          const free = state.folk.filter((f) => !f.job && f.role === 'any' && f.shy !== b && canReach(f, b));
          if (free.length > 1) {
            free.sort((p, q) => distance(p, b) - distance(q, b));
            free[0].job = b;
          }
        }
      }
    state.builds = state.builds.filter((b) => {
      if (b.type !== 'pile' || Object.values(b.stock).some((n) => n > 0)) return true;
      b.gone = !Object.values(b.inc).some((n) => n > 0);
      return !b.gone;
    });
    if (
      state.folk.length < bedCount() &&
      mealsInStore() >= state.folk.length * 0.5 + 3 &&
      state.age > (state.boat.next || 0)
    ) {
      const d = state.builds.filter((b) => b.done && BUILDINGS[b.type].beds && isHome(b)).pop() || h;
      state.boat.next = state.age + 25;
      const f = addFolk(d.c, d.r);
      emit('say', f.name + ' has moved in');
      emit('sound', 'done');
    }
    for (const f of state.folk) f.dim = isInDark(f);
    for (const f of state.folk)
      if (f.shy && state.age - (f.shyAt || (f.shyAt = state.age)) > 40) {
        f.shy = null;
        f.shyAt = 0;
      }
    for (const f of state.folk) f.hat = f.job ? f.job.type : f.role === 'any' ? null : f.role;
    for (const k in GOODS) if (h.stock[k] > 0) state.made[k] = 1;
    emit('tick');
  }
}
