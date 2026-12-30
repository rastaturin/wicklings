import { nearestStandable } from '../world/paths.js';
import { LANTERN, SITES, river } from '../world/shape.js';
import { isFind } from './finds.js';
import { isHome } from './geometry.js';
import { hasSeen } from './scouting.js';
import { hearth, state } from './state.js';
import { shipments } from './realm.js';
import { isOpen } from './world.js';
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

const roadsOpen = () => Object.keys(state.world.places).length;

/** The goals of this valley: the first one teaches the game, the others are about living apart and together */
export const goals = () => (state.realm.at ? LATER : FIRST);

const FIRST = [
  {
    t: 'Bring in wood',
    d: 'Place a woodcutter by the trees. Your folk wait at the fire until you need them.',
    ok: () => hasBuilding('wood'),
    at: () => home(),
  },
  {
    t: 'Set up a workbench',
    d: 'It is under Workshops. Your folk make a stone pick there for the first miner.',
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
    t: 'Decide about a find',
    d: 'Two old things lie on your side of the river, under a ? sign. Tap one and choose what becomes of it.',
    ok: () => state.valley === null || state.settled > 0,
    at: () => {
      const find = state.buildings.find((building) => isFind(building) && building.found) || hearth();
      return [find.c, find.r];
    },
  },
  {
    t: 'Rebuild a road',
    d: 'Tap World. Every road out of the valley leads to somebody who can help you.',
    ok: () => roadsOpen() > 0,
    at: () => home(),
  },
  {
    t: 'Cross the river to iron ore',
    d: 'Signs show through the fog. Pick Trail and drag over the water, towards the ore. The fog lifts as you build.',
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
    d: 'A light shines through the fog across the river. Draw a trail towards it.',
    ok: () => hasSeen('glow'),
    at: () => [river(70) + 10, 70],
  },
  {
    t: 'Break into the crystal hollow',
    d: 'Drag a trail through its granite wall, on the level. It takes a steel pick, and steel takes bellows on a kiln.',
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
    t: 'Make four friends',
    d: 'Rebuild four roads. The further ones ask for more, and lead to rarer things.',
    ok: () => roadsOpen() > 3,
    at: () => home(),
  },
  {
    t: 'Find the Old Lantern',
    d: 'Its sign shows over the northern cliff. Draw a trail to the foot of the rock.',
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
  {
    t: 'Cross the last pass',
    d: 'Two valleys lie behind it, and each lacks something. This one lives on, and sends what is missing.',
    ok: () => isOpen('next'),
    at: () => home(),
  },
];

/** @type {typeof FIRST} */
const LATER = [
  {
    t: 'Let your valleys help',
    d: 'Something is missing here. Tap World and choose what each other valley sends with its wagons.',
    ok: () => shipments().length > 0 && state.age > 30,
    at: () => home(),
  },
  {
    t: 'Get a kiln going',
    d: 'It needs stone and clay. Whatever this valley does not have comes by wagon.',
    ok: () => hasBuilding('kiln'),
    at: () => home(),
  },
  {
    t: 'Grow to ten people',
    d: 'Build homes. From eight people on they want furniture too, or nobody else moves in.',
    ok: () => state.folk.length >= 10,
    at: () => home(),
  },
  {
    t: 'Grow to fifteen people',
    d: 'Now they want glass and roof tiles. Make them here, or go back and let another valley make more.',
    ok: () => state.folk.length >= 15,
    at: () => home(),
  },
  { t: 'Light the Old Lantern', d: '', ok: () => !!state.won, at: () => [LANTERN.c, LANTERN.r] },
  {
    t: 'Cross the last pass',
    d: 'The next valley needs you, and it will need this one.',
    ok: () => isOpen('next'),
    at: () => home(),
  },
];
