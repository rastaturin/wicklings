import { BUILDINGS } from '../data/buildings.js';
import { GOODS } from '../data/goods.js';
import { requirementsLeft } from './requirements.js';
import { veinsLeft } from './veins.js';
import { isHome } from './geometry.js';
import { state } from './state.js';
import { totalOf } from './stock.js';

/** @type {(goods: string[]) => string} */
const listOf = (goods) => goods.map((good) => GOODS[good].toLowerCase()).join(' and ');

// Why a workshop is or is not working, in words
/**
 * @param {Building} building
 * @returns {[state: string, text: string] | null}
 */
export function buildingStatus(building) {
  const spec = BUILDINGS[building.type];
  if (!building.done) {
    if (!isHome(building)) return ['bad', 'Your folk can’t get here yet. Make a trail.'];
    if (building.type === 'chest') return ['ok', 'Someone is on the way.'];
    const m = Object.keys(building.need).filter((good) => (building.stock[good] || 0) < building.need[good]);
    if (!m.length)
      return ['ok', building.crew ? 'Being built.' : 'Everything is here. Waiting for a builder.'];
    const no = m.filter((good) => totalOf(good) < building.need[good] - (building.stock[good] || 0));
    if (!no.length) return ['ok', 'Materials are on the way.'];
    const list = listOf(no);
    return requirementsLeft(building).length ? ['bad', `Short of ${list}.`] : ['ok', `Waiting for ${list}.`];
  }
  if (spec.station) {
    if (building.crafting && building.making)
      return ['ok', 'Making ' + GOODS[building.making].toLowerCase() + '.'];
    if (building.making) return ['ok', `Gathering materials for ${GOODS[building.making].toLowerCase()}.`];
    return ['idle', 'Nothing to make right now. It starts by itself when something needs it.'];
  }
  if (!spec.job) return null;
  const crew = state.folk.filter((person) => person.job === building);
  if (building.want === 0) return ['idle', 'Closed. Add a worker to open it.'];
  if (building.type === 'mine') {
    if (!veinsLeft(building).length)
      return [
        'bad',
        building.layer
          ? 'Worked out. Take it down and dig elsewhere.'
          : 'Worked out, down to the water. A pump would open the layer below.',
      ];
    if (building.lack) return ['bad', 'Waiting for a pick that is hard enough for what is left.'];
  }
  if (building.type === 'field' && building.crop > 0 && building.crop < 1)
    return ['ok', `The wheat is growing, ${Math.round(building.crop * 100)}% ripe.`];
  if (building.idle) return ['idle', 'Resting. The hearth already has plenty.'];
  if (!crew.length) return ['bad', 'Nobody is free. Take someone off another job, or build homes.'];
  const uses = spec.in || {},
    no = Object.keys(uses).filter((good) => (building.stock[good] || 0) < uses[good]);
  if (no.length && !(building.busy > 0))
    return ['bad', `Waiting for ${no.map((good) => GOODS[good].toLowerCase()).join(' and ')}.`];
  if (
    building.type === 'wood' &&
    !state.trees.some((tree) => tree.grown >= 1 && Math.hypot(tree.x - building.x, tree.z - building.z) < 24)
  )
    return ['bad', 'No grown trees nearby. Wait for the stumps to sprout.'];
  return crew.some((person) => person.snack) && !(building.busy > 0)
    ? ['idle', 'The worker is taking a break.']
    : ['ok', 'Working.'];
}
