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
  rng: 1, // where the random sequence has got to, see random.js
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

export const hearth = () => state.builds[0];
