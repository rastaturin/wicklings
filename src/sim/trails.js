import { MATERIALS } from '../data/materials.js';
import { mat } from '../world/grid.js';
import { cellsToCut } from '../world/trail-plan.js';
import { hearth, state } from './state.js';
import { add } from './stock.js';
import { pickIn, tierOf } from './tools.js';

/**
 * @param {TrailPlan} plan
 * @returns {Trail}
 */
export function addTrail(plan) {
  const t = {
    id: state.uid++,
    cells: plan.cells,
    i: 0,
    used: 0,
    laid: 0,
    usedL: 0,
    need: plan.need,
    stock: {},
    rsv: {},
    inc: {},
    crew: 0,
    c: plan.start.c,
    r: plan.start.r,
    from: plan.start,
    t: 0,
    dust: {},
  };
  state.trails.push(t);
  return t;
}

/**
 * @param {Trail} t
 */
export function refund(t) {
  const h = hearth().stock;
  add(h, 'plank', Math.max(0, (t.stock.plank || 0) - t.used));
  add(h, 'ladder', Math.max(0, (t.stock.ladder || 0) - t.usedL));
}

/**
 * @param {Trail} t
 */
export function cancelTrail(t) {
  t.gone = true;
  refund(t);
  state.trails = state.trails.filter((x) => x !== t);
}

/** @type {(t: Trail) => Cell} */
export const trailTip = (t) => (t.i ? { c: t.cells[t.i - 1][0], r: t.cells[t.i - 1][1] } : t.from);

/** @type {(t: Trail) => number} */
export const tierNeed = (t) =>
  t.i < t.cells.length
    ? cellsToCut(t.cells[t.i]).reduce((m, q) => (q[1] > 0.3 ? Math.max(m, MATERIALS[mat[q[0]]].tier) : m), 0)
    : 0;

/**
 * @param {Trail} t
 * @param {Folk} [f]
 * @returns {string | null}
 */
export function trailLacks(t, f) {
  // what holds this trail up right now, or null
  const k = t.cells[t.i];
  if (!k) return null;
  if (k[3] === 'plank' && (t.stock.plank || 0) < Math.ceil((t.laid + 1) / 1.5)) return 'plank';
  if (k[3] === 'rung' && (t.stock.ladder || 0) < t.usedL + k[4]) return 'ladder';
  const n = tierNeed(t);
  return n > tierOf(f) && !pickIn(n) ? 'pick' + n : null;
}

/**
 * @param {TrailCell} cell
 */
export function clearTreesNear(cell) {
  const [c, r] = cell;
  const n = state.trees.length;
  state.trees = state.trees.filter((t) => Math.abs(t.c - c) > 1 || Math.abs(t.r - r) > 1);
  if (state.trees.length !== n) add(hearth().stock, 'log', n - state.trees.length);
}
