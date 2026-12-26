import { BUILDINGS } from '../data/buildings.js';
import { ix } from '../world/map.js';

/**
 * The cells a building covers. (c, r) is its door, on the south side.
 * @type {(type: string, c: number, r: number) => [i: number, c: number, r: number][]}
 */
export const plot = (type, c, r) => {
  const { w, d } = BUILDINGS[type],
    west = c - (w >> 1);
  /** @type {[number, number, number][]} */
  const cells = [];
  for (let row = r - d; row < r; row++)
    for (let column = west; column < west + w; column++) cells.push([ix(column, row), column, row]);
  return cells;
};
