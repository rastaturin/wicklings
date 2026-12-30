import { BUILDINGS } from '../../data/buildings.js';
import { hostOf } from '../addons.js';
import { effectRandom, puff } from '../effects.js';
import { emit } from '../events.js';
import { learn, speedAt } from '../folk.js';
import { faceToward } from '../movement.js';
import { seeAround } from '../scouting.js';
import { state } from '../state.js';
import { recordFlow } from '../stock.js';
import { openRoad } from '../world.js';
import { deepenQuarry, openSecondLayer } from '../veins.js';

const DUST = '#b9a58a';

/** @type {(site: Building) => number} */
const secondsToBuild = (site) => (site.type === 'lamp' ? 3 : site.type === 'road' ? 22 : 11);

/**
 * @param {Folk} person
 * @param {Building} site
 * @param {number} dt
 */
export function buildOn(person, site, dt) {
  if (site.done) {
    // the other builder finished it
    site.crew--;
    person.task = null;
    return;
  }
  faceToward(person, site.cx, site.cz);
  person.act = 'hammer';
  site.progress += (dt / secondsToBuild(site)) * speedAt(person, 'building') * (person.hammer > 0 ? 1.5 : 1);
  if (effectRandom() < dt * 2)
    puff(site.cx + (effectRandom() - 0.5) * site.w, site.y + 0.4, site.z - 0.6, 1, DUST);
  if (site.progress < 1) return;
  person.hammer--;
  learn(person, 'building', 3);
  finishBuilding(site);
}

/**
 * @param {Building} building
 */
function finishBuilding(building) {
  building.progress = 1;
  building.done = true;
  seeAround(building);
  for (const good in building.need) recordFlow(good, -building.need[good]);
  if (building.type === 'road') {
    building.stock = {};
    return openRoad(building);
  }
  building.stock = {};
  building.reserved = {};
  building.incoming = {};
  puff(building.cx, building.y + 1, building.cz, 20, DUST, building.w);
  if (building.type === 'mine') deepenQuarry(building);
  const host = hostOf(building);
  if (building.type === 'pump' && host) openSecondLayer(host);
  if (building.type === 'lantern') {
    state.won = state.age;
    emit('win');
  } else {
    emit('say', BUILDINGS[building.type].name + ' is ready');
    emit('sound', 'done');
  }
}
