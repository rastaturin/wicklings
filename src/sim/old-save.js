import { BUILDINGS } from '../data/buildings.js';
import { GOODS } from '../data/goods.js';
import { nearestStandable } from '../world/paths.js';
import { addFolk } from './folk.js';
import { campfire } from './needs.js';
import { newWorld } from './new-world.js';
import { freshSeed } from './random.js';
import { hearth, state } from './state.js';
import { add } from './stock.js';

/**
 * A game from the old side-on valley cannot keep its map. Its people, skills, goods and coins move here instead.
 * @param {Save} old
 */
export function importOldSave(old) {
  newWorld(freshSeed());
  const store = hearth().stock;
  for (const building of old.builds) {
    if (building.type !== 'chest') keepGoods(building.stock);
    const spec = BUILDINGS[building.type];
    if (building.done && spec && !['hearth', 'lantern', 'chest'].includes(building.type))
      keepGoods(spec.cost || {});
  }
  keepGoods(old.carried || {});
  state.coins = old.coins || 0;
  for (const good in store) state.made[good] = 1;
  state.folk = [];
  old.folk.slice(0, bedsIn(old)).forEach(moveIn);
}

/**
 * @param {Goods} goods
 */
function keepGoods(goods) {
  for (const old in goods) {
    const good = old === 'pie' ? 'bread' : old;
    if (GOODS[good]) add(hearth().stock, good, goods[old]);
  }
}

/** @type {(old: Save) => number} */
const bedsIn = (old) =>
  5 +
  2 * old.builds.filter((/** @type {any} */ b) => b.done && (b.type === 'home' || b.type === 'house')).length;

/**
 * @param {any} old
 * @param {number} i
 */
function moveIn(old, i) {
  const fire = campfire(),
    angle = i * 1.1,
    far = 2 + (i >> 3),
    spot = nearestStandable(fire.x + Math.cos(angle) * far, fire.z + Math.sin(angle) * far, 3) || hearth(),
    person = addFolk(spot.c, spot.r, old.name);
  person.skill = old.skill || {};
  person.pick = old.pick || null;
  person.axe = old.axe || 0;
  person.barrow = !!old.barrow;
  person.hammer = old.hammer || 0;
  person.scythe = old.scythe || 0;
}
