/**
 * Everything that is going on in the village. The land itself is in world/grid.js.
 * @type {State}
 */
export const state = {
  folk: [],
  buildings: [],
  trails: [],
  trees: [],
  particles: [],
  age: 0,
  won: false,
  nextId: 1,
  rng: 1,
  slowTimer: 0,
  made: {},
  coins: 0,
  valley: null,
  known: {},
  guest: null,
  lacks: [],
  realm: { valleys: [], at: 0, lore: {} },
  world: /** @type {any} */ (null), // see freshWorld() in sim/world.js
  settled: 0,
  market: {},
  boat: { t: 150, on: 0, note: '' },
  flow: {},
  sliced: 0,
  wanted: new Set(),
};

// The first building of every game. It cannot be taken down.
export const hearth = () => state.buildings[0];
