import { BARGE_EVERY, BARGE_STAY } from '../data/balance.js';
import { PRICE } from '../data/goods.js';
import { clamp } from '../util/math.js';
import { fitted } from './addons.js';
import { emit } from './events.js';
import { random } from './random.js';
import { state } from './state.js';
import { add, available, recordFlow } from './stock.js';

/** @type {(r: string) => number} */
export const marketRate = (good) => state.market[good] || 1;
/** @type {(r: string) => number} */
export const sellAt = (good) => Math.max(1, Math.round(PRICE[good] * marketRate(good)));
/** @type {(r: string) => number} */
export const buyAt = (good) => Math.ceil(PRICE[good] * marketRate(good) * 1.4) + 1;

/** @type {() => Building | undefined} */
export const findDock = () => state.buildings.find((building) => building.type === 'dock' && building.done);

/**
 * Changes what the barge is to trade the next time it calls
 * @param {string} good
 * @param {number} by 1 to buy one more, -1 to sell one more
 * @returns {boolean} false when there is no trading hoist
 */
export function orderTrade(good, by) {
  const dock = findDock();
  if (!dock) return false;
  const n = (dock.orders[good] || 0) + by;
  if (n) dock.orders[good] = n;
  else delete dock.orders[good];
  return true;
}

/**
 * @param {number} dt
 */
export function updateBarge(dt) {
  const building = findDock();
  state.boat.t -= dt;
  if (state.boat.on > 0) {
    state.boat.on -= dt;
    return;
  }
  if (state.boat.t > 0) return;
  state.boat.t = BARGE_EVERY / (building && fitted(building) === 'tread' ? 2 : 1);
  for (const good in PRICE)
    state.market[good] = clamp(
      marketRate(good) + (1 - marketRate(good)) * 0.45 + (random() - 0.5) * 0.3,
      0.35,
      1.8,
    );
  if (!building) return;
  state.boat.on = BARGE_STAY;
  let got = 0,
    paid = 0;
  for (const good in building.orders)
    if (building.orders[good] < 0) {
      let n = Math.min(-building.orders[good], available(building, good));
      while (n-- > 0) {
        got += sellAt(good);
        add(building.stock, good, -1);
        recordFlow(good, -1);
        building.orders[good]++;
        state.market[good] = Math.max(0.35, marketRate(good) - 0.035);
      }
    }
  state.coins += got;
  for (const good in building.orders)
    while (building.orders[good] > 0 && state.coins >= buyAt(good)) {
      paid += buyAt(good);
      state.coins -= buyAt(good);
      add(building.stock, good, 1);
      recordFlow(good, 1);
      building.orders[good]--;
      state.market[good] = Math.min(1.8, marketRate(good) + 0.035);
    }
  for (const good in building.orders) if (!building.orders[good]) delete building.orders[good];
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
