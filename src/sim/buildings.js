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
import { isSeen } from '../world/fog.js';
import { inside, ix } from '../world/map.js';
import { addonOf, whyNotFit } from './addons.js';
import { puff } from './effects.js';
import { distance } from './geometry.js';
import { plot } from './plot.js';
import { deposits, veinNames } from './veins.js';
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
  const spec = BUILDINGS[type];
  /** @type {any} veins, left and full are only on quarries */
  const b = {
    id: state.nextId++,
    type,
    c,
    r,
    x: c + 0.5,
    z: r + 0.5,
    cx: c + 0.5,
    cz: r - spec.d / 2,
    y: topOf(ix(c, r)),
    w: spec.w,
    d: spec.d,
    stock: {},
    reserved: {},
    incoming: {},
    need: { ...spec.cost },
    progress: done ? 1 : 0,
    done: !!done,
    want: 1,
    crew: 0,
    busy: 0,
    grow: 1,
    queue: [],
    auto: {},
    making: null,
    ordered: false,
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
  state.buildings.push(b);
  return b;
}

/**
 * @param {string} type
 * @param {number} x
 * @param {number} z
 * @returns {Placement}
 */
export function canBuild(type, x, z) {
  // (x, z) is the middle of the plot; the door is on its south side
  const c = Math.floor(x),
    r = Math.floor(z + BUILDINGS[type].d / 2 + 0.01),
    place = checkPlot(type, c, r);
  return inside(c, r) && !isSeen(c, r)
    ? { ...place, note: '', error: 'Nobody has been there. Send a scout first' }
    : place;
}

/** Why something cannot stand here, or ''. The fog does not matter.
 * @type {(type: string, c: number, r: number) => string} */
export const fitsHere = (type, c, r) => checkPlot(type, c, r).error;

/** @type {(type: string, c: number, r: number) => Placement} */
function checkPlot(type, c, r) {
  const spec = BUILDINGS[type],
    p = { c, r, x: c + 0.5, z: r + 0.5 },
    bad = (/** @type {string} */ error) => ({ ...p, y: inside(c, r) ? topOf(ix(c, r)) : 5, error });
  if (!inside(c - spec.w, r - spec.d) || !inside(c + spec.w, r + 1)) return bad('Too close to the edge');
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
  for (const building of state.buildings) {
    if (building.type === 'pile' && type !== 'mine') continue;
    const other = BUILDINGS[building.type],
      gap = type === 'lamp' || building.type === 'lamp' ? 0 : 1;
    if (
      Math.abs(building.cx - p.x) < (other.w + spec.w) / 2 + gap - 0.6 &&
      r - spec.d - gap < building.r + 1 &&
      building.r - other.d - gap < r + 1
    )
      return bad('Too close to the ' + other.name.toLowerCase());
  }
  for (const trail of state.trails)
    for (const cell of trail.cells)
      if (Math.abs(cell[0] + 0.5 - p.x) <= spec.w / 2 && cell[1] < r && cell[1] >= r - spec.d)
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
  state.trees = state.trees.filter((tree) => {
    if (!on.has(ix(tree.c, tree.r))) return true;
    if (tree.grown >= 1) add(hearth().stock, 'log', 1);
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
 * Has an add-on put on a building
 * @param {Building} host
 * @param {string} type
 * @returns {Building | null} nothing when it does not fit
 */
export const fitAddon = (host, type) => (whyNotFit(host, type) ? null : addBuilding(type, host.c, host.r));

/**
 * @param {Building} building
 */
export function removeBuilding(building) {
  const addon = addonOf(building);
  if (addon) removeBuilding(addon);
  building.gone = true;
  const store = hearth().stock;
  for (const good in building.stock) add(store, good, building.stock[good]);
  const { cost, fits } = BUILDINGS[building.type],
    share = fits ? 1 : 0.5; // machines are taken off whole, so the player can try another
  if (building.done) for (const good in cost) add(store, good, Math.floor(cost[good] * share));
  state.buildings = state.buildings.filter((other) => other !== building);
  for (const person of state.folk)
    if (person.job === building) {
      person.job = null;
      person.pin = false;
    }
  if (!openAir[building.type]) {
    for (const [i] of plot(building.type, building.c, building.r)) block[i] = 0;
    groundChanged();
  }
  terrain.shaped++;
  puff(building.cx, building.y + 1, building.cz, 18, '#b9a58a', 3);
}

/**
 * @param {number} c
 * @param {number} r
 * @param {string} k
 * @param {number} n
 */
export function dropGood(c, r, k, n) {
  // onto the nearest heap, or a new one
  let building = state.buildings.find((other) => other.type === 'pile' && distance(other, { c, r }) < 7);
  if (!building) building = addBuilding('pile', c, r, true);
  add(building.stock, k, n);
  recordFlow(k, n);
}

/** @type {(s: Site) => boolean} */
export const isSupplied = (site) =>
  Object.keys(site.need).every((good) => (site.stock[good] || 0) >= site.need[good]);
