import { BUILDINGS } from '../data/buildings.js';
import { emit } from './events.js';
import { addFolk } from './folk.js';
import { isHome } from './geometry.js';
import { roomCount } from './needs.js';
import { hearth, state } from './state.js';
import { mealsInStore } from './stock.js';

const EVERY = 25; // seconds at least between two newcomers

/** Somebody moves in when there is room, and food for one more */
export function welcomeNewcomer() {
  const people = state.folk.length;
  if (people >= roomCount() || mealsInStore() < people * 0.5 + 3) return;
  if (state.age <= (state.boat.next || 0)) return;
  state.boat.next = state.age + EVERY;
  const homes = state.buildings.filter((b) => b.done && BUILDINGS[b.type].homes && isHome(b)),
    door = homes.pop() || hearth(),
    person = addFolk(door.c, door.r);
  emit('say', person.name + ' has moved in');
  emit('sound', 'done');
}
