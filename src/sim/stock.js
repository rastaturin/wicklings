import { DAY } from '../data/balance.js';
import { hearth, state } from './state.js';

/** @type {(b: Site, r: string) => number} */
export const available = (b, r) => (b.stock[r] || 0) - (b.rsv[r] || 0);

/** @type {(o: Record<string, number>, r: string | number, n: number) => void} */
export const add = (o, r, n) => {
  o[r] = (o[r] || 0) + n;
};

// A running record of what was made and used over the last day, in ten slices
/**
 * @param {string} r
 * @param {number} n
 */
export function recordFlow(r, n) {
  const q = (state.flow[r] = state.flow[r] || { up: Array(10).fill(0), down: Array(10).fill(0) }),
    i = Math.floor(state.age / (DAY / 10)) % 10;
  if (n > 0) {
    q.up[i] += n;
    state.made[r] = 1;
  } else q.down[i] -= n;
}

export function turnSlice() {
  const i = Math.floor(state.age / (DAY / 10));
  if (i === state.sliced) return;
  state.sliced = i;
  for (const r in state.flow) state.flow[r].up[i % 10] = state.flow[r].down[i % 10] = 0;
}

/** @type {(r: string) => [made: number, used: number]} */
export const flowPerDay = (r) => {
  const q = state.flow[r],
    a = (/** @type {number[]} */ v) => v.reduce((x, y) => x + y, 0);
  return q ? [a(q.up), a(q.down)] : [0, 0];
};

export const mealsInStore = () => (hearth().stock.bread || 0) + (hearth().stock.berry || 0) * 0.5;

/** @type {(r: string) => number} */
export const totalOf = (r) =>
  state.builds.reduce((n, b) => n + (b.done && b.type !== 'lantern' ? b.stock[r] || 0 : 0), 0) +
  state.folk.reduce((n, f) => n + (f.carry === r ? f.n : 0), 0);
