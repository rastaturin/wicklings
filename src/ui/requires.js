// What stands in the way of something, for the panels: only the next thing, never the whole way there
import { BUILDINGS } from '../data/buildings.js';
import { GOODS, PICK } from '../data/goods.js';
import { rows } from './chips.js';
import { toolPic } from './pictures.js';
import { listWords, lower } from './text.js';

const GROUND = {
  stone: 'grey ground',
  clay: 'red ground',
  sand: 'a beach',
  coal: 'black ground',
  ore: 'rusty ground',
  glow: 'the crystal hollow',
};

/** 'Bellows on a kiln' */
function nameOf({ type, dig, another }) {
  if (type === 'valley') return `${GOODS[dig]}, none in this valley`;
  if (type === 'fog') return `${GOODS[dig]}, still in the fog`;
  const { name, fits, river } = BUILDINGS[type];
  if (dig) return `${name} on ${GROUND[dig]}`;
  if (!fits) return name;
  return `${name} on ${another ? 'another' : 'a'} ${lower(BUILDINGS[fits].name)}${river && fits !== 'dock' ? ' by the river' : ''}`;
}

const goodsOf = (goods) =>
  listWords(goods.map((good) => (good.startsWith('pick') ? `a ${PICK[good[4]].n}` : lower(GOODS[good]))));

function noteOf({ type, going, goods }) {
  if (going) return 'Being built';
  if (type === 'valley') return 'Another valley has to send it. Tap World';
  return type === 'fog' ? 'Its sign shows across the river. Draw a trail there' : `For ${goodsOf(goods)}`;
}

/** Each requirement with its picture. A tap tells more about the building. */
export const requiresHTML = (list) =>
  list.length
    ? `<div class="requires"><b>Requires</b>${rows(list.map((one) => [toolPic[one.type], nameOf(one), noteOf(one), ['fog', 'valley'].includes(one.type) ? '' : one.type]))}</div>`
    : '';

/** 'Requires bellows on a kiln and a smithy' */
export const requiresText = (list) => 'Requires: ' + listWords(list.map((one) => lower(nameOf(one))));

/** The same in two words, for a small button */
export function requiresShort(list) {
  if (!list.length) return '';
  const [{ type, dig }] = list,
    what = type === 'fog' || type === 'valley' ? GOODS[dig] : BUILDINGS[type].name;
  return `Needs ${lower(what)}${list.length > 1 ? ' +' + (list.length - 1) : ''}`;
}
