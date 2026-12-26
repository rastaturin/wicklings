import { MATERIALS } from '../data/materials.js';
import { mat } from '../world/grid.js';
import { cellsToCut } from '../world/trail-plan.js';
import { emit } from './events.js';
import { hearth, state } from './state.js';
import { add, recordFlow } from './stock.js';
import { pickIn, tierOf } from './tools.js';

/**
 * @param {TrailPlan} plan
 * @returns {Trail}
 */
export function addTrail(plan) {
  const t = {
    id: state.nextId++,
    cells: plan.cells,
    i: 0,
    used: 0,
    laid: 0,
    usedL: 0,
    need: plan.need,
    stock: {},
    reserved: {},
    incoming: {},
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
 * @param {Trail} trail
 */
function refund(trail) {
  const store = hearth().stock;
  add(store, 'plank', Math.max(0, (trail.stock.plank || 0) - trail.used));
  add(store, 'ladder', Math.max(0, (trail.stock.ladder || 0) - trail.usedL));
}

/**
 * @param {Trail} trail
 */
export function finishTrail(trail) {
  state.trails = state.trails.filter((other) => other !== trail);
  refund(trail);
  emit('say', 'Trail finished');
  emit('sound', 'done');
}

/**
 * Two planks bridge three cells
 * @param {Trail} trail
 */
export function usePlank(trail) {
  trail.laid++;
  const used = Math.ceil(trail.laid / 1.5);
  if (used === trail.used) return;
  recordFlow('plank', trail.used - used);
  trail.used = used;
}

/**
 * @param {Trail} trail
 * @param {number} n
 */
export function useRungs(trail, n) {
  trail.usedL += n;
  recordFlow('ladder', -n);
}

/**
 * @param {Trail} trail
 */
export function cancelTrail(trail) {
  trail.gone = true;
  refund(trail);
  state.trails = state.trails.filter((other) => other !== trail);
}

/** @type {(t: Trail) => Cell} */
export const trailTip = (trail) =>
  trail.i ? { c: trail.cells[trail.i - 1][0], r: trail.cells[trail.i - 1][1] } : trail.from;

/** @type {(t: Trail) => number} */
export const tierNeed = (trail) =>
  trail.i < trail.cells.length
    ? cellsToCut(trail.cells[trail.i]).reduce(
        (m, q) => (q[1] > 0.3 ? Math.max(m, MATERIALS[mat[q[0]]].tier) : m),
        0,
      )
    : 0;

/**
 * @param {Trail} trail
 * @param {Folk} [person]
 * @returns {string | null}
 */
export function trailLacks(trail, person) {
  // what holds this trail up right now, or null
  const cell = trail.cells[trail.i];
  if (!cell) return null;
  if (cell[3] === 'plank' && (trail.stock.plank || 0) < Math.ceil((trail.laid + 1) / 1.5)) return 'plank';
  if (cell[3] === 'rung' && (trail.stock.ladder || 0) < trail.usedL + cell[4]) return 'ladder';
  const n = tierNeed(trail);
  return n > tierOf(person) && !pickIn(n) ? 'pick' + n : null;
}

/**
 * @param {TrailCell} cell
 */
export function clearTreesNear(cell) {
  const [c, r] = cell;
  const n = state.trees.length;
  state.trees = state.trees.filter((tree) => Math.abs(tree.c - c) > 1 || Math.abs(tree.r - r) > 1);
  if (state.trees.length !== n) add(hearth().stock, 'log', n - state.trees.length);
}
