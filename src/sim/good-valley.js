// Not every valley that chance draws can be played to the end. This says whether the one that is laid down can.
import { nearestStandable, isConnected } from '../world/paths.js';
import { HOLLOW, SITES, river } from '../world/shape.js';
import { fitsHere } from './buildings.js';
import { deposits, veinGood } from './veins.js';

const ENOUGH = 8; // cells of a kind in reach of a quarry

/** @returns {boolean} whether there is ore that a bridge leads to, and room to dig wherever digging is needed */
export function isGoodValley() {
  const ore = quarrySpot('ore', SITES.ore[0]);
  if (!ore || !quarrySpot('glow', { x: HOLLOW.c, z: HOLLOW.r + 3 })) return false;
  if (!['stone', 'clay', 'coal', 'sand'].every((good) => quarrySpot(good, SITES[good][0]))) return false;
  const reached = SITES.ore.filter(({ x, z }) => {
    const spot = nearestStandable(x, z, 4);
    return spot && isConnected(spot, ore);
  });
  if (reached.length < 2) return false;
  for (let r = 60; r < 96; r++) {
    const bank = nearestStandable(river(r) + 11, r, 2);
    if (bank && isConnected(bank, ore)) return true;
  }
  return false;
}

/** @type {(good: string, at: Spot) => Cell | null} */
function quarrySpot(good, { x, z }) {
  for (let r = z - 5; r <= z + 5; r++)
    for (let c = x - 5; c <= x + 5; c++) {
      if (fitsHere('mine', c, r)) continue;
      const found = deposits(c, r);
      if (Object.keys(found).some((vein) => veinGood(vein) === good && found[vein] > ENOUGH)) return { c, r };
    }
  return null;
}
