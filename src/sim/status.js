import { BUILDINGS } from '../data/buildings.js';
import { GOODS } from '../data/goods.js';
import { recipe } from '../data/recipes.js';
import { isHome } from './geometry.js';
import { hearth, state } from './state.js';
import { available, totalOf } from './stock.js';

// Why a workshop is or is not working, in words
/**
 * @param {Building} b
 * @returns {[state: string, text: string] | null}
 */
export function buildingStatus(b) {
  const T = BUILDINGS[b.type],
    h = hearth();
  if (!b.done) {
    if (!isHome(b)) return ['bad', 'Your folk can’t get here yet. Make a trail.'];
    if (b.type === 'chest') return ['ok', 'Someone is on the way.'];
    const m = Object.keys(b.need).filter((r) => (b.stock[r] || 0) < b.need[r]);
    if (!m.length) return ['ok', b.crew ? 'Being built.' : 'Everything is here. Waiting for a builder.'];
    const no = m.filter((r) => totalOf(r) < b.need[r] - (b.stock[r] || 0));
    return no.length
      ? ['bad', `Short of ${no.map((r) => GOODS[r].toLowerCase()).join(' and ')}.`]
      : ['ok', 'Materials are on the way.'];
  }
  if (T.station) {
    if (b.crafting && b.now) return ['ok', 'Making ' + GOODS[b.now].toLowerCase() + '.'];
    if (b.now) return ['ok', `Gathering materials for ${GOODS[b.now].toLowerCase()}.`];
    if (b.queue.length) {
      const r = recipe(b.queue[0]),
        no = Object.keys(r.in).filter((k) => available(h, k) < r.in[k]);
      return [
        'bad',
        `${GOODS[r.id]} ordered, but short of ${no.map((k) => GOODS[k].toLowerCase()).join(' and ')}.`,
      ];
    }
    return ['idle', 'Nothing to make. Open Craft to order something.'];
  }
  if (!T.job) return null;
  const crew = state.folk.filter((f) => f.job === b);
  if (b.want === 0) return ['idle', 'Closed. Add a worker to open it.'];
  if (b.type === 'mine') {
    if (!Object.values(b.left).some((n) => n > 0))
      return ['bad', 'Worked out. Take it down and dig elsewhere.'];
    if (b.lack) return ['bad', 'No pick is good enough for what is left. Craft a better one.'];
  }
  if (b.type === 'field' && b.crop > 0 && b.crop < 1)
    return ['ok', `The wheat is growing, ${Math.round(b.crop * 100)}% ripe.`];
  if (b.idle) return ['idle', 'Resting. The hearth already has plenty.'];
  if (!crew.length) return ['bad', 'Nobody is free. Take someone off another job, or build homes.'];
  const uses = T.in || {},
    no = Object.keys(uses).filter((r) => (b.stock[r] || 0) < uses[r]);
  if (no.length && !(b.busy > 0))
    return ['bad', `Waiting for ${no.map((r) => GOODS[r].toLowerCase()).join(' and ')}.`];
  if (b.type === 'wood' && !state.trees.some((t) => t.g >= 1 && Math.hypot(t.x - b.x, t.z - b.z) < 24))
    return ['bad', 'No grown trees nearby. Wait for the stumps to sprout.'];
  return crew.some((f) => f.inside || f.snack) && !(b.busy > 0)
    ? ['idle', 'The worker is taking a break.']
    : ['ok', 'Working.'];
}
