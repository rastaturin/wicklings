import { DAY } from '../data/balance.js';
import { BUILDINGS } from '../data/buildings.js';
import { GOODS } from '../data/goods.js';
import { updateBarge } from './barge.js';
import { updateFolk } from './behaviour.js';
import { planMissingParts } from './crafting.js';
import { isInDark } from './daylight.js';
import { emit } from './events.js';
import { addFolk } from './folk.js';
import { canReach, distance, isHome } from './geometry.js';
import { crewOf, hasPlenty } from './jobs.js';
import { bedCount } from './needs.js';
import { hearth, state } from './state.js';
import { mealsInStore, turnSlice } from './stock.js';

/**
 * @param {number} dt
 */
export function updateWorld(dt) {
  state.age += dt;
  state.clock = (state.clock + dt / DAY) % 1;
  turnSlice();
  updateBarge(dt);
  for (const building of state.buildings)
    if (building.crop > 0 && building.crop < 1) building.crop = Math.min(1, building.crop + dt / 65);
  for (const tree of state.trees) if (tree.grown < 1) tree.grown = Math.min(1, tree.grown + dt / 80);
  for (const building of state.buildings) if (building.busy > 0) building.busy -= dt;
  for (const person of state.folk.slice()) updateFolk(person, dt);
  for (const p of state.particles) {
    p.t -= dt * 1.1;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    p.vy -= 4 * dt;
  }
  state.particles = state.particles.filter((p) => p.t > 0);
  if ((state.slowTimer -= dt) < 0) {
    state.slowTimer = 0.5;
    const home = hearth();
    planMissingParts();
    for (const building of state.buildings)
      if (building.done && BUILDINGS[building.type].job) {
        const crew = crewOf(building),
          loose = crew.filter((person) => !person.pin);
        building.idle = hasPlenty(building, crew.length ? 1 : 0.7);
        if (building.want === 0)
          for (const person of crew) {
            person.job = null;
            person.pin = false;
          }
        else if (loose.length && crew.length > (building.idle ? 0 : building.want))
          loose[loose.length - 1].job = null;
        else if (!building.idle && crew.length < building.want) {
          const free = state.folk.filter(
            (person) =>
              !person.job && person.role === 'any' && person.shy !== building && canReach(person, building),
          );
          if (free.length > 1) {
            free.sort((person, other) => distance(person, building) - distance(other, building));
            free[0].job = building;
          }
        }
      }
    state.buildings = state.buildings.filter((building) => {
      if (building.type !== 'pile' || Object.values(building.stock).some((n) => n > 0)) return true;
      building.gone = !Object.values(building.incoming).some((n) => n > 0);
      return !building.gone;
    });
    if (
      state.folk.length < bedCount() &&
      mealsInStore() >= state.folk.length * 0.5 + 3 &&
      state.age > (state.boat.next || 0)
    ) {
      const building =
        state.buildings
          .filter((building) => building.done && BUILDINGS[building.type].beds && isHome(building))
          .pop() || home;
      state.boat.next = state.age + 25;
      const person = addFolk(building.c, building.r);
      emit('say', person.name + ' has moved in');
      emit('sound', 'done');
    }
    for (const person of state.folk) person.dim = isInDark(person);
    for (const person of state.folk)
      if (person.shy && state.age - (person.shyAt || (person.shyAt = state.age)) > 40) {
        person.shy = null;
        person.shyAt = 0;
      }
    for (const person of state.folk)
      person.hat = person.job ? person.job.type : person.role === 'any' ? null : person.role;
    for (const k in GOODS) if (home.stock[k] > 0) state.made[k] = 1;
    emit('tick');
  }
}
