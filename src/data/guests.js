// People who come over the mountains with a question. Each wants an answer, and none is in a hurry.

const NO = { name: 'Not today', text: 'They rest by the fire, and go on.' };

/** What a pedlar may offer
 * @type {FindChoice[]} */
export const DEALS = [
  { name: 'Planks for iron', text: '', cost: { plank: 8 }, gives: { iron: 2 } },
  { name: 'Berries for nails', text: '', cost: { berry: 8 }, gives: { nails: 10 } },
  { name: 'Stone for glass', text: '', cost: { stone: 10 }, gives: { glass: 2 } },
  { name: 'Bricks for a gear', text: '', cost: { brick: 8 }, gives: { gear: 1 } },
  { name: 'Logs for bricks', text: '', cost: { log: 10 }, gives: { brick: 8 } },
  { name: 'Bread for steel', text: '', cost: { bread: 10 }, gives: { steel: 1 } },
];

/** @type {Record<string, Guest>} */
export const GUESTS = {
  family: {
    name: 'A family on the road',
    text: '“Our valley has flooded. We can work, and we eat little.”',
    options: [
      { name: 'Take them in', text: 'Two people more, and two more to feed.', folk: 2, trade: 'farming' },
      {
        name: 'Help them on their way',
        text: 'They thank you with what they carry.',
        cost: { berry: 6 },
        gives: { nails: 8, glass: 1 },
        coins: 10,
      },
    ],
  },
  pedlar: {
    name: 'A pedlar',
    text: '“One trade, my friends. My pack holds no more, and neither do my knees.”',
    options: [NO], // and two of DEALS
  },
  miner: {
    name: 'An old miner',
    text: '“I dug across your river when I was young. My memory is good for one more map. Which shall it be?”',
    options: [
      { name: 'Where is the iron?', text: 'The fog lifts around iron ore.', shows: 'ore' },
      { name: 'Where do the crystals grow?', text: 'The fog lifts around the hollow.', shows: 'glow' },
    ],
  },
  bard: {
    name: 'A singer',
    text: '“A supper for a song. Or shall I tell you which roads are still sound?”',
    options: [
      { name: 'A song', text: 'Everybody works a third faster for a day.', cost: { berry: 6 }, boost: true },
      { name: 'The roads', text: 'The next road takes half the materials.', cost: { berry: 6 }, half: true },
      NO,
    ],
  },
  mason: {
    name: 'A bridge builder',
    text: '“My bridge is short of planks, two valleys from here. I pay well, but I pay when it stands.”',
    options: [
      {
        name: 'Lend the planks',
        text: 'They promise to come back with steel and an iron beam.',
        cost: { plank: 10 },
        later: { steel: 1, beam: 1 },
      },
      {
        name: 'Hire them',
        text: 'The bridge can wait. An expert at building stays here.',
        pays: 25,
        folk: 1,
        trade: 'building',
      },
      NO,
    ],
  },
  carter: {
    name: 'A carter with a broken wheel',
    text: '“Wood for a wheel, that is all I need. Or take the whole load off me, I am tired of it.”',
    options: [
      {
        name: 'Mend the wheel',
        text: 'They leave you two gears.',
        cost: { log: 6, plank: 4 },
        gives: { gear: 2 },
      },
      {
        name: 'Buy the load',
        text: 'Tiles, pipes and furniture.',
        pays: 20,
        gives: { tile: 8, pipe: 4, furniture: 2 },
      },
      NO,
    ],
  },
  friend: {
    name: 'A messenger from your friends',
    text: '“The storehouse has burned down. We can bring you nothing more unless it stands again. Will you help?”',
    options: [
      {
        name: 'Send wood for a bigger one',
        text: 'Every delivery from your friends grows by half.',
        cost: { plank: 12, log: 6 },
        more: true,
      },
      {
        name: 'Send food',
        text: 'They build it alone, and pay you back in coins.',
        cost: { berry: 8 },
        coins: 30,
      },
      NO,
    ],
  },
};
