// What a valley may lack. Everything that is made from it has to come from another valley.

/** @type {Record<string, { without: string, goods: string[], text: string }>} */
export const LACKS = {
  clay: { without: 'clay', goods: ['clay'], text: 'No bricks, tiles or pipes of its own.' },
  stone: { without: 'limestone', goods: ['stone'], text: 'No lime, mortar or glass of its own.' },
  ore: { without: 'iron ore', goods: ['ore'], text: 'No iron, nails, gears or steel of its own.' },
  wood: { without: 'trees', goods: ['log'], text: 'No logs or planks of its own.' },
  food: {
    without: 'good soil',
    goods: ['berry', 'grain'],
    text: 'Nothing grows. All food comes from elsewhere.',
  },
};

export const VALLEY_NAMES = [
  'Hearthvale', 'Farholm', 'Windrest', 'Coldbrook', 'Amberfield', 'Highwater', 'Thornwick', 'Silverdale', 'Lastlight',
]; // prettier-ignore

/** What people want once a village is this big. Until they have it, nobody else moves in.
 * @type {{ from: number, good: string }[]} */
export const WANTS = [
  { from: 8, good: 'furniture' },
  { from: 11, good: 'glass' },
  { from: 14, good: 'tile' },
  { from: 18, good: 'copper' },
];
