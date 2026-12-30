// What people pick up from the ground when a village has run out of the first things it needs
import { nearestStandable } from '../world/paths.js';
import { SITES } from '../world/shape.js';
import { canReach } from './geometry.js';
import { random } from './random.js';
import { hearth, state } from './state.js';
import { add, recordFlow, shortOfLogs, totalOf } from './stock.js';
import { pickIn } from './tools.js';

/** @type {(person: Folk) => boolean} */
export const gather = (person) => gatherWood(person) || gatherStones(person);

const somebodyGathers = () => state.folk.some((person) => person.task && person.task.gathers);

/**
 * Never let a village run dry of wood
 * @param {Folk} person
 */
function gatherWood(person) {
  if (!shortOfLogs() || somebodyGathers()) return false;
  const angle = random() * 6.3,
    home = hearth(),
    spot = nearestStandable(home.x + Math.cos(angle) * 12, home.z + Math.sin(angle) * 12, 4);
  return bringHome(person, spot, 'Gathering fallen wood', 'log', 1);
}

/**
 * Loose fieldstones make the first pick, or replace a lost one
 * @param {Folk} person
 */
function gatherStones(person) {
  if (totalOf('stone') >= 2 || pickIn(1) || state.folk.some((other) => other.pick) || somebodyGathers())
    return false;
  const stones = SITES.stone[0] || hearth(), // loose fieldstones lie there too
    spot = nearestStandable(stones.x + random() * 4 - 2, stones.z + random() * 4 - 2, 4);
  return bringHome(person, spot, 'Gathering fieldstones', 'stone', 2, true);
}

/**
 * @param {Folk} person
 * @param {Cell | null} spot
 * @param {string} says
 * @param {string} good
 * @param {number} n
 * @param {boolean} [counts] whether the almanac counts it as made
 */
function bringHome(person, spot, says, good, n, counts) {
  if (!spot || !canReach(person, spot)) return false;
  const home = hearth();
  person.task = {
    gathers: true,
    refs: [],
    says,
    steps: [
      { go: spot },
      { work: 4, act: 'tend' },
      {
        do() {
          person.carry = good;
          person.carryCount = n;
        },
      },
      { go: home },
      {
        do() {
          person.carry = null;
          add(home.stock, good, n);
          if (counts) recordFlow(good, n);
        },
      },
    ],
  };
  return true;
}
