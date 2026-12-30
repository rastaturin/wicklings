import { BUILDINGS, openAir } from '../data/buildings.js';
import { canStand } from '../world/grid.js';
import { isSupplied } from './buildings.js';
import { puff } from './effects.js';
import { emit } from './events.js';
import { settleFind } from './finds.js';
import { canReach } from './geometry.js';
import { hearth, state } from './state.js';
import { add, available } from './stock.js';
import { fetchPick, takeGear, tierOf } from './tools.js';
import { tierNeed, trailLacks, trailTip } from './trails.js';

const CREW = 2; // the most people at one site
const HAMMER_LASTS = 8; // buildings

/**
 * Finds something to open, dig or build
 * @param {Folk} person
 * @returns {boolean}
 */
export const findLabour = (person) =>
  openChest(person) || settleFind(person) || makeTrail(person) || build(person);

/** @type {(person: Folk) => boolean} */
function openChest(person) {
  const chest = state.buildings.find((b) => b.type === 'chest' && !b.done && !b.crew && canReach(person, b));
  if (!chest) return false;
  chest.crew = 1;
  person.task = {
    refs: [chest],
    says: 'Opening a buried chest!',
    undo() {
      chest.crew = 0;
    },
    steps: [{ go: chest }, { work: 2.5, act: 'hammer' }, { do: () => emptyChest(chest) }],
  };
  return true;
}

/**
 * @param {Building} chest
 */
function emptyChest(chest) {
  const store = hearth().stock;
  add(store, 'iron', 2);
  add(store, 'glass', 2);
  add(store, 'bread', 6);
  state.coins += 20;
  puff(chest.x, chest.y + 0.6, chest.z, 24, '#d9b45a');
  emit('say', 'The buried chest held 2 iron, 2 glass, 6 loaves and 20 coins');
  emit('sound', 'win');
  state.buildings = state.buildings.filter((building) => building !== chest);
}

/** @type {(person: Folk) => boolean} */
function makeTrail(person) {
  for (const trail of state.trails) {
    if (trail.crew >= CREW || trailLacks(trail, person) || !canReach(person, trailTip(trail))) continue;
    const leave = () => {
      trail.crew--;
    };
    trail.crew++;
    if (tierNeed(trail) > tierOf(person)) {
      if (fetchPick(person, tierNeed(trail), leave)) return true;
      leave();
      continue;
    }
    person.task = { refs: [trail], says: 'Making a trail', undo: leave, steps: [{ trail }] };
    return true;
  }
  return false;
}

/** @type {(person: Folk) => boolean} */
function build(person) {
  const site = state.buildings.find(
    (b) => !b.done && b.type !== 'chest' && b.crew < CREW && isSupplied(b) && canReach(person, b),
  );
  if (!site) return false;
  if (person.hammer <= 0 && available(hearth(), 'hammer') > 0 && takeGear(person, 'hammer', HAMMER_LASTS))
    return true;
  site.crew++;
  person.task = {
    refs: [site],
    says: 'Building the ' + BUILDINGS[site.type].name.toLowerCase(),
    undo() {
      site.crew--;
    },
    steps: [{ go: spotBeside(site, person) }, { site }],
  };
  return true;
}

/**
 * Where to stand while building
 * @param {Building} site
 * @param {Folk} person
 * @returns {Cell}
 */
function spotBeside(site, person) {
  if (openAir[site.type]) return site;
  const { c, r } = site,
    side = (site.w >> 1) + 1,
    spots = [
      { c: c - side, r: r - 1 },
      { c: c + side, r: r - 2 },
      { c: c + 1, r },
      { c: c - 1, r },
    ].filter((spot) => canStand(spot.c, spot.r) && canReach(person, spot));
  return spots.length ? spots[(site.crew + site.id) % spots.length] : site;
}
