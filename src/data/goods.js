// Simulation: buildings, goods, crafting, and what everybody decides to do next.
/** @type {Record<string, string>} */
export const GOODS = {
  log: 'Logs',
  firewood: 'Firewood',
  plank: 'Planks',
  stone: 'Stone',
  clay: 'Clay',
  sand: 'Sand',
  coal: 'Coal',
  ore: 'Iron ore',
  lime: 'Lime',
  mortar: 'Mortar',
  brick: 'Bricks',
  glass: 'Glass',
  bloom: 'Iron bloom',
  iron: 'Wrought iron',
  steel: 'Steel',
  glow: 'Glowstone',
  berry: 'Berries',
  grain: 'Grain',
  flour: 'Flour',
  bread: 'Bread',
  ladder: 'Ladders',
  torch: 'Torches',
  pick1: 'Stone picks',
  pick2: 'Iron picks',
  pick3: 'Steel picks',
  axe: 'Axes',
  hammer: 'Hammers',
  scythe: 'Scythes',
  barrow: 'Barrows',
  lens: 'Great lens',
};

// What a thing is, in one or two plain sentences. Where it comes from and goes to is worked out from the rules.
/** @type {Record<string, string>} */
export const ABOUT = {
  log: 'A felled trunk, cut to length. Nearly everything starts here.',
  firewood: 'Split and dried. It heats homes at night, bakes bread and fires brick and lime.',
  plank: 'Split by hand, or sawn at a sawmill, which wastes far less wood.',
  stone: 'Limestone blocks. Good for walls, and it burns down to lime.',
  clay: 'Heavy, sticky earth. It turns to brick in the kiln.',
  sand: 'Clean beach sand, for glass and mortar.',
  coal: 'Dug from black seams, or burned from logs as charcoal. Only coal gets hot enough for iron and glass.',
  ore: 'Rusty rock. Smelted with coal it gives a spongy bloom of iron.',
  lime: 'Burnt limestone. It binds mortar and makes glass melt clear.',
  mortar: 'Lime and sand, mixed wet. It holds brick walls together.',
  brick: 'Fired clay. Strong, and it does not burn.',
  glass: 'Sand and lime, melted together.',
  bloom: 'Raw iron full of slag. A smith must hammer it clean.',
  iron: 'Hammered clean at the smithy. Tough, and easy to shape.',
  steel: 'Iron baked for a long time in charcoal until it turns hard.',
  glow: 'A crystal that never goes dark. It grows only in the hollow walled in by granite.',
  berry: 'A light meal. Two of them feed one person for a day.',
  grain: 'Wheat, sown and cut in the field.',
  flour: 'Grain ground at the mill.',
  bread: 'A full meal. One loaf feeds one person for a day.',
  ladder: 'Your folk use them up when a trail goes steeply up or down.',
  torch: 'Pitch and coal on a stick.',
  pick1: 'A stone head tied to a handle. It breaks limestone, coal and ore, but wears out fast.',
  pick2: 'Digs faster and lasts longer. Hard enough for glowstone.',
  pick3: 'The only tool that breaks granite.',
  axe: 'A woodcutter with an axe fells a tree in half the time.',
  hammer: 'A builder with a good hammer works half again as fast.',
  scythe: 'Cuts a wheat field in half the time.',
  barrow: 'A carrier with a barrow moves eight things at once.',
  lens: 'Ground from the clearest glass. The eye of the Old Lantern.',
};

/** @type {Goods} */
export const HEAVY = { log: 1, stone: 1, ore: 1, clay: 1, brick: 1, bloom: 1, sand: 1 };
/** @type {Goods} */
export const MEAL = { bread: 1, berry: 0.5 };

// How long each pick lasts; the index is what it can break, see materials.js
/** @type {{ n: string, uses: number }[]} */
export const PICK = [
  { n: 'bare hands', uses: 0 },
  { n: 'stone pick', uses: 170 },
  { n: 'iron pick', uses: 420 },
  { n: 'steel pick', uses: 1000 },
];

/** @type {Goods} */
export const ENOUGH = {
  log: 30,
  plank: 40,
  berry: 16,
  grain: 24,
  flour: 16,
  bread: 20,
  glow: 20,
  stone: 40,
  clay: 20,
  sand: 20,
  coal: 24,
  ore: 20,
}; // work rests once the hearth is this full

/* ---------- the river barge ---------- */
/** @type {Goods} */
export const PRICE = {
  log: 2,
  firewood: 1,
  plank: 2,
  stone: 1,
  clay: 1,
  sand: 1,
  coal: 3,
  ore: 3,
  lime: 3,
  mortar: 3,
  brick: 3,
  glass: 7,
  bloom: 8,
  iron: 8,
  steel: 18,
  berry: 2,
  grain: 2,
  flour: 3,
  bread: 4,
  ladder: 2,
  torch: 2,
  pick1: 5,
  pick2: 18,
  pick3: 45,
  axe: 5,
  hammer: 13,
  scythe: 13,
  barrow: 17,
  glow: 14,
};
