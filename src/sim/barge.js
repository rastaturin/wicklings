import { BARGE_EVERY, BARGE_STAY } from '../data/balance.js';
import { PRICE } from '../data/goods.js';
import { clamp } from '../util/math.js';
import { emit } from './events.js';
import { random } from './random.js';
import { state } from './state.js';
import { add, available, recordFlow } from './stock.js';

/** @type {(r: string) => number} */
export const marketRate = (r) => state.market[r] || 1;
/** @type {(r: string) => number} */
export const sellAt = (r) => Math.max(1, Math.round(PRICE[r] * marketRate(r)));
/** @type {(r: string) => number} */
export const buyAt = (r) => Math.ceil(PRICE[r] * marketRate(r) * 1.4) + 1;

/**
 * @param {number} dt
 */
export function updateBarge(dt) {
  const d = state.builds.find((b) => b.type === 'dock' && b.done);
  state.boat.t -= dt;
  if (state.boat.on > 0) {
    state.boat.on -= dt;
    return;
  }
  if (state.boat.t > 0) return;
  state.boat.t = BARGE_EVERY;
  for (const r in PRICE)
    state.market[r] = clamp(marketRate(r) + (1 - marketRate(r)) * 0.45 + (random() - 0.5) * 0.3, 0.35, 1.8);
  if (!d) return;
  state.boat.on = BARGE_STAY;
  let got = 0,
    paid = 0;
  for (const r in d.orders)
    if (d.orders[r] < 0) {
      let n = Math.min(-d.orders[r], available(d, r));
      while (n-- > 0) {
        got += sellAt(r);
        add(d.stock, r, -1);
        recordFlow(r, -1);
        d.orders[r]++;
        state.market[r] = Math.max(0.35, marketRate(r) - 0.035);
      }
    }
  state.coins += got;
  for (const r in d.orders)
    while (d.orders[r] > 0 && state.coins >= buyAt(r)) {
      paid += buyAt(r);
      state.coins -= buyAt(r);
      add(d.stock, r, 1);
      recordFlow(r, 1);
      d.orders[r]--;
      state.market[r] = Math.min(1.8, marketRate(r) + 0.035);
    }
  for (const r in d.orders) if (!d.orders[r]) delete d.orders[r];
  state.boat.note =
    got || paid
      ? `Last barge: earned ${got}, spent ${paid}.`
      : 'The last barge left with nothing. Place an order.';
  emit(
    'say',
    got || paid
      ? `The barge is here. Earned ${got} and spent ${paid} coins`
      : 'The barge is here, but there was nothing to trade',
  );
  emit('sound', 'done');
}
