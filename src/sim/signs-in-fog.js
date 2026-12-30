// Signs that show through the fog, so that the player knows what lies where and why to go there
import { FIND_TYPES } from '../data/finds.js';
import { isSeen } from '../world/fog.js';
import { LANTERN, SITES } from '../world/shape.js';
import { hasSeen } from './scouting.js';
import { state } from './state.js';

/** @type {Record<string, { icon: string, name: string, text: string }>} */
const SIGNS = {
  ruin: { icon: 'gear', name: 'Broken sails', text: 'The sails of a windmill stick out of the fog. There may be gears.' },
  camp: { icon: 'firewood', name: 'Smoke', text: 'A thin line of smoke. Somebody lives there.' },
  wreck: { icon: 'plank', name: 'A mast', text: 'A mast leans over the bank. There may be timber and cargo.' },
  stones: { icon: 'stone', name: 'A humming sound', text: 'On quiet days one can hear stones hum.' },
  orchard: { icon: 'berry', name: 'Birds in flocks', text: 'Birds circle there all day. There must be fruit.' },
  shaft: { icon: 'iron', name: 'Rusty water', text: 'A red stream comes out of the fog. Somebody dug for iron there.' },
  bell: { icon: 'bell', name: 'A deep note', text: 'When the wind turns, something rings under the ground.' },
  ore: { icon: 'ore', name: 'Red hills', text: 'The ground is rusty there. That is iron ore, and all iron begins with it.' },
  glow: { icon: 'glow', name: 'A light in the fog', text: 'Something glows day and night. The Old Lantern needs such light.' },
  lantern: { icon: 'lens', name: 'A tower on the cliff', text: 'The Old Lantern, dark for a hundred years.' },
}; // prettier-ignore

/** @type {Map<string, FogSign>} the same object every time, so that the panel can hold on to one */
const kept = new Map();

/** @returns {FogSign[]} */
export function signsInFog() {
  if (state.valley === null) return [];
  const list = [];
  for (const { type, c, r, cx, cz, found } of state.buildings)
    if (type in FIND_TYPES && !found && !isSeen(c, r)) list.push(signAt(type, cx, cz));
  for (const good of ['ore', 'glow'])
    if (SITES[good].length && !hasSeen(good)) list.push(signAt(good, SITES[good][0].x, SITES[good][0].z));
  if (!hasSeen('lantern')) list.push(signAt('lantern', LANTERN.c, LANTERN.r));
  return list;
}

/** @type {(kind: string, x: number, z: number) => FogSign} */
function signAt(kind, x, z) {
  const old = kept.get(kind);
  if (old && old.x === x && old.z === z) return old;
  const sign = { ...SIGNS[kind], kind, x, z };
  kept.set(kind, sign);
  return sign;
}
