import { block, canStand, ladder, paved, terrain, topOf } from './grid.js';
import { CELL_COUNT, MAP_WIDTH, inside, ix } from './map.js';

export const STEEP = 0.82; // the most a person steps up from one metre to the next

/**
 * @param {number} k
 * @param {number} kc
 * @param {number} kr
 * @param {number} nc
 * @param {number} nr
 * @returns {number}
 */
export function stepCost(k, kc, kr, nc, nr) {
  // of walking between two neighbours; 0 where one cannot
  if (!canStand(nc, nr)) return 0;
  const n = ix(nc, nr),
    d = Math.abs(topOf(n) - topOf(k)),
    slant = kc !== nc && kr !== nr;
  if (slant) {
    if (d > 1.05) return 0;
    let o = 0;
    for (const [a, b] of [
      [kc, nr],
      [nc, kr],
    ]) {
      const q = ix(a, b);
      if (block[q]) return 0;
      if (canStand(a, b) && Math.abs(topOf(q) - topOf(k)) <= STEEP && Math.abs(topOf(q) - topOf(n)) <= STEEP)
        o++;
    }
    return o ? (paved[n] && paved[k] ? 6 : 7) : 0;
  }
  if (d <= STEEP) return paved[n] && paved[k] ? 4 : 5;
  return ladder[k] && ladder[n] ? 5 + Math.ceil(d * 7) : 0;
}

export const ROUND = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

/* ---------- what each step costs, kept until the ground there changes ---------- */

const WAYS = ROUND.length;
const OFFSETS = ROUND.map(([dc, dr]) => ix(dc, dr));

// The cost of a step from each cell in each direction of ROUND, 0 where one cannot go
const costs = new Uint16Array(CELL_COUNT * WAYS);
// The ground as it was when the costs were worked out
const knownTop = new Float32Array(CELL_COUNT).fill(NaN);
const knownMarks = new Uint8Array(CELL_COUNT);
let knownVersion = -1;

const MOST_MAPS = 260;
/** @type {Map<number, Int16Array>} */
const distanceMaps = new Map();
/** Cells with the same number above 0 can be reached from one another. Null until somebody asks.
 * @type {Uint16Array | null} */
let regions = null;

/** @type {(i: number) => number} */
const marksOf = (i) => block[i] | (ladder[i] << 1) | (paved[i] << 2);

/**
 * Works out the costs again around the cells that have changed. What is known about ways is only forgotten when
 * a step really costs something else now: most digging leaves every way as it was.
 */
function followGround() {
  if (knownVersion === terrain.version) return;
  knownVersion = terrain.version;
  let changed = false;
  for (const i of cellsAroundChanges()) if (updateCosts(i)) changed = true;
  if (!changed) return;
  distanceMaps.clear();
  regions = null;
}

/** The cells that have changed and those next to them, because a slanted step depends on the cells it passes */
function cellsAroundChanges() {
  /** @type {Set<number>} */
  const around = new Set();
  for (let i = 0; i < CELL_COUNT; i++) {
    const top = topOf(i),
      marks = marksOf(i);
    if (top === knownTop[i] && marks === knownMarks[i]) continue;
    knownTop[i] = top;
    knownMarks[i] = marks;
    around.add(i);
    for (const offset of OFFSETS) around.add(i + offset);
  }
  return around;
}

/**
 * @param {number} i
 * @returns {boolean} whether any step from here costs something else now
 */
function updateCosts(i) {
  const c = i % MAP_WIDTH,
    r = (i - c) / MAP_WIDTH;
  if (!inside(c, r)) return false;
  let changed = false;
  for (let way = 0; way < WAYS; way++) {
    const [dc, dr] = ROUND[way],
      cost = stepCost(i, c, r, c + dc, r + dr);
    if (costs[i * WAYS + way] === cost) continue;
    costs[i * WAYS + way] = cost;
    changed = true;
  }
  return changed;
}

/* ---------- finding the way ---------- */

/**
 * How far every place is from (c, r) on foot; -1 where there is no way
 * @param {number} c
 * @param {number} r
 * @returns {Int16Array}
 */
export function distancesFrom(c, r) {
  followGround();
  const key = ix(c, r),
    known = distanceMaps.get(key);
  if (known) return known;
  if (distanceMaps.size > MOST_MAPS) distanceMaps.clear();
  const distances = new Int16Array(CELL_COUNT).fill(-1);
  distanceMaps.set(key, distances);
  if (canStand(c, r)) spreadFrom(key, distances);
  return distances;
}

/**
 * Goes outward from a cell, the nearest cells first
 * @param {number} start
 * @param {Int16Array} distances
 */
function spreadFrom(start, distances) {
  /** @type {number[][]} the cells at each distance */
  const rings = [[start]];
  distances[start] = 0;
  for (let far = 0; far < rings.length; far++) {
    if (!rings[far]) continue;
    for (const i of rings[far]) {
      if (distances[i] !== far) continue; // a shorter way was found since
      for (let way = 0; way < WAYS; way++) {
        const cost = costs[i * WAYS + way];
        if (!cost) continue;
        const next = i + OFFSETS[way],
          there = far + cost;
        if (distances[next] >= 0 && distances[next] <= there) continue;
        distances[next] = there;
        (rings[there] ||= []).push(next);
      }
    }
    rings[far] = [];
  }
}

/**
 * Whether there is a way on foot between two cells. Much cheaper than asking how far it is.
 * @param {Cell} a
 * @param {Cell} b
 * @returns {boolean}
 */
export function isConnected(a, b) {
  followGround();
  regions ||= findRegions();
  const region = regions[ix(a.c, a.r)];
  return region > 0 && region === regions[ix(b.c, b.r)] && canStand(a.c, a.r) && canStand(b.c, b.r);
}

/** Numbers the parts of the land that people can walk around in */
function findRegions() {
  const found = new Uint16Array(CELL_COUNT);
  let count = 0;
  for (let i = 0; i < CELL_COUNT; i++) {
    const c = i % MAP_WIDTH;
    if (found[i] || !canStand(c, (i - c) / MAP_WIDTH)) continue;
    count++;
    found[i] = count;
    const open = [i];
    for (let at = open.pop(); at !== undefined; at = open.pop())
      for (let way = 0; way < WAYS; way++) {
        const next = at + OFFSETS[way];
        if (!costs[at * WAYS + way] || found[next]) continue;
        found[next] = count;
        open.push(next);
      }
  }
  return found;
}

/**
 * @param {number} x
 * @param {number} z
 * @param {number} [reach]
 * @param {(c: number, r: number) => boolean} [ok]
 * @returns {Standable | null}
 */
export function nearestStandable(x, z, reach = 3, ok) {
  // the nearest cell a person can stand in
  const c0 = Math.floor(x),
    r0 = Math.floor(z);
  let best = null,
    bd = reach * reach + 0.1;
  const n = Math.ceil(reach);
  for (let r = r0 - n; r <= r0 + n; r++)
    for (let c = c0 - n; c <= c0 + n; c++) {
      if (!inside(c, r) || !canStand(c, r) || (ok && !ok(c, r))) continue;
      const d = (c + 0.5 - x) ** 2 + (r + 0.5 - z) ** 2;
      if (d < bd) {
        bd = d;
        best = { c, r, y: topOf(ix(c, r)) };
      }
    }
  return best;
}
