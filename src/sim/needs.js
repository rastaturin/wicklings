import { BUILDINGS } from '../data/buildings.js';
import { GOODS, MEAL } from '../data/goods.js';
import { nearestStandable } from '../world/paths.js';
import { canReach, isHome } from './geometry.js';
import { hearth, state } from './state.js';
import { available, release, reserve, useUp } from './stock.js';

/* ---------- eating, and where everybody lives and waits ---------- */
/**
 * The home somebody lives in
 * @param {Folk} person
 * @returns {Building}
 */
export function homeOf(person) {
  let i = state.folk.indexOf(person);
  for (const building of state.buildings) {
    const room = building.done && BUILDINGS[building.type].homes;
    if (room) {
      if (i < room) return building;
      i -= room;
    }
  }
  return hearth();
}

const HUNGRY = 0.4;

/**
 * Sends somebody to eat, if it is time. Nobody needs sleep.
 * @param {Folk} person
 * @returns {boolean}
 */
export function meetNeeds(person) {
  return person.food < HUNGRY && goEat(person);
}

/**
 * @param {Folk} person
 * @returns {boolean}
 */
function goEat(person) {
  const home = hearth(),
    meal = ['bread', 'berry'].find((good) => available(home, good) > 0);
  if (!meal || !canReach(person, home)) return false;
  reserve(home, { [meal]: 1 });
  let took = false;
  /** @type {Task} */
  const task = {
    refs: [],
    says: 'Going for a meal',
    undo() {
      if (!took) release(home, { [meal]: 1 });
    },
    steps: [
      { go: home },
      {
        do() {
          took = true;
          useUp(home, { [meal]: 1 });
          person.snack = meal;
          task.says = 'Eating ' + GOODS[meal].toLowerCase();
        },
      },
      { work: 3, act: 'eat' },
      {
        do() {
          person.food = Math.min(1, person.food + MEAL[meal]);
          person.snack = null;
        },
      },
    ],
  };
  person.task = task;
  return true;
}

/** The campfire, where everybody waits */
export const campfire = () => ({ x: hearth().x - 5, z: hearth().z + 1.5 });

/**
 * Nobody marches off: with nothing to do they go home and sit by the fire
 * @param {Folk} person
 */
export function restByFire(person) {
  const seat = seatFor(person);
  if (!seat || !canReach(person, seat)) {
    const says = isHome(person) ? 'Resting' : 'Waiting for a trail home';
    person.task = { idle: true, refs: [], says, steps: [{ work: 1.5, act: 'sit' }] };
    return;
  }
  const isThere = person.c === seat.c && person.r === seat.r,
    sit = { work: 2.5, act: 'sit', at: campfire() };
  person.task = {
    idle: true,
    refs: [],
    says: 'Resting by the fire',
    steps: isThere ? [sit] : [{ go: seat }, sit],
  };
}

/**
 * Everybody has a place of their own: eight in the first ring, fourteen in the next
 * @param {Folk} person
 * @returns {Cell | null}
 */
function seatFor(person) {
  const i = state.folk.indexOf(person),
    fire = campfire(),
    seats = i < 8 ? 8 : 14,
    far = i < 8 ? 2 : 3.4,
    angle = ((i % seats) / seats) * 6.283 + 0.5;
  return nearestStandable(fire.x + Math.cos(angle) * far, fire.z + Math.sin(angle) * far, 1.5);
}

/** How many people the homes have room for */
export const roomCount = () =>
  state.buildings.reduce((sum, b) => sum + ((b.done && BUILDINGS[b.type].homes) || 0), 0);
