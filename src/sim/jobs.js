import { BUILDINGS } from '../data/buildings.js';
import { ENOUGH } from '../data/goods.js';
import { veinGood, veinTier } from './quarry.js';
import { hearth, state } from './state.js';
import { available } from './stock.js';
import { dropTask } from './tasks.js';
import { pickIn, tierOf } from './tools.js';

/* ---------- jobs ---------- */
/** @type {(b: Building) => Folk[]} */
export const crewOf = (b) => state.folk.filter((f) => f.job === b);

/** @type {(f: Folk) => string} */
export const jobName = (f) =>
  f.job
    ? /** @type {string} */ (BUILDINGS[f.job.type].job)
    : f.role === 'carrier'
      ? 'Carrier'
      : f.role === 'builder'
        ? 'Builder'
        : 'Helper';

/**
 * @param {Folk} f
 * @param {string | Building} to
 */
export function assign(f, to) {
  // to: 'any', 'carrier', 'builder', or a workplace
  if (f.job && f.job !== to) {
    const b = f.job;
    f.job = null;
    if (f.pin && !crewOf(b).some((o) => o.pin)) b.want = Math.max(1, crewOf(b).length);
    f.shy = b;
  }
  if (typeof to === 'string') {
    f.role = to;
    f.pin = false;
  } else {
    const crew = crewOf(to).filter((o) => o !== f);
    if (crew.length >= 2) {
      const o = crew.find((o) => !o.pin) || crew[0];
      o.job = null;
      o.pin = false;
      o.shy = to;
    }
    f.role = 'any';
    f.job = to;
    f.pin = true;
    f.shy = null;
    to.want = Math.max(to.want, crewOf(to).length);
  }
  if (f.task && !f.carry && !f.inside) dropTask(f);
  f.wait = 0;
}

// A workshop with nothing useful to do lets its worker go until stocks run down
/**
 * @param {Building} b
 * @param {number} share
 * @returns {boolean}
 */
export function hasPlenty(b, share) {
  const h = hearth().stock,
    T = BUILDINGS[b.type],
    low = (/** @type {string} */ r) => (h[r] || 0) < ENOUGH[r] * share;
  if (b.type === 'field' && b.crop > 0 && b.crop < 1) return true;
  if (b.type === 'field' && b.crop >= 1) return false;
  if (b.type !== 'mine') return !low(b.type === 'wood' ? 'log' : /** @type {string} */ (T.out));
  let t = pickIn(1) ? 3 : 0;
  while (t > 0 && available(hearth(), 'pick' + t) <= 0) t--;
  for (const f of state.folk) if (f.job === b || (share < 1 && !f.job)) t = Math.max(t, tierOf(f));
  b.lack =
    Object.values(b.left).some((n) => n > 0) &&
    !Object.keys(b.veins).some((k) => b.left[k] > 0 && veinTier(k) <= t);
  return !Object.keys(b.veins).some((k) => b.left[k] > 0 && veinTier(k) <= t && low(veinGood(k)));
}
