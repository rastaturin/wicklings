/**
 * Everything that is going on in the village. The land itself is in world/grid.js.
 * @type {State}
 */
export const state = {
  folk: [],
  builds: [],
  trails: [],
  trees: [],
  parts: [],
  clock: 0.3,
  age: 0,
  won: false,
  uid: 1,
  rng: 1,
  slow: 0,
  made: {},
  coins: 0,
  market: {},
  boat: { t: 150, on: 0, note: '' },
  flow: {},
  fire: 0,
  sliced: 0,
  wanted: new Set(),
};

// The first building of every game. It cannot be taken down.
export const hearth = () => state.builds[0];
