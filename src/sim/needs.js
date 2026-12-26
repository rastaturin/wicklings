import { BUILDINGS } from '../data/buildings.js';
import { GOODS, MEAL } from '../data/goods.js';
import { nearestStandable } from '../world/paths.js';
import { nightLevel } from './daylight.js';
import { canReach, isHome } from './geometry.js';
import { hearth, state } from './state.js';
import { add, available, recordFlow } from './stock.js';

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

/**
 * @param {Folk} person
 * @returns {boolean}
 */
export function meetNeeds(person) {
  const home = hearth();
  if (person.food < 0.4 && canReach(person, home)) {
    const good = ['bread', 'berry'].find((good) => available(home, good) > 0);
    if (good) {
      add(home.reserved, good, 1);
      let took = false;
      person.task = {
        refs: [],
        says: 'Going for a meal',
        undo() {
          if (!took) add(home.reserved, good, -1);
        },
        steps: [
          { go: home },
          {
            do() {
              took = true;
              add(home.reserved, good, -1);
              add(home.stock, good, -1);
              recordFlow(good, -1);
              person.snack = good;
              if (person.task) person.task.says = 'Eating ' + GOODS[good].toLowerCase();
            },
          },
          { work: 3, act: 'eat' },
          {
            do() {
              person.food = Math.min(1, person.food + MEAL[good]);
              person.snack = null;
            },
          },
        ],
      };
      return true;
    }
  }
  if (person.rest < 0.25 || (nightLevel() > 0.6 && person.rest < 0.55)) {
    let building = bedOf(person);
    if (!canReach(person, building)) building = home;
    if (!canReach(person, building)) return false;
    person.task = {
      refs: [building],
      says: 'Going to bed',
      undo() {
        person.inside = null;
      },
      steps: [
        { go: building },
        {
          do() {
            person.inside = building;
            if (person.task) person.task.says = 'Asleep';
            state.firewoodOwed += building.type === 'house' ? 0.15 : 0.3;
            person.cold = false;
            if (state.firewoodOwed >= 1) {
              if (available(home, 'firewood') > 0) {
                state.firewoodOwed -= 1;
                add(home.stock, 'firewood', -1);
                recordFlow('firewood', -1);
              } else person.cold = true;
            }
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
    return true;
  }
  return false;
}

export const campfire = () => ({ x: hearth().x - 5, z: hearth().z + 1.5 }); // the campfire, where everybody waits

/**
 * @param {Folk} person
 */
export function restByFire(person) {
  // nobody marches off: with nothing to do they go home and sit by the fire
  const i = state.folk.indexOf(person),
    F = campfire(),
    n = i < 8 ? 8 : 14,
    a = ((i % n) / n) * 6.283 + 0.5,
    d = i < 8 ? 2 : 3.4,
    seat = nearestStandable(F.x + Math.cos(a) * d, F.z + Math.sin(a) * d, 1.5);
  if (seat && canReach(person, seat))
    person.task = {
      idle: true,
      refs: [],
      says: 'Resting by the fire',
      steps: [
        ...(person.c !== seat.c || person.r !== seat.r ? [{ go: seat }] : []),
        { work: 2.5, act: 'sit', at: F },
      ],
    };
  else
    person.task = {
      idle: true,
      refs: [],
      says: isHome(person) ? 'Resting' : 'Waiting for a trail home',
      steps: [{ work: 1.5, act: 'sit' }],
    };
}

export const bedCount = () =>
  state.buildings.reduce((n, building) => n + ((building.done && BUILDINGS[building.type].beds) || 0), 0);
