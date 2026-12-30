// A village that has grown already, to try the later game without playing an hour first
import { ROUND, distancesFrom } from '../world/paths.js';
import { applyCell, planTrail } from '../world/trail-plan.js';
import { SITES, river } from '../world/shape.js';
import { reveal } from '../world/fog.js';
import { addBuilding, fitsHere, placeBuilding } from './buildings.js';
import { addFolk } from './folk.js';
import { isHome } from './geometry.js';
import { newWorld } from './new-world.js';
import { hearth, state } from './state.js';
import { add } from './stock.js';
import { deposits, veinGood } from './veins.js';
import { places } from './world.js';

/** Buildings, and the machine on each */
const TOWN = [
  'bench+lathe', 'kiln+bellows', 'forge', 'kiln+potter', 'farm', 'field', 'mill', 'bake', 'home', 'home', 'wood',
  'bench+joiner', 'farm', 'home', 'wood', 'house', 'field', 'kiln', 'home', 'saw',
]; // prettier-ignore
const PEOPLE = 16;
/** @type {Goods} */
const STORE = {
  log: 30, plank: 40, stone: 40, clay: 20, brick: 30, mortar: 12, iron: 10, nails: 30, gear: 6, steel: 4, glass: 8,
  tile: 12, furniture: 8, bread: 30, berry: 20, coal: 20, ladder: 10, pick2: 3, firewood: 12,
}; // prettier-ignore

/** @param {number} seed */
export function grownVillage(seed) {
  newWorld(seed);
  for (const good of ['clay', 'stone', 'coal', 'sand']) quarryAt(good);
  for (const entry of TOWN) {
    const [type, addon] = entry.split('+'),
      { c, r } = hearth(),
      host = raise(type, c, r, 9, 34);
    if (host && addon) finish(addBuilding(addon, host.c, host.r));
  }
  bridge();
  quarryAt('ore');
  const { c, r } = hearth();
  while (state.folk.length < PEOPLE) addFolk(c - 4 + (state.folk.length % 4), r + 2);
  for (const good in STORE) add(hearth().stock, good, STORE[good]);
  for (const good in STORE) state.made[good] = 1;
  state.coins = 60;
  for (const { id, ring } of places()) if (ring === 3) state.world.places[id] = { choice: null };
}

/** @param {Building} building */
function finish(building) {
  building.done = true;
  building.progress = 1;
  return building;
}

/** Puts a building on the nearest free spot, with room to walk around it
 * @type {(type: string, c0: number, r0: number, near: number, far: number, ok?: (c: number, r: number) => boolean) => Building | null} */
function raise(type, c0, r0, near, far, ok = () => true) {
  for (let d = near; d <= far; d++)
    for (let k = 0; k < d * 4; k++) {
      const a = (k / (d * 4)) * 6.283 + d,
        c = Math.round(c0 + Math.cos(a) * d),
        r = Math.round(r0 + Math.sin(a) * d * 0.9);
      if (fitsHere(type, c, r) || !isHome({ c, r }) || !ok(c, r) || !hasRoom(c, r)) continue;
      return finish(placeBuilding(type, { c, r }));
    }
  return null;
}

const hasRoom = (/** @type {number} */ c, /** @type {number} */ r) =>
  ROUND.every(([a, b]) => isHome({ c: c + a, r: r + Math.max(0, b) }));

/** @param {string} good */
function quarryAt(good) {
  const [site] = SITES[good];
  if (!site) return;
  const digs = (/** @type {number} */ c, /** @type {number} */ r) => {
    const found = deposits(c, r);
    return Object.keys(found).some((vein) => veinGood(vein) === good && found[vein] > 8);
  };
  raise('mine', Math.round(site.x), Math.round(site.z) + 3, 0, 7, digs);
}

/** A bridge to the far bank, as level as can be */
function bridge() {
  const { x, z } = SITES.ore[0],
    home = distancesFrom(hearth().c, hearth().r);
  for (let k = 0; k < 40; k++) {
    const r = Math.round(78 + (k % 2 ? -1 : 1) * Math.ceil(k / 2)),
      plan = planTrail(Math.round(river(r) - 11), r, Math.round(river(r) + 11), r, home);
    if (plan.error) continue;
    let before = plan.start;
    for (const cell of plan.cells) {
      applyCell(cell, before);
      before = { c: cell[0], r: cell[1] };
    }
    if (!SITES.ore.some((site) => nearHome(site.x, site.z))) continue;
    break;
  }
  for (let c = river(z); c < x; c += 6) reveal(c, z, 14);
  reveal(x, z, 18);
}

const nearHome = (/** @type {number} */ x, /** @type {number} */ z) => {
  for (let dr = -5; dr <= 5; dr++)
    for (let dc = -5; dc <= 5; dc++)
      if (isHome({ c: Math.round(x) + dc, r: Math.round(z) + dr })) return true;
  return false;
};
