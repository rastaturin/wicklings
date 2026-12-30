import { nearestStandable } from '../world/paths.js';
import { LANTERN, SITES, river } from '../world/shape.js';
import { isHome } from './geometry.js';
import { hasSeen } from './scouting.js';
import { hearth, state } from './state.js';
import { totalOf } from './stock.js';

/* ---------- goals ---------- */
/** @type {(k: string) => boolean} */
export const hasBuilding = (k) => state.buildings.some((building) => building.type === k && building.done);

/** @type {(x: number, z: number) => boolean} */
const isReachable = (x, z) => {
  const p = nearestStandable(x, z, 5, (c, r) => isHome({ c, r }));
  return !!p;
};

/** @type {(good: string) => number[]} */
const siteOf = (good) => {
  const { x, z } = SITES[good][0];
  return [x, z];
};
const home = () => [hearth().c, hearth().r];
const reaches = (/** @type {string} */ good) => SITES[good].some(({ x, z }) => isReachable(x, z));

export const GOALS = [
  {
    t: 'Bring in wood',
    d: 'Place a woodcutter by the trees. Your folk wait at the fire until you need them.',
    ok: () => hasBuilding('wood'),
    at: () => home(),
  },
  {
    t: 'Set up a workbench',
    d: 'It is under Workshops. Somebody will make a stone pick there for the first miner.',
    ok: () => hasBuilding('bench'),
    at: () => home(),
  },
  {
    t: 'Quarry stone and clay',
    d: 'A quarry digs up whatever lies around it. Red ground is clay, black is coal, grey is stone.',
    ok: () => hasBuilding('mine') && (totalOf('stone') > 2 || hasBuilding('kiln')),
    at: () => siteOf('clay'),
  },
  {
    t: 'Grow some food',
    d: 'Everybody eats once a day. Berries are quick; bread feeds twice as many.',
    ok: () => hasBuilding('farm') || hasBuilding('bake'),
    at: () => home(),
  },
  {
    t: 'Send out a scout',
    d: 'Nobody knows this valley. Pick Scout below and tap into the fog.',
    ok: () => state.valley === null || state.scouted > 0,
    at: () => home(),
  },
  {
    t: 'Find something in the fog',
    d: 'Five things lie hidden in this valley. Each can be used in one of two ways, and you choose.',
    ok: () => state.valley === null || state.settled > 0,
    at: () => home(),
  },
  {
    t: 'Cross the river to iron ore',
    d: 'Send a scout along the bank to see across. Then pick Trail and drag over the water.',
    ok: () => reaches('ore'),
    at: () => [river(80), 80],
  },
  {
    t: 'Make iron',
    d: 'Rusty ground is ore. A kiln smelts it and fires bricks for a smithy, which hammers it clean.',
    ok: () => state.made.iron && hasBuilding('forge'),
    at: () => siteOf('ore'),
  },
  {
    t: 'Put a lathe on the workbench',
    d: 'Tap the workbench and choose its add-on. A lathe cuts gears, and every machine needs gears.',
    ok: () => hasBuilding('lathe'),
    at: () => home(),
  },
  {
    t: 'Spend your first gears',
    d: 'Bellows on a kiln give steel and clear glass. Your gears go there, or towards a water hammer. You choose.',
    ok: () => hasBuilding('bellows'),
    at: () => home(),
  },
  {
    t: 'Find the crystal hollow',
    d: 'Somewhere across the river, crystals glow behind a ring of granite. Send scouts.',
    ok: () => hasSeen('glow'),
    at: () => [river(70) + 10, 70],
  },
  {
    t: 'Break into the crystal hollow',
    d: 'Only a steel pick breaks its granite wall. Steel takes bellows. Order the pick in Craft, then drag a trail through on the level.',
    ok: () => reaches('glow'),
    at: () => siteOf('glow'),
  },
  {
    t: 'Let the river swing the hammer',
    d: 'A smithy on the river bank can take a water hammer. It forges iron beams.',
    ok: () => hasBuilding('hammer2'),
    at: () => [river(80) - 8, 80],
  },
  {
    t: 'Pump out a quarry',
    d: 'Copper lies under the water. A quarry has room for a pump or a rail cart, not both.',
    ok: () => hasBuilding('pump'),
    at: () => siteOf('clay'),
  },
  {
    t: 'Find the Old Lantern',
    d: 'It stands up on the northern cliff, somewhere along the edge. Look for it from below.',
    ok: () => hasSeen('lantern'),
    at: () => [river(50) + 12, 50],
  },
  {
    t: 'Climb the cliff',
    d: 'Drag a trail straight up the rock and your folk will build ladders.',
    ok: () => isReachable(LANTERN.c, LANTERN.r + 2),
    at: () => [LANTERN.c, LANTERN.r],
  },
  { t: 'Light the Old Lantern', d: '', ok: () => !!state.won, at: () => [LANTERN.c, LANTERN.r] },
];
