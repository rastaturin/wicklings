import { BUILDINGS } from '../data/buildings.js';
import { GOODS, MEAL } from '../data/goods.js';
import { nearestStandable } from '../world/paths.js';
import { nightLevel } from './daylight.js';
import { canReach, isHome } from './geometry.js';
import { hearth, state } from './state.js';
import { add, available, recordFlow, release, reserve, useUp } from './stock.js';

/* ---------- eating and sleeping ---------- */
/**
 * @param {Folk} person
 * @returns {Building}
 */
export function bedOf(person) {
  let i = state.folk.indexOf(person);
  for (const building of state.buildings) {
    const beds = building.done && BUILDINGS[building.type].beds;
    if (beds) {
      if (i < beds) return building;
      i -= beds;
    }
  }
  return hearth();
}

const HUNGRY = 0.4;
const TIRED = 0.25;
const TIRED_AT_NIGHT = 0.55;

/**
 * Sends somebody to eat or to sleep, if it is time
 * @param {Folk} person
 * @returns {boolean}
 */
export function meetNeeds(person) {
  if (person.food < HUNGRY && goEat(person)) return true;
  const tired = person.rest < TIRED || (nightLevel() > 0.6 && person.rest < TIRED_AT_NIGHT);
  return tired && goSleep(person);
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

/**
 * @param {Folk} person
 * @returns {boolean}
 */
function goSleep(person) {
  const place = [bedOf(person), hearth()].find((building) => canReach(person, building));
  if (!place) return false;
  /** @type {Task} */
  const task = {
    refs: [place],
    says: 'Going to bed',
    undo() {
      person.inside = null;
    },
    steps: [
      { go: place },
      {
        do() {
          person.inside = place;
          task.says = 'Asleep';
          person.cold = !heatFor(place);
        },
      },
      { work: 24, act: 'sleep' },
      {
        do() {
          person.inside = null;
          person.rest = person.cold ? 0.6 : 1;
          state.firewoodOwed = Math.min(state.firewoodOwed, 3);
        },
      },
    ],
  };
  person.task = task;
  return true;
}

/**
 * Burns firewood for one sleeper, less in a brick house. False when there is none left.
 * @param {Building} place
 * @returns {boolean}
 */
function heatFor(place) {
  state.firewoodOwed += place.type === 'house' ? 0.15 : 0.3;
  if (state.firewoodOwed < 1) return true;
  if (available(hearth(), 'firewood') <= 0) return false;
  state.firewoodOwed -= 1;
  add(hearth().stock, 'firewood', -1);
  recordFlow('firewood', -1);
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

export const bedCount = () =>
  state.buildings.reduce((sum, b) => sum + ((b.done && BUILDINGS[b.type].beds) || 0), 0);
