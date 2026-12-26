import { ENOUGH } from '../../data/goods.js';
import { puff } from '../effects.js';
import { emit } from '../events.js';
import { canReach, cellBeside } from '../geometry.js';
import { hearth, state } from '../state.js';
import { add, available, inStore, recordFlow } from '../stock.js';
import { takeGear } from '../tools.js';

const RANGE = 24; // metres from the woodcutter to the trees
const LOGS = 2; // from one tree
const AXE_LASTS = 30; // trees

/** @type {Work['hasPlenty']} */
export const hasPlenty = (building, share) => inStore('log') >= ENOUGH.log * share;

/** @type {Work['startWork']} */
export function startWork(person, building) {
  if (!canReach(person, building)) return false;
  if ((building.stock.log || 0) >= 6 || hasPlenty(building, 1)) return false;
  if (person.axe <= 0 && available(hearth(), 'axe') > 0 && takeGear(person, 'axe', AXE_LASTS)) return true;
  const found = nearestTree(person, building);
  if (!found) return false;
  fell(person, building, found.tree, found.beside);
  return true;
}

/**
 * The nearest grown tree that nobody else is felling, and where to stand
 * @param {Folk} person
 * @param {Building} building
 */
function nearestTree(person, building) {
  let found = null,
    nearest = RANGE;
  for (const tree of state.trees) {
    if (tree.grown < 1 || tree.claim) continue;
    const far = Math.hypot(tree.x - building.x, tree.z - building.z);
    if (far >= nearest) continue;
    const beside = cellBeside(tree, person);
    if (!beside) continue;
    nearest = far;
    found = { tree, beside };
  }
  return found;
}

/**
 * @param {Folk} person
 * @param {Building} building
 * @param {Tree} tree
 * @param {Cell} beside
 */
function fell(person, building, tree, beside) {
  tree.claim = true;
  const letGo = () => {
    tree.claim = false;
    tree.shake = 0;
  };
  person.task = {
    refs: [building],
    says: 'Felling a tree',
    undo: letGo,
    steps: [
      { go: beside },
      {
        work: person.axe > 0 ? 4 : 8,
        act: 'chop',
        at: tree,
        trade: 'forestry',
        tick() {
          tree.shake = 1;
        },
      },
      {
        do() {
          letGo();
          tree.grown = 0;
          tree.fell = state.age;
          tree.away = Math.atan2(tree.x - person.x, tree.z - person.z);
          person.axe--;
          person.carry = 'log';
          person.carryCount = LOGS;
          puff(tree.x, tree.y + 2.6, tree.z, 16, '#6f8a4a', 2);
          emit('sound', 'chop');
        },
      },
      { go: building },
      {
        do() {
          person.carry = null;
          add(building.stock, 'log', LOGS);
          recordFlow('log', LOGS);
        },
      },
    ],
  };
}
