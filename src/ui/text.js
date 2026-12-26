import { GOODS, PICK } from '../data/goods.js';

export const lower = (s) => s.toLowerCase();

export const listWords = (a) =>
  a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

/**
 * What the player has to provide for a trail
 * @param {TrailPlan} plan
 */
export function trailNeeds({ need, tier }) {
  const list = Object.entries(need).map(
    ([good, n]) => `${n} ${n > 1 ? lower(GOODS[good]) : lower(GOODS[good]).replace(/s$/, '')}`,
  );
  if (tier) list.push(`${tier === 3 ? 'an' : 'a'} ${PICK[tier].n}`);
  return list.length ? 'Needs ' + list.join(', ') : 'Hands are enough';
}
