import { DAY } from '../data/balance.js';
import { BUILDINGS } from '../data/buildings.js';
import { GOODS } from '../data/goods.js';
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
import { nearestStandable } from '../world/paths.js';
import { addBuilding } from './buildings.js';
import { addFolk } from './folk.js';
import { campfire } from './needs.js';
import { makeTree, newWorld } from './new-world.js';
import { freshSeed } from './random.js';
import { hearth, state } from './state.js';
import { add } from './stock.js';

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

export function makeSave() {
  const carried = {};
  for (const f of state.folk) if (f.carry) add(carried, f.carry, f.n);
  return {
    v: 4,
    rng: state.rng,
    age: state.age,
    clock: state.clock,
    won: state.won,
    carried,
    made: state.made,
    coins: state.coins,
    market: state.market,
    flow: state.flow,
    boat: state.boat,
    land: packSparse(ground, originalGround, 100),
    decks: packSparse(deck, null, 100),
    rungs: packSparse(ladder, null, 1),
    paved: packSparse(paved, null, 1),
    wear: packSparse(wear, null, 100),
    trees: state.trees.map((t) => [t.c, t.r, t.v, Math.round(t.s * 100) / 100, Math.round(t.g * 100) / 100]),
    builds: state.builds.map(
      ({ type, c, r, y, stock, prog, done, want, queue, auto, orders, crop, left, deep, veins, full }) => ({
        type,
        c,
        r,
        y,
        stock,
        prog,
        done,
        want,
        queue,
        auto,
        orders,
        crop,
        left,
        deep,
        veins,
        full,
      }),
    ),
    trails: state.trails.map(({ cells, i, used, laid, usedL, need, stock, c, r, from, dust }) => ({
      cells,
      i,
      used,
      laid,
      usedL,
      need,
      stock,
      c,
      r,
      from,
      dust,
    })),
    folk: state.folk.map((f) => ({
      name: f.name,
      c: f.c,
      r: f.r,
      role: f.role,
      pin: f.pin,
      pick: f.pick,
      axe: f.axe,
      barrow: f.barrow,
      hammer: f.hammer,
      scythe: f.scythe,
      food: f.food,
      rest: f.rest,
      skill: f.skill,
      job: f.job ? state.builds.indexOf(f.job) : -1,
    })),
  };
}

/**
 * @param {Save} d
 */
export function loadSave(d) {
  newWorld();
  ({
    age: state.age,
    clock: state.clock,
    won: state.won,
    made: state.made,
    coins: state.coins,
    market: state.market,
    flow: state.flow,
    boat: state.boat,
  } = d);
  state.rng = d.rng ?? freshSeed(); // games saved before version 4.1 have no seed
  state.sliced = Math.floor(state.age / (DAY / 10));
  unpackSparse(d.land, ground);
  unpackSparse(d.decks, deck);
  unpackSparse(d.rungs, ladder);
  unpackSparse(d.paved, paved);
  unpackSparse(d.wear, wear);
  block.fill(0);
  for (let i = 0; i < CELL_COUNT; i++) reshaped.push(i);
  state.builds = [];
  for (const { type, c, r, done, ...o } of d.builds)
    Object.assign(addBuilding(type, c, r, done), JSON.parse(JSON.stringify(o)));
  for (const r in d.carried) add(hearth().stock, r, d.carried[r]);
  for (const b of state.builds) if (b.now) b.now = null;
  state.trails = d.trails.map((/** @type {any} */ t) => ({
    ...t,
    id: state.uid++,
    rsv: {},
    inc: {},
    crew: 0,
    t: 0,
  }));
  state.trees = d.trees.map((/** @type {Parameters<typeof makeTree>} */ q) => makeTree(...q));
  state.folk = [];
  for (const { c, r, name, job, ...o } of d.folk)
    Object.assign(addFolk(c, r, name), o, { job: state.builds[job] || null });
  terrain.shaped++;
  groundChanged();
}

// A game from the old side-on valley cannot keep its map. Its people, skills, goods and coins move here instead.
/**
 * @param {Save} d
 */
export function importOldSave(d) {
  newWorld(freshSeed());
  const h = hearth().stock,
    home = d.builds.find((/** @type {any} */ b) => b.type === 'hearth'),
    put = (/** @type {Goods} */ o) => {
      for (const r in o) {
        const g = r === 'pie' ? 'bread' : r;
        if (GOODS[g]) add(h, g, o[r]);
      }
    };
  for (const b of d.builds) {
    if (b.type !== 'lantern' && b.type !== 'chest') {
      put(b.stock);
      if (b.done && BUILDINGS[b.type] && b !== home) put(BUILDINGS[b.type].cost || {});
    } else if (b.type === 'lantern') put(b.stock);
  }
  put(d.carried || {});
  state.coins = d.coins || 0;
  for (const r in h) state.made[r] = 1;
  state.folk = [];
  d.folk
    .slice(
      0,
      5 +
        2 *
          d.builds.filter((/** @type {any} */ b) => b.done && (b.type === 'home' || b.type === 'house'))
            .length,
    )
    .forEach((/** @type {any} */ o, /** @type {number} */ i) => {
      const F = campfire(),
        a = i * 1.1,
        p =
          nearestStandable(F.x + Math.cos(a) * (2 + (i >> 3)), F.z + Math.sin(a) * (2 + (i >> 3)), 3) ||
          hearth(),
        f = addFolk(p.c, p.r, o.name);
      f.skill = o.skill || {};
      f.pick = o.pick || null;
      f.axe = o.axe || 0;
      f.barrow = !!o.barrow;
      f.hammer = o.hammer || 0;
      f.scythe = o.scythe || 0;
    });
}
