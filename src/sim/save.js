import { DAY } from '../data/balance.js';
import { recipeFor } from '../data/recipes.js';
import {
  block,
  deck,
  ground,
  groundChanged,
  ladder,
  originalGround,
  paved,
  terrain,
  wear,
} from '../world/grid.js';
import { packSeen, unpackSeen } from '../world/fog.js';
import { CELL_COUNT } from '../world/map.js';
import { addBuilding } from './buildings.js';
import { addFolk } from './folk.js';
import { bringGuest, guestSeat } from './guests.js';
import { newWorld } from './new-world.js';
import { freshSeed } from './random.js';
import { hearth, state } from './state.js';
import { add } from './stock.js';
import { placeOf, raiseGate, roadNeed } from './world.js';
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

const NOON = 0.5;

/** @returns {SavedGame} */
export function makeSave() {
  /** @type {Goods} */
  const carried = {};
  for (const person of state.folk) if (person.carry) add(carried, person.carry, person.carryCount);
  const { valley, known, settled, world, realm, rng, age, won, made, coins, market, flow, boat } = state;
  return {
    v: 4,
    valley,
    known,
    world,
    realm,
    settled,
    seen: valley === null ? undefined : packSeen(),
    rng,
    age,
    clock: NOON, // it is always day; versions before 4.3 need a time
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

/** @type {(building: Building) => SavedBuilding} */
function saveBuilding(building) {
  const { type, c, r, y, stock, progress, done, want, orders, crop } = building,
    { making } = building,
    { left, deep, veins, full, layer, found, choice, place } = building;
  return {
    type,
    c,
    r,
    y,
    stock,
    prog: progress,
    done,
    want,
    making,
    orders,
    crop,
    left,
    deep,
    veins,
    full,
    layer,
    found,
    choice,
    place,
  };
}

/**
 * Before version 5 the player could order things, some of which are no longer made. Those orders are left out.
 * @param {SavedBuilding} saved
 */
function loadBuilding({ type, c, r, done, prog, making, queue: _, auto: _auto, ordered: _ordered, ...rest }) {
  Object.assign(addBuilding(type, c, r, done), structuredClone(rest), {
    progress: prog,
    making: making && recipeFor(making) ? making : null,
  });
  const to = rest.place && placeOf(rest.place);
  if (to) state.buildings[state.buildings.length - 1].need = roadNeed(to);
}

/** @type {(trail: Trail) => SavedTrail} */
function saveTrail({ cells, i, used, laid, usedL, need, stock, c, r, from, dust }) {
  return { cells, i, used, laid, usedL, need, stock, c, r, from, dust };
}

/** @type {(saved: SavedTrail) => Trail} */
const loadTrail = (saved) => ({
  ...saved,
  id: state.nextId++,
  reserved: {},
  incoming: {},
  crew: 0,
  t: 0,
});

/** @type {(person: Folk) => SavedPerson} */
function saveFolk(person) {
  const { name, c, r, role, pin, pick, axe, barrow, hammer, scythe, food, skill } = person,
    job = person.job ? state.buildings.indexOf(person.job) : -1;
  return { name, c, r, role, pin, pick, axe, barrow, hammer, scythe, food, skill, job };
}

/** @param {SavedPerson} saved */
function loadFolk({ c, r, name, job, rest: _, ...others }) {
  Object.assign(addFolk(c, r, name), others, { job: state.buildings[job] || null });
}

/**
 * Throws when it is not a village. What stood here before is gone by then.
 * @param {SavedGame} save
 */
export function loadSave(save) {
  if (save.builds[0]?.type !== 'hearth' || !save.folk.length) throw new Error('No village in this save');
  newWorld(save.rng ?? freshSeed(), save.valley ?? null, save.realm?.valleys[save.realm.at].lacks); // games saved before version 4.1 have no seed
  const { age, won, made, coins, market, flow, boat, known = {}, settled = 0 } = save;
  Object.assign(state, { age, won, made, coins, market, flow, boat, known, settled });
  if (save.world) Object.assign(state.world, structuredClone(save.world));
  if (save.realm) state.realm = structuredClone(save.realm);
  else if (save.world?.lore) state.realm.lore = save.world.lore; // from the first version with roads
  if (save.seen) unpackSeen(save.seen);
  if (save.rng !== undefined) state.rng = save.rng; // hiding the finds has moved it on
  state.sliced = Math.floor(age / (DAY / 10));
  loadLand(save);
  state.buildings = [];
  save.builds.forEach(loadBuilding);
  for (const good in save.carried) add(hearth().stock, good, save.carried[good]);
  state.trails = save.trails.map(loadTrail);
  state.trees = save.trees.map((tree) => makeTree(...tree));
  state.folk = [];
  save.folk.forEach(loadFolk);
  raiseGate();
  if (state.world.guest) bringGuest(guestSeat());
  terrain.shaped++;
  groundChanged();
}

/**
 * @param {SavedGame} save
 */
function loadLand(save) {
  unpackSparse(save.land, ground);
  unpackSparse(save.decks, deck);
  unpackSparse(save.rungs, ladder);
  unpackSparse(save.paved, paved);
  unpackSparse(save.wear, wear);
  block.fill(0);
}
