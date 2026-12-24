// What the earth is made of, and how good a pick each kind needs.
export const SOIL = 0;
export const CLAY = 1;
export const STONE = 2;
export const COAL = 3;
export const ORE = 4;
export const GRANITE = 5;
export const SAND = 6;

/** @type {Material[]} */
export const MATERIALS = [
  { n: 'soil', tier: 0 },
  { n: 'clay', tier: 0, gives: 'clay', per: 2 },
  { n: 'limestone', tier: 1, gives: 'stone', per: 3 },
  { n: 'coal', tier: 1, gives: 'coal', per: 2 },
  { n: 'iron ore', tier: 1, gives: 'ore', per: 2 },
  { n: 'granite', tier: 3, gives: 'stone', per: 5 },
  { n: 'sand', tier: 0, gives: 'sand', per: 2 },
];
