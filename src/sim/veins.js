import { CLAY, MATERIALS, SOIL, STONE } from '../data/materials.js';
import { ground, groundChanged, mat, setGround, wear } from '../world/grid.js';
import { inside, ix } from '../world/map.js';
import { HOLLOW } from '../world/shape.js';
import { fitted } from './addons.js';
import { plot } from './plot.js';
import { isMissingHere } from './realm.js';
import { add } from './stock.js';

// What a quarry standing here could bring up: material -> share
/**
 * @param {number} c
 * @param {number} r
 * @returns {Goods}
 */
export function deposits(c, r) {
  /** @type {Goods} */
  const n = {};
  const z = r - 3;
  for (let dr = -5; dr <= 5; dr++)
    for (let dc = -5; dc <= 5; dc++) {
      if (Math.hypot(dc, dr) > 5.4 || !inside(c + dc, z + dr)) continue;
      const m = mat[ix(c + dc, z + dr)];
      if (MATERIALS[m].gives) add(n, m, 1);
      if (m === SOIL || m === CLAY) add(n, STONE, 0.22);
    }
  if (Math.hypot(c - HOLLOW.c, z - HOLLOW.r) < HOLLOW.in + 1) {
    for (const good in n) n[good] *= 0.15;
    n.glow = 50;
  }
  for (const vein in n) if (isMissingHere(veinGood(vein))) delete n[vein];
  return n;
}

/** @type {(k: string) => number} */
export const veinTier = (k) => (k === 'glow' ? 3 : k === 'copper' ? 1 : MATERIALS[+k].tier);
/** @type {(k: string) => string} */
export const veinGood = (k) =>
  k === 'glow' ? 'glow' : k === 'copper' ? 'copperore' : /** @type {string} */ (MATERIALS[+k].gives);

/** @type {(k: string) => string} */
export const veinName = (k) =>
  k === 'glow' ? 'glowstone' : k === 'copper' ? 'copper ore' : MATERIALS[+k].name;

/** What is left here to dig. Copper lies under water, so it takes a pump that runs.
 * @type {(building: Building) => string[]} */
export const veinsLeft = (building) =>
  Object.keys(building.veins).filter(
    (vein) => building.left[vein] > 0 && (vein !== 'copper' || fitted(building) === 'pump'),
  );

/**
 * A pump drains the ground below: more of the same, and copper. It happens once in each quarry.
 * @param {Building} building
 */
export function openSecondLayer(building) {
  if (building.layer) return;
  building.layer = true;
  const rock = Object.keys(building.veins).reduce(
    (sum, vein) => sum + (veinTier(vein) > 0 ? building.veins[vein] : 0),
    0,
  );
  for (const vein in building.veins) add(building.left, vein, Math.round(building.veins[vein] * 1.1));
  building.veins.copper = 25;
  building.left.copper = 14 + Math.round(rock * 0.35); // rocky ground holds more
  building.full = Object.values(building.left).reduce((sum, n) => sum + n, building.full);
}

/** @type {(n: Goods) => string} */
export const veinNames = (n) => {
  const t = Object.values(n).reduce((a, b) => a + b, 0);
  return Object.keys(n)
    .filter((k) => n[k] / t > 0.04)
    .sort((a, b) => n[b] - n[a])
    .map((k) => veinName(k))
    .join(', ');
};

/**
 * @param {Building} building
 */
export function deepenQuarry(building) {
  // a quarry gets deeper as it is dug out
  const left = Object.values(building.left).reduce((a, n) => a + n, 0),
    deep = 0.35 + 1.75 * Math.sqrt(1 - left / Math.max(1, building.full));
  if (building.deep && deep - building.deep < 0.08) return;
  building.deep = deep;
  for (const [i, c, r] of plot(building.type, building.c, building.r)) {
    const u = Math.min(c - (building.c - 3), building.c + 3 - c, r - (building.r - 6), building.r - 1 - r),
      y = building.y - Math.min(deep, 0.1 + (u + 0.5) * 0.74);
    if (ground[i] > y) {
      setGround(i, y);
      wear[i] = 1;
    }
  }
  groundChanged();
}
