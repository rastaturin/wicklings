// The lands beyond the mountains. Every game draws eleven of these places, and each has one thing to choose.

/** What stands in the way, by how far out a road leads. Further roads take better materials.
 * @type {{ name: string, need: Goods }[][]} */
export const ROADS = [
  [
    { name: 'A bridge has fallen into the gorge.', need: { log: 6, plank: 8 } },
    { name: 'The road has washed away.', need: { stone: 12, clay: 4 } },
    { name: 'The path ends at a rock face.', need: { ladder: 6, stone: 6 } },
  ],
  [
    { name: 'A long bridge has lost its planks.', need: { plank: 14, nails: 10 } },
    { name: 'The old tunnel is dark and has fallen in.', need: { torch: 6, brick: 8 } },
    { name: 'The road slides down the slope.', need: { brick: 8, mortar: 4 } },
    { name: 'The wagon road is deep in mud.', need: { stone: 16, nails: 6, plank: 6 } },
  ],
  [
    { name: 'The great bridge needs iron.', need: { beam: 2, plank: 12 } },
    { name: 'The hoist up the cliff has rusted through.', need: { gear: 3, steel: 1, ladder: 6 } },
    { name: 'Granite blocks the pass.', need: { steel: 2, torch: 8 } },
  ],
  [
    {
      name: 'The last pass. Nobody has crossed it for a hundred years.',
      need: { steel: 2, beam: 2, bread: 12 },
    },
  ],
];

/** Where the places lie on the map, ring by ring */
export const SPOTS = [
  [
    [225, 72],
    [205, 172],
    [230, 268],
  ],
  [
    [370, 48],
    [385, 128],
    [375, 210],
    [390, 290],
  ],
  [
    [540, 80],
    [552, 172],
    [538, 262],
  ],
  [[668, 168]],
];
export const VALLEY_SPOT = [70, 172];

/** Which places each one leads on to, by their number in the next ring */
export const LINKS = [
  [
    [0, 1],
    [1, 2],
    [2, 3],
  ],
  [[0], [0, 1], [1, 2], [2]],
  [[0], [0], [0]],
  [[]],
];

/**
 * The places that may lie in each ring. `clue` is what one sees from afar, `fame` what the place is good for.
 * @type {Record<string, WorldPlace>[]}
 */
export const PLACES = [
  {
    shepherds: {
      name: 'Highfold',
      clue: 'Sheep bells in the hills',
      fame: 'Food',
      text: 'Shepherds who waste nothing. They have fed forty people from one pot for years.',
      options: [
        { name: 'Learn to cook their way', text: 'Your folk eat a third less from now on.', lore: 'stew' },
        {
          name: 'Bring them into your village',
          text: 'Two of them move in with you.',
          folk: 2,
          trade: 'farming',
        },
      ],
    },
    foresters: {
      name: 'Oakhanger',
      clue: 'Axes ring in a great forest',
      fame: 'Wood',
      text: 'They have more timber than they can use, and they know every tree by name.',
      options: [
        { name: 'Agree on timber', text: 'They bring planks every day.', daily: { plank: 6 } },
        { name: 'Learn from them', text: 'Forestry goes a third faster for good.', lore: 'forestry' },
      ],
    },
    millers: {
      name: 'Threewheels',
      clue: 'Mill wheels turn in the haze',
      fame: 'Grain',
      text: 'Three mills on one stream, and wheat up to the sky.',
      options: [
        { name: 'Agree on flour', text: 'They bring flour every day.', daily: { flour: 6 } },
        { name: 'Learn from them', text: 'Farming goes a third faster for good.', lore: 'farming' },
      ],
    },
    fishers: {
      name: 'Stillwater',
      clue: 'Sails on a lake',
      fame: 'People',
      text: 'The lake is full of fish, and the village is full of children who want to see the world.',
      options: [
        {
          name: 'Take in the young ones',
          text: 'Two people move in, quick to learn.',
          folk: 2,
          trade: 'building',
        },
        { name: 'Agree on food', text: 'They bring food every day.', daily: { bread: 4 } },
      ],
    },
    potters: {
      name: 'Redbank',
      clue: 'Kiln smoke over red cliffs',
      fame: 'Bricks',
      text: 'Everything here is fired clay: the houses, the bridges, even the bells.',
      options: [
        { name: 'Agree on bricks', text: 'They bring bricks every day.', daily: { brick: 5 } },
        {
          name: 'Buy the old kiln load',
          text: 'A great heap of bricks and tiles, once.',
          gives: { brick: 24, tile: 12 },
        },
      ],
    },
  },
  {
    glassers: {
      name: 'Sandreach',
      clue: 'Light flashes over the dunes',
      fame: 'Glass',
      text: 'Glassblowers. Their windows are so clear that birds fly into them.',
      options: [
        { name: 'Agree on glass', text: 'They bring glass every day.', daily: { glass: 2 } },
        { name: 'Take their finest', text: 'Clear glass, once.', gives: { clear: 5 } },
      ],
    },
    miners: {
      name: 'Deepdelve',
      clue: 'Hammering under the mountain',
      fame: 'Mining',
      text: 'They have dug for so long that they have a word for every kind of dark.',
      options: [
        { name: 'Learn from them', text: 'Mining goes a third faster for good.', lore: 'mining' },
        { name: 'Agree on ore', text: 'They bring iron ore and coal every day.', daily: { ore: 4, coal: 4 } },
      ],
    },
    smiths: {
      name: 'Emberford',
      clue: 'A red glow every night',
      fame: 'Iron',
      text: 'A street of smithies along a stream. Nobody here has ever heard silence.',
      options: [
        { name: 'Agree on iron', text: 'They bring wrought iron every day.', daily: { iron: 2 } },
        {
          name: 'Take tools and steel',
          text: 'Steel, gears and nails, once.',
          gives: { steel: 3, gear: 4, nails: 16 },
        },
      ],
    },
    builders: {
      name: 'Scaffold Hill',
      clue: 'A tower that grows every year',
      fame: 'Building',
      text: 'They have been building the same tower for two hundred years, and they are not in a hurry.',
      options: [
        { name: 'Learn from them', text: 'Building goes a third faster for good.', lore: 'building' },
        {
          name: 'Take what they can spare',
          text: 'Mortar, bricks and furniture, once.',
          gives: { mortar: 12, brick: 16, furniture: 4 },
        },
      ],
    },
    walkers: {
      name: 'Longstride',
      clue: 'Lanterns moving in the night',
      fame: 'Roads',
      text: 'Carriers and messengers. They cross the mountains the way others cross a yard.',
      options: [
        { name: 'Learn their step', text: 'Everybody walks a quarter faster for good.', lore: 'boots' },
        { name: 'Ask some to stay', text: 'Two people move in.', folk: 2, trade: 'craft' },
      ],
    },
    masters: {
      name: 'Finehand',
      clue: 'A hundred small workshops',
      fame: 'Crafts',
      text: 'Clockmakers, joiners, spoon carvers. Everybody here makes one thing, and makes it well.',
      options: [
        { name: 'Learn from them', text: 'Crafts go a third faster for good.', lore: 'craft' },
        { name: 'Agree on gears', text: 'They bring a gear every day.', daily: { gear: 1 } },
      ],
    },
  },
  {
    copper: {
      name: 'Greenrock',
      clue: 'Green cliffs above the clouds',
      fame: 'Copper',
      text: 'The mountain itself is copper, green with rain.',
      options: [
        { name: 'Agree on copper', text: 'They bring copper every day.', daily: { copper: 1 } },
        { name: 'Load up once', text: 'As much as the wagon holds.', gives: { copper: 8 } },
      ],
    },
    crystal: {
      name: 'Glimmerdeep',
      clue: 'A mountain that shines from within',
      fame: 'Glowstone',
      text: 'Caves of living light. The people here have never owned a lamp.',
      options: [
        { name: 'Accept their gift', text: 'Glowstone for a lantern of your own.', gives: { glow: 6 } },
        { name: 'Agree on glowstone', text: 'They bring one every day.', daily: { glow: 1 } },
      ],
    },
    foundry: {
      name: 'Ironmouth',
      clue: 'Thunder on a clear day',
      fame: 'Iron beams',
      text: 'A hammer as big as a house falls all day long.',
      options: [
        { name: 'Agree on beams', text: 'They bring an iron beam every day.', daily: { beam: 1 } },
        {
          name: 'Take a bell and beams',
          text: 'Cast for a tower that was never built.',
          gives: { bell: 1, beam: 4 },
        },
      ],
    },
    scholars: {
      name: 'Quietwall',
      clue: 'One lit window on a peak',
      fame: 'Knowledge',
      text: 'A library in the snow. Every craft there is has a shelf here.',
      options: [
        { name: 'Send for the books', text: 'Everybody becomes skilled at every trade.', teach: true },
        {
          name: 'Ask for the lens',
          text: 'A great lens, ground long ago for a lantern like yours.',
          gives: { lens: 1 },
        },
      ],
    },
  },
  {
    next: {
      name: 'The next valley',
      clue: 'Empty land behind the last pass',
      fame: 'A new beginning',
      text: 'Another valley, green and silent. No smoke, no road, and on its cliff an old lantern, dark.',
      options: [
        {
          name: 'Move there',
          text: 'You start again in a new valley. Five of your folk come along with their skills, and all you have learned stays with you.',
          move: true,
        },
        {
          name: 'Stay where you are',
          text: 'Settlers pass through to the new valley. Three stay with you.',
          folk: 3,
          trade: 'craft',
        },
      ],
    },
  },
];

/** What the village can learn, in words
 * @type {Record<string, string>} */
export const LORE = {
  stew: 'Your folk eat a third less',
  boots: 'Everybody walks a quarter faster',
  forestry: 'Forestry goes a third faster',
  farming: 'Farming goes a third faster',
  mining: 'Mining goes a third faster',
  building: 'Building goes a third faster',
  craft: 'Crafts go a third faster',
};
