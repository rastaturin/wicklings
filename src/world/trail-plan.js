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
import { MAP_DEPTH, MAP_WIDTH, ix } from './map.js';
import { ROUND, STEEP, nearestStandable, stepCost } from './paths.js';

// A trail between two points. Gentle ones run straight: they cut through what is higher and bridge what is lower. Steep ones follow the land and get ladders.
/**
 * @param {number} x0
 * @param {number} z0
 * @param {number} x1
 * @param {number} z1
 * @param {Int16Array} home
 * @returns {TrailPlan}
 */
export function planTrail(x0, z0, x1, z1, home) {
  /** @type {TrailPlan} */
  const out = {
    cells: [],
    start: { c: 0, r: 0 },
    need: {},
    planks: 0,
    rungs: 0,
    tier: 0,
    dig: 0,
    error: '',
  };
  const fail = (/** @type {string} */ m) => {
    out.error = out.error || m;
  };
  const open = (/** @type {number} */ c, /** @type {number} */ r) =>
      ROUND.filter(([a, b]) => stepCost(ix(c, r), c, r, c + a, r + b)).length > 6,
    at = (/** @type {number} */ x, /** @type {number} */ z) => {
      const p =
        nearestStandable(x, z, 3.6, (c, r) => home[ix(c, r)] >= 0 && open(c, r)) ||
        nearestStandable(x, z, 3.2, open);
      return p
        ? { ...p, ok: home[ix(p.c, p.r)] >= 0 }
        : {
            c: clamp(Math.floor(x), 3, MAP_WIDTH - 4),
            r: clamp(Math.floor(z), 3, MAP_DEPTH - 4),
            y: Math.max(0.9, landAt(x, z)),
            ok: false,
          };
    };
  let A = at(x0, z0),
    B = at(x1, z1);
  if (!A.ok && B.ok) [A, B] = [B, A];
  if (!A.ok) fail('Start or end the trail where your folk can walk');
  const way = [];
  {
    let c = A.c,
      r = A.r;
    const dc = Math.abs(B.c - c),
      dr = Math.abs(B.r - r),
      sc = Math.sign(B.c - c),
      sr = Math.sign(B.r - r);
    let e = dc - dr;
    for (let g = 0; g < 400 && (c !== B.c || r !== B.r); g++) {
      if (e > 0 || (e === 0 && dc >= dr)) {
        c += sc;
        e -= 2 * dr;
      } else {
        r += sr;
        e += 2 * dc;
      }
      way.push([c, r]);
    }
  }
  const n = way.length;
  out.start = { c: A.c, r: A.r };
  if (n < 2) fail('Drag to draw a trail');
  if (n > 60) fail('Too long. Do it in two stretches');
  if (n < 2) return out;
  const steep = Math.abs(B.y - A.y) / n > 0.5;
  let py = A.y,
    pi = ix(A.c, A.r);
  way.forEach(([c, r], k) => {
    const i = ix(c, r);
    if (block[i]) fail('A building is in the way');
    let y,
      kind,
      cost = 0;
    if (steep) {
      y = topOf(i);
      if (y < 0.3) fail('Too steep. Start further back');
      const d = Math.abs(y - py);
      if (d > STEEP - 0.02) {
        kind = 'rung';
        cost = Math.max(1, Math.round(d / 1.6));
        out.rungs += cost;
        if (mat[i] === GRANITE || mat[pi] === GRANITE)
          fail('Ladders do not hold in granite. Cut through it on the level');
      } else kind = 'step';
    } else {
      y = lerp(A.y, B.y, (k + 1) / n);
      const g = ground[i];
      if (deck[i] === deck[i]) {
        kind = 'keep';
        y = deck[i];
      } else if (y - g > 0.95 || g < 0.3) {
        kind = 'plank';
        cost = 1;
        out.planks++;
      } else kind = g - y > 0.35 ? 'dig' : 'path';
    }
    /** @type {TrailCell} */
    const cell = [c, r, Math.round(y * 100) / 100, kind, cost];
    out.dig += cellsToCut(cell).reduce((s, q) => {
      if (q[1] > 0.3) out.tier = Math.max(out.tier, MATERIALS[mat[q[0]]].tier);
      return s + q[1];
    }, 0);
    out.cells.push(cell);
    py = y;
    pi = i;
  });
  if (out.planks) out.need.plank = Math.ceil(out.planks / 1.5);
  if (out.rungs) out.need.ladder = out.rungs;
  return out;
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
