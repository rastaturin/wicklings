import { ix } from '../world/map.js';
import { distancesFrom, nearestStandable } from '../world/paths.js';
import { hearth, state } from './state.js';
import { totalOf } from './stock.js';

/* ---------- goals ---------- */
/** @type {(k: string) => boolean} */
export const hasBuilding = (k) => state.buildings.some((building) => building.type === k && building.done);

/** @type {(x: number, z: number) => boolean} */
const isReachable = (x, z) => {
  const p = nearestStandable(x, z, 5, (c, r) => distancesFrom(hearth().c, hearth().r)[ix(c, r)] >= 0);
  return !!p;
};

export const GOALS = [
  {
    t: 'Bring in wood',
    d: 'Place a woodcutter by the trees. Your folk wait at the fire until you need them.',
    ok: () => hasBuilding('wood'),
    at: [48, 85],
  },
  {
    t: 'Set up a workbench',
    d: 'It is under Workshops. Tools start here.',
    ok: () => hasBuilding('bench'),
    at: [70, 74],
  },
  {
    t: 'Craft a stone pick',
    d: 'Open Craft. A miner can’t work without one.',
    ok: () => state.made.pick1 || state.made.pick2 || state.made.pick3,
    at: [70, 74],
  },
  {
    t: 'Quarry stone and clay',
    d: 'A quarry digs up whatever lies around it. Red ground is clay, black is coal, grey is stone.',
    ok: () => hasBuilding('mine') && (totalOf('stone') > 2 || hasBuilding('kiln')),
    at: [73, 90],
  },
  {
    t: 'Grow some food',
    d: 'Everybody eats once a day. Berries are quick; bread feeds twice as many.',
    ok: () => hasBuilding('farm') || hasBuilding('bake'),
    at: [57, 92],
  },
  {
    t: 'Bridge the river',
    d: 'Pick Trail and drag from your bank to the pine woods on the other side.',
    ok: () => isReachable(107, 79),
    at: [94, 80],
  },
  {
    t: 'Make iron',
    d: 'The rusty ground across the river is ore. A kiln smelts it, and a smithy hammers it clean.',
    ok: () => state.made.iron && hasBuilding('forge'),
    at: [117, 80],
  },
  {
    t: 'Break into the crystal hollow',
    d: 'Only a steel pick breaks its granite wall. Order one in Craft, then drag a trail through on the level.',
    ok: () => isReachable(146, 74),
    at: [143, 76],
  },
  {
    t: 'Climb the cliff',
    d: 'Drag a trail straight up the rock and your folk will build ladders.',
    ok: () => isReachable(124, 27),
    at: [122, 42],
  },
  { t: 'Light the Old Lantern', d: '', ok: () => !!state.won, at: [134, 23] },
];
