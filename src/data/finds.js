// What lies hidden in a valley. Each find is settled once, in one of two ways, and the other is lost.

/** @type {Record<string, BuildingType>} */
export const FIND_TYPES = {
  ruin: {
    name: 'Ruined windmill',
    w: 5,
    d: 5,
    text: 'The sails are gone, but the millstone lies where it fell and the gears are sound.',
  },
  camp: {
    name: 'Traveller’s camp',
    w: 4,
    d: 3,
    text: 'Somebody lives here alone, with good tools and steady hands.',
  },
  wreck: {
    name: 'Stranded barge',
    w: 5,
    d: 4,
    text: 'The river left it on the bank years ago, with its hold still shut.',
  },
  stones: {
    name: 'Old stone ring',
    w: 5,
    d: 5,
    text: 'The stones hum a little. Something shines in the earth between them, and lines are cut into the tallest.',
  },
  orchard: {
    name: 'Wild orchard',
    w: 6,
    d: 5,
    text: 'Fruit bushes gone wild, between old trees thick enough for beams.',
  },
  shaft: {
    name: 'Collapsed mine',
    w: 7,
    d: 6,
    text: 'Rusty water runs out of the entrance. The iron went on when the miners left.',
  },
  bell: {
    name: 'Sunken bell',
    w: 3,
    d: 3,
    text: 'A great bell from a village nobody remembers, half in the ground.',
  },
};

/**
 * The two ways to settle each find. `gives` goes to the hearth; what else happens is in sim/finds.js.
 * @type {Record<string, FindChoice[]>}
 */
export const CHOICES = {
  ruin: [
    { name: 'Repair it', text: 'A windmill that works, without a single gear or nail.', cost: { plank: 6 } },
    {
      name: 'Take it apart',
      text: 'Its gears and iron come to the hearth.',
      gives: { gear: 4, iron: 3, nails: 6 },
    },
  ],
  camp: [
    { name: 'Ask them to stay', text: 'An expert joins the village.' },
    { name: 'Ask them to teach', text: 'They move on, and everybody is skilled at their trade.' },
  ],
  wreck: [
    { name: 'Break it up', text: 'Good ship’s timber.', gives: { plank: 14, nails: 10 } },
    {
      name: 'Open the hold',
      text: 'The hull falls to pieces, but the cargo is copper.',
      gives: { copper: 3 },
      coins: 30,
    },
  ],
  stones: [
    {
      name: 'Dig between them',
      text: 'The glowing stones come home. The ring falls.',
      gives: { glow: 3 },
      coins: 20,
    },
    { name: 'Read the lines', text: 'They are a map. The fog lifts far around.' },
  ],
  orchard: [
    { name: 'Tend the bushes', text: 'A berry garden that grows here from now on.' },
    { name: 'Fell the old trees', text: 'A great deal of wood at once.', gives: { log: 18, berry: 10 } },
  ],
  shaft: [
    { name: 'Clear the entrance', text: 'A quarry with a deep vein of iron ore.', cost: { plank: 6 } },
    { name: 'Take the supports', text: 'It falls in for good.', gives: { beam: 2, steel: 1, iron: 2 } },
  ],
  bell: [
    { name: 'Dig it out whole', text: 'A bell for a tower of your own.', gives: { bell: 1 } },
    { name: 'Cut it up', text: 'Good copper, enough for the great lens and more.', gives: { copper: 5 } },
  ],
};
