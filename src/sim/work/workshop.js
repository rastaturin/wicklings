// The plain workshops: so much in, so much out
import { BUILDINGS } from '../../data/buildings.js';
import { ENOUGH } from '../../data/goods.js';
import { fitted } from '../addons.js';
import { emit } from '../events.js';
import { canReach, spotIn } from '../geometry.js';
import { add, hasAll, inStore, recordFlow, release, reserve, useUp } from '../stock.js';

const HOLDS = 6; // goods that can wait at the workshop

/** @type {Record<string, string>} */
const SAYS = {
  saw: 'Sawing planks',
  farm: 'Tending the berries',
  bake: 'Baking bread',
  mill: 'Grinding flour',
};

/** @type {Work['hasPlenty']} */
export function hasPlenty(building, share) {
  const { out } = BUILDINGS[building.type];
  return !!out && inStore(out) >= ENOUGH[out] * share;
}

/** @type {Work['startWork']} */
export function startWork(person, building) {
  const { in: uses = {}, out, makes = 1, sec, act = 'hammer', trade } = BUILDINGS[building.type];
  if (!out || !sec || !canReach(person, building)) return false;
  if ((building.stock[out] || 0) >= HOLDS || hasPlenty(building, 1) || !hasAll(building, uses)) return false;
  reserve(building, uses);
  let used = false;
  person.task = {
    refs: [building],
    says: SAYS[building.type],
    undo() {
      if (!used) release(building, uses);
    },
    steps: [
      { go: building.type === 'farm' ? spotIn(building, person) : building },
      {
        work: sec / (BUILDINGS[fitted(building)]?.speed || 1),
        act,
        trade,
        tick(part) {
          building.busy = 0.3;
          building.grow = part;
        },
      },
      {
        do() {
          used = true;
          useUp(building, uses);
          add(building.stock, out, makes);
          recordFlow(out, makes);
          emit('sound', 'make');
        },
      },
    ],
  };
  return true;
}
