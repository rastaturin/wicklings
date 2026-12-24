import { BUILDINGS, openAir } from '../data/buildings.js';
import { lerp } from '../util/math.js';
import {
  block,
  canStand,
  deck,
  ground,
  groundChanged,
  ladder,
  nearRiver,
  setGround,
  terrain,
  topOf,
} from '../world/grid.js';
import { inside, ix } from '../world/map.js';
import { puff } from './effects.js';
import { distance } from './geometry.js';
import { deposits, veinNames } from './quarry.js';
import { hearth, state } from './state.js';
import { add, recordFlow } from './stock.js';

/**
 * @param {string} type
 * @param {number} c
 * @param {number} r
 * @param {boolean} [done]
 * @returns {Building}
 */
export function addBuilding(type, c, r, done) {
  const T = BUILDINGS[type];
  /** @type {any} veins, left and full are only on quarries */
  const b = {
    id: state.uid++,
    type,
    c,
    r,
    x: c + 0.5,
    z: r + 0.5,
    cx: c + 0.5,
    cz: r - T.d / 2,
    y: topOf(ix(c, r)),
    w: T.w,
    d: T.d,
    stock: {},
    rsv: {},
    inc: {},
    need: { ...T.cost },
    prog: done ? 1 : 0,
    done: !!done,
    want: 1,
    crew: 0,
    busy: 0,
    grow: 1,
    queue: [],
    auto: {},
    now: null,
    orders: {},
    crop: 0,
  };
  if (type === 'pile' || type === 'chest') b.cz = b.z;
  if (type === 'mine') {
    b.veins = deposits(c, r);
    b.left = {};
    for (const k in b.veins) b.left[k] = Math.round(b.veins[k] * 1.6);
    b.full = Object.values(b.left).reduce((a, n) => a + n, 0);
  }
  if (!openAir[type]) {
    for (const [i] of plot(type, c, r)) block[i] = 1;
    groundChanged();
  }
  state.builds.push(b);
  return b;
}

/** @type {(type: string, c: number, r: number) => [i: number, c: number, r: number][]} */
export const plot = (type, c, r) => {
  const { w, d } = BUILDINGS[type],
    a = c - (w >> 1);
  /** @type {[number, number, number][]} */
  const o = [];
  for (let j = r - d; j < r; j++) for (let i = a; i < a + w; i++) o.push([ix(i, j), i, j]);
  return o;
};

/**
 * @param {string} type
 * @param {number} x
 * @param {number} z
 * @returns {Placement}
 */
export function canBuild(type, x, z) {
  // (x, z) is the middle of the plot; the door is on its south side
  const T = BUILDINGS[type],
    c = Math.floor(x),
    r = Math.floor(z + T.d / 2 + 0.01),
    p = { c, r, x: c + 0.5, z: r + 0.5 },
    bad = (/** @type {string} */ error) => ({ ...p, y: inside(c, r) ? topOf(ix(c, r)) : 5, error });
  if (!inside(c - T.w, r - T.d) || !inside(c + T.w, r + 1)) return bad('Too close to the edge');
  let lo = 1e9,
    hi = -1e9;
  const cells = [...plot(type, c, r), [ix(c, r), c, r]];
  for (const [i, a, b] of cells) {
    if (deck[i] === deck[i]) return bad('Not on a bridge');
    if (block[i]) return bad('Something stands here already');
    if (ladder[i]) return bad('Not on a ladder');
    if (!canStand(a, b)) return bad('Needs dry, open ground');
    lo = Math.min(lo, ground[i]);
    hi = Math.max(hi, ground[i]);
  }
  if (hi - lo > (type === 'lamp' ? 1.2 : openAir[type] ? 2.4 : 1.7)) return bad('Too sloped here');
  for (const b of state.builds) {
    if (b.type === 'pile' && type !== 'mine') continue;
    const B = BUILDINGS[b.type],
      gap = type === 'lamp' || b.type === 'lamp' ? 0 : 1;
    if (
      Math.abs(b.cx - p.x) < (B.w + T.w) / 2 + gap - 0.6 &&
      r - T.d - gap < b.r + 1 &&
      b.r - B.d - gap < r + 1
    )
      return bad('Too close to the ' + B.name.toLowerCase());
  }
  for (const t of state.trails)
    for (const q of t.cells)
      if (Math.abs(q[0] + 0.5 - p.x) <= T.w / 2 && q[1] < r && q[1] >= r - T.d)
        return bad('A trail is planned here');
  if (type === 'dock' && !nearRiver(c, r - 2)) return bad('Place it on the river bank');
  if (type === 'mine') {
    const v = deposits(c, r),
      s = veinNames(v);
    if (!s) return bad('Nothing worth digging here');
    return { ...bad(''), note: 'In reach: ' + s };
  }
  return bad('');
}

/**
 * @param {string} type
 * @param {Cell} p
 * @returns {Building}
 */
export function placeBuilding(type, p) {
  // the plot is cleared and levelled first
  const cells = [...plot(type, p.c, p.r), [ix(p.c, p.r)]],
    on = new Set(cells.map((q) => q[0]));
  state.trees = state.trees.filter((t) => {
    if (!on.has(ix(t.c, t.r))) return true;
    if (t.g >= 1) add(hearth().stock, 'log', 1);
    return false;
  });
  if (type !== 'lamp') {
    const y = cells.reduce((a, [i]) => a + ground[i], 0) / cells.length;
    for (const [i] of cells) setGround(i, openAir[type] ? lerp(ground[i], y, 0.55) : y);
    groundChanged();
  }
  terrain.shaped++;
  return addBuilding(type, p.c, p.r);
}

/**
 * @param {Building} b
 */
export function removeBuilding(b) {
  b.gone = true;
  const h = hearth().stock;
  for (const r in b.stock) add(h, r, b.stock[r]);
  const cost = BUILDINGS[b.type].cost;
  if (b.done) for (const r in cost) add(h, r, Math.floor(cost[r] / 2));
  state.builds = state.builds.filter((x) => x !== b);
  for (const f of state.folk)
    if (f.job === b) {
      f.job = null;
      f.pin = false;
    }
  if (!openAir[b.type]) {
    for (const [i] of plot(b.type, b.c, b.r)) block[i] = 0;
    groundChanged();
  }
  terrain.shaped++;
  puff(b.cx, b.y + 1, b.cz, 18, '#b9a58a', 3);
}

/**
 * @param {number} c
 * @param {number} r
 * @param {string} k
 * @param {number} n
 */
export function dropGood(c, r, k, n) {
  // onto the nearest heap, or a new one
  let p = state.builds.find((b) => b.type === 'pile' && distance(b, { c, r }) < 7);
  if (!p) p = addBuilding('pile', c, r, true);
  add(p.stock, k, n);
  recordFlow(k, n);
}

/** @type {(s: Site) => boolean} */
export const isSupplied = (s) => Object.keys(s.need).every((r) => (s.stock[r] || 0) >= s.need[r]);
