// What people want as a village grows. It is used up, so somebody has to keep making it, or another valley send it.
import { WANTS } from '../data/valleys.js';
import { hearth, state } from './state.js';
import { add, available, recordFlow } from './stock.js';

const LASTS = 150; // seconds
const SHARE = 6; // people who share one

/** What a village of this size wants
 * @returns {{ good: string, n: number, met: boolean }[]} */
export const wantsNow = () =>
  WANTS.filter(({ from }) => state.folk.length >= from).map(({ good }) => ({
    good,
    n: Math.ceil(state.folk.length / SHARE),
    met: state.age < (state.world.supplied[good] || 0),
  }));

export const isContent = () => wantsNow().every(({ met }) => met);

/** Hands out what people want, if it is in store */
export function supplyWants() {
  for (const { good, n, met } of wantsNow()) {
    if (met || available(hearth(), good) < n) continue;
    add(hearth().stock, good, -n);
    recordFlow(good, -n);
    state.world.supplied[good] = state.age + LASTS;
  }
}
