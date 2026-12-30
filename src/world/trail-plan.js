import { GRANITE, MATERIALS } from '../data/materials.js';
import { clamp, hash, lerp } from '../util/math.js';
import {
  block,
  deck,
  ground,
  groundChanged,
  ladder,
  landAt,
  mat,
  paved,
  reshaped,
  setGround,
  terrain,
  topOf,
  wear,
} from './grid.js';
import { isSeen } from './fog.js';
import { MAP_DEPTH, MAP_WIDTH, ix } from './map.js';
import { ROUND, STEEP, nearestStandable, stepCost } from './paths.js';

const LONGEST = 60; // cells

/**
 * A trail between two points. Gentle ones run straight: they cut through what is higher and bridge what is lower.
 * Steep ones follow the land and get ladders.
 * @param {number} x0
 * @param {number} z0
 * @param {number} x1
 * @param {number} z1
 * @param {Int16Array} home how far each cell is from the hearth, below 0 where nobody can get to
 * @returns {TrailPlan}
 */
export function planTrail(x0, z0, x1, z1, home) {
  let from = endNear(x0, z0, home),
    to = endNear(x1, z1, home);
  if (!from.ok && to.ok) [from, to] = [to, from];
  const way = lineBetween(from, to);
  /** @type {TrailPlan} */
  const plan = {
    cells: [],
    start: { c: from.c, r: from.r },
    need: {},
    planks: 0,
    rungs: 0,
    tier: 0,
    dig: 0,
    error: '',
  };
  if (!from.ok) fail(plan, 'Start or end the trail where your folk can walk');
  if (way.length < 2) fail(plan, 'Drag to draw a trail');
  if (way.length > LONGEST) fail(plan, 'Too long. Do it in two stretches');
  if (way.length < 2) return plan;
  const steep = Math.abs(to.y - from.y) / way.length > 0.5;
  let last = { i: ix(from.c, from.r), y: from.y };
  way.forEach(({ c, r }, k) => {
    const i = ix(c, r);
    if (block[i]) fail(plan, 'A building is in the way');
    if (!isSeen(c, r)) fail(plan, 'Nobody has seen that far. Send a scout first');
    const { y, kind, cost } = steep
      ? climbTo(plan, i, last)
      : levelAt(i, lerp(from.y, to.y, (k + 1) / way.length));
    addCell(plan, [c, r, Math.round(y * 100) / 100, kind, cost]);
    last = { i, y };
  });
  if (plan.planks) plan.need.plank = Math.ceil(plan.planks / 1.5);
  if (plan.rungs) plan.need.ladder = plan.rungs;
  return plan;
}

/**
 * Only the first thing that is wrong is worth telling
 * @param {TrailPlan} plan
 * @param {string} error
 */
function fail(plan, error) {
  plan.error ||= error;
}

/**
 * Where a trail can start or end: best where people can get to, with room to walk around
 * @param {number} x
 * @param {number} z
 * @param {Int16Array} home
 * @returns {Standable & { ok: boolean }}
 */
function endNear(x, z, home) {
  const spot =
    nearestStandable(x, z, 3.6, (c, r) => home[ix(c, r)] >= 0 && isOpen(c, r)) ||
    nearestStandable(x, z, 3.2, isOpen);
  if (spot) return { ...spot, ok: home[ix(spot.c, spot.r)] >= 0 };
  return {
    c: clamp(Math.floor(x), 3, MAP_WIDTH - 4),
    r: clamp(Math.floor(z), 3, MAP_DEPTH - 4),
    y: Math.max(0.9, landAt(x, z)),
    ok: false,
  };
}

/** @type {(c: number, r: number) => boolean} */
const isOpen = (c, r) => ROUND.filter(([dc, dr]) => stepCost(ix(c, r), c, r, c + dc, r + dr)).length > 6;

/**
 * The cells of a straight line, without the first one. Each shares a side with the one before.
 * @param {Cell} from
 * @param {Cell} to
 * @returns {Cell[]}
 */
function lineBetween(from, to) {
  const way = [],
    dc = Math.abs(to.c - from.c),
    dr = Math.abs(to.r - from.r);
  let { c, r } = from,
    ahead = dc - dr; // above 0 when it is the turn of the columns
  while (c !== to.c || r !== to.r) {
    if (ahead > 0 || (ahead === 0 && dc >= dr)) {
      c += Math.sign(to.c - from.c);
      ahead -= 2 * dr;
    } else {
      r += Math.sign(to.r - from.r);
      ahead += 2 * dc;
    }
    way.push({ c, r });
  }
  return way;
}

/**
 * A cell of a steep trail: a step, or a ladder where it is too high for one
 * @param {TrailPlan} plan
 * @param {number} i
 * @param {{ i: number, y: number }} last the cell before
 */
function climbTo(plan, i, last) {
  const y = topOf(i),
    rise = Math.abs(y - last.y);
  if (y < 0.3) fail(plan, 'Too steep. Start further back');
  if (rise <= STEEP - 0.02) return { y, kind: 'step', cost: 0 };
  if (mat[i] === GRANITE || mat[last.i] === GRANITE)
    fail(plan, 'Ladders do not hold in granite. Cut through it on the level');
  return { y, kind: 'rung', cost: Math.max(1, Math.round(rise / 1.6)) };
}

/**
 * A cell of a gentle trail, which should run at height y: a bridge, a cutting or just a path
 * @param {number} i
 * @param {number} y
 */
function levelAt(i, y) {
  const land = ground[i];
  if (!Number.isNaN(deck[i])) return { y: deck[i], kind: 'keep', cost: 0 };
  if (y - land > 0.95 || land < 0.3) return { y, kind: 'plank', cost: 1 };
  return { y, kind: land - y > 0.35 ? 'dig' : 'path', cost: 0 };
}

/**
 * @param {TrailPlan} plan
 * @param {TrailCell} cell
 */
function addCell(plan, cell) {
  const [, , , kind, cost] = cell;
  if (kind === 'plank') plan.planks += cost;
  if (kind === 'rung') plan.rungs += cost;
  for (const [i, depth] of cellsToCut(cell)) {
    if (depth > 0.3) plan.tier = Math.max(plan.tier, MATERIALS[mat[i]].tier);
    plan.dig += depth;
  }
  plan.cells.push(cell);
}

// What one stretch of trail has to clear: [cell, how much]. A cutting is three metres wide.
/**
 * @param {TrailCell} cell
 * @returns {[i: number, depth: number][]}
 */
export function cellsToCut(cell) {
  const [c, r, y, kind] = cell;
  if (kind === 'rung' || kind === 'keep' || kind === 'step') return [];
  /** @type {[number, number][]} */
  const o = [];
  for (const [a, b] of [[0, 0], ...ROUND]) {
    const i = ix(c + a, r + b);
    if ((kind === 'plank' && (a || b)) || block[i] || deck[i] === deck[i]) continue;
    const over = ground[i] - y;
    if (over > (a || b ? 0.3 : 0.02)) o.push([i, over]);
  }
  return o;
}

/**
 * @param {TrailCell} cell
 * @param {Cell} before
 * @returns {Record<string, number>}
 */
export function applyCell(cell, before) {
  const [c, r, y, kind] = cell,
    cut = cellsToCut(cell),
    i = ix(c, r);
  /** @type {Record<string, number>} */
  const got = {};
  for (const [k, n] of cut) {
    got[mat[k]] = (got[mat[k]] || 0) + n;
    setGround(k, y + (k === i ? 0 : hash(k) * 0.12));
  }
  if (kind === 'plank') deck[i] = y;
  else if (kind === 'rung') {
    ladder[i] = 1;
    ladder[ix(before.c, before.r)] = 1;
    terrain.shaped++;
  } else if (kind !== 'keep') {
    if (kind !== 'step') setGround(i, y);
    wear[i] = 1;
    reshaped.push(i);
  }
  if (kind === 'plank') terrain.shaped++;
  paved[i] = 1;
  groundChanged();
  return got;
}
