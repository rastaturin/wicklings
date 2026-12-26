// Who works where when the player has not said so
import { BUILDINGS } from '../data/buildings.js';
import { canReach, distance } from './geometry.js';
import { crewOf } from './jobs.js';
import { state } from './state.js';
import { hasPlenty } from './work/index.js';

const SULK = 40; // seconds before somebody goes back to a workplace they were taken off

/** Fills workplaces that need somebody, and frees people from those that do not */
export function staffWorkplaces() {
  for (const building of state.buildings) if (building.done && BUILDINGS[building.type].job) staff(building);
}

/**
 * @param {Building} building
 */
function staff(building) {
  const crew = crewOf(building),
    loose = crew.filter((person) => !person.pin);
  // a workplace that rests starts again only when stocks have run down a good way
  building.idle = hasPlenty(building, crew.length ? 1 : 0.7);
  if (building.want === 0) {
    for (const person of crew) {
      person.job = null;
      person.pin = false;
    }
  } else if (loose.length && crew.length > (building.idle ? 0 : building.want)) {
    loose[loose.length - 1].job = null;
  } else if (!building.idle && crew.length < building.want) hire(building);
}

/**
 * Takes on the nearest free helper, but never the last one
 * @param {Building} building
 */
function hire(building) {
  const free = state.folk
    .filter((p) => !p.job && p.role === 'any' && p.shy !== building && canReach(p, building))
    .sort((a, b) => distance(a, building) - distance(b, building));
  if (free.length > 1) free[0].job = building;
}

export function forgetOldJobs() {
  for (const person of state.folk) {
    if (!person.shy) continue;
    person.shyAt ||= state.age;
    if (state.age - person.shyAt <= SULK) continue;
    person.shy = null;
    person.shyAt = 0;
  }
}
