import { DAY } from '../data/balance.js';
import {
  block,
  deck,
  ground,
  groundChanged,
  ladder,
  originalGround,
  paved,
  reshaped,
  terrain,
  wear,
} from '../world/grid.js';
import { CELL_COUNT } from '../world/map.js';
import { addBuilding } from './buildings.js';
import { addFolk } from './folk.js';
import { newWorld } from './new-world.js';
import { freshSeed } from './random.js';
import { hearth, state } from './state.js';
import { add } from './stock.js';
import { makeTree } from './woods.js';

/** @type {(a: ArrayLike<number>, was: ArrayLike<number> | null, k: number) => number[]} */
const packSparse = (a, was, k) => {
  const o = [];
  for (let i = 0; i < CELL_COUNT; i++) {
    const v = a[i],
      w = was ? was[i] : 0;
    if (v === v && Math.abs(v - w) > 0.004) o.push(i, Math.round(v * k) / k);
  }
  return o;
};

/** @type {(o: number[], a: Float32Array | Uint8Array) => void} */
const unpackSparse = (o, a) => {
  for (let j = 0; j < o.length; j += 2) a[o[j]] = o[j + 1];
};

/* The names in a save are those of version 4, and stay so that old games load. In the code some are longer. */

export function makeSave() {
  /** @type {Goods} */
  const carried = {};
  for (const person of state.folk) if (person.carry) add(carried, person.carry, person.carryCount);
  const { rng, age, clock, won, made, coins, market, flow, boat } = state;
  return {
    v: 4,
    rng,
    age,
    clock,
    won,
    carried,
    made,
    coins,
    market,
    flow,
    boat,
    land: packSparse(ground, originalGround, 100),
    decks: packSparse(deck, null, 100),
    rungs: packSparse(ladder, null, 1),
    paved: packSparse(paved, null, 1),
    wear: packSparse(wear, null, 100),
    trees: state.trees.map((tree) => [tree.c, tree.r, tree.kind, round(tree.size), round(tree.grown)]),
    builds: state.buildings.map(saveBuilding),
    trails: state.trails.map(saveTrail),
    folk: state.folk.map(saveFolk),
  };
}

/** @type {(n: number) => number} */
const round = (n) => Math.round(n * 100) / 100;

/**
 * @param {Building} building
 */
function saveBuilding(building) {
  const { type, c, r, y, stock, progress, done, want, queue, auto, orders, crop } = building,
    { making, ordered } = building,
    { left, deep, veins, full } = building;
  return {
    type,
    c,
    r,
    y,
    stock,
    prog: progress,
    done,
    want,
    queue,
    making,
    ordered,
    auto,
    orders,
    crop,
    left,
    deep,
    veins,
    full,
  };
}

/** @param {any} saved */
function loadBuilding({ type, c, r, done, prog, ...rest }) {
  Object.assign(addBuilding(type, c, r, done), structuredClone(rest), { progress: prog });
}

/**
 * @param {Trail} trail
 */
function saveTrail({ cells, i, used, laid, usedL, need, stock, c, r, from, dust }) {
  return { cells, i, used, laid, usedL, need, stock, c, r, from, dust };
}

/** @type {(saved: any) => Trail} */
const loadTrail = (saved) => ({
  ...saved,
  id: state.nextId++,
  reserved: {},
  incoming: {},
  crew: 0,
  t: 0,
});

/**
 * @param {Folk} person
 */
function saveFolk(person) {
  const { name, c, r, role, pin, pick, axe, barrow, hammer, scythe, food, rest, skill } = person,
    job = person.job ? state.buildings.indexOf(person.job) : -1;
  return { name, c, r, role, pin, pick, axe, barrow, hammer, scythe, food, rest, skill, job };
}

/** @param {any} saved */
function loadFolk({ c, r, name, job, ...rest }) {
  Object.assign(addFolk(c, r, name), rest, { job: state.buildings[job] || null });
}

/**
 * @param {Save} save
 */
export function loadSave(save) {
  newWorld(save.rng ?? freshSeed()); // games saved before version 4.1 have no seed
  const { age, clock, won, made, coins, market, flow, boat } = save;
  Object.assign(state, { age, clock, won, made, coins, market, flow, boat });
  state.sliced = Math.floor(age / (DAY / 10));
  loadLand(save);
  state.buildings = [];
  save.builds.forEach(loadBuilding);
  for (const good in save.carried) add(hearth().stock, good, save.carried[good]);
  state.trails = save.trails.map(loadTrail);
  state.trees = save.trees.map((/** @type {Parameters<typeof makeTree>} */ tree) => makeTree(...tree));
  state.folk = [];
  save.folk.forEach(loadFolk);
  terrain.shaped++;
  groundChanged();
}

/**
 * @param {Save} save
 */
function loadLand(save) {
  unpackSparse(save.land, ground);
  unpackSparse(save.decks, deck);
  unpackSparse(save.rungs, ladder);
  unpackSparse(save.paved, paved);
  unpackSparse(save.wear, wear);
  block.fill(0);
  for (let i = 0; i < CELL_COUNT; i++) reshaped.push(i);
}
