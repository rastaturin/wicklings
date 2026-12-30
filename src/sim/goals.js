import { nearestStandable } from '../world/paths.js';
import { isHome } from './geometry.js';
import { state } from './state.js';
import { totalOf } from './stock.js';

/* ---------- goals ---------- */
/** @type {(k: string) => boolean} */
export const hasBuilding = (k) => state.buildings.some((building) => building.type === k && building.done);

/** @type {(x: number, z: number) => boolean} */
const isReachable = (x, z) => {
  const p = nearestStandable(x, z, 5, (c, r) => isHome({ c, r }));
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
    d: 'It is under Workshops. Somebody will make a stone pick there for the first miner.',
    ok: () => hasBuilding('bench'),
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
    d: 'The rusty ground across the river is ore. A kiln smelts it and fires bricks for a smithy, which hammers it clean.',
    ok: () => state.made.iron && hasBuilding('forge'),
    at: [117, 80],
  },
  {
    t: 'Put a lathe on the workbench',
    d: 'Tap the workbench and choose its add-on. A lathe cuts gears, and every machine needs gears.',
    ok: () => hasBuilding('lathe'),
    at: [70, 74],
  },
  {
    t: 'Spend your first gears',
    d: 'Bellows on a kiln give steel and clear glass. Your gears go there, or towards a water hammer. You choose.',
    ok: () => hasBuilding('bellows'),
    at: [70, 74],
  },
  {
    t: 'Break into the crystal hollow',
    d: 'Only a steel pick breaks its granite wall. Steel takes bellows. Order the pick in Craft, then drag a trail through on the level.',
    ok: () => isReachable(146, 74),
    at: [143, 76],
  },
  {
    t: 'Let the river swing the hammer',
    d: 'A smithy on the river bank can take a water hammer. It forges iron beams.',
    ok: () => hasBuilding('hammer2'),
    at: [86, 84],
  },
  {
    t: 'Pump out a quarry',
    d: 'Copper lies under the water. A quarry has room for a pump or a rail cart, not both.',
    ok: () => hasBuilding('pump'),
    at: [73, 90],
  },
  {
    t: 'Climb the cliff',
    d: 'Drag a trail straight up the rock and your folk will build ladders.',
    ok: () => isReachable(124, 27),
    at: [122, 42],
  },
  { t: 'Light the Old Lantern', d: '', ok: () => !!state.won, at: [134, 23] },
];
