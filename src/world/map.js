// World: a height map seen from above. One cell is one metre; c runs east, r runs south, heights go up from the river at 0.
export const MAP_WIDTH = 170;
export const MAP_DEPTH = 128;
export const CELL_COUNT = MAP_WIDTH * MAP_DEPTH;
/** @type {(c: number, r: number) => number} */
export const ix = (c, r) => r * MAP_WIDTH + c;
/** @type {(c: number, r: number) => boolean} */
export const inside = (c, r) => c > 2 && r > 2 && c < MAP_WIDTH - 3 && r < MAP_DEPTH - 3;
