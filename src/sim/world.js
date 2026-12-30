// The lands beyond the mountains: roads that the village rebuilds, and what it agrees on with the people there
import { GOODS } from '../data/goods.js';
import { LACKS } from '../data/valleys.js';
import { LINKS, PLACES, ROADS, SPOTS } from '../data/world.js';
import { hash } from '../util/math.js';
import { distancesFrom } from '../world/paths.js';
import { MAP_DEPTH, MAP_WIDTH, ix } from '../world/map.js';
import { addBuilding, fitsHere, placeBuilding, removeBuilding } from './buildings.js';
import { receive, strike } from './deals.js';
import { emit } from './events.js';
import { shipments } from './realm.js';
import { hearth, state } from './state.js';

const DELIVERY = 150; // seconds between two deliveries from friends
const HARDER = 0.25; // how much more each further valley asks for its roads

/** @returns {WorldState} */
export const freshWorld = () => ({
  places: {},
  supplied: {},
  guest: null,
  nextGuest: 75,
  met: [],
  deliverAt: DELIVERY,
  later: [],
  song: 0,
  half: false,
  more: 1,
});

/* ---------- the map ---------- */

/** @type {{ seed: number | null | undefined, at: number, places: Place[] }} */
let drawn = { seed: undefined, at: 0, places: [] };

/** Every place beyond the mountains of this valley. The seed of the valley decides which they are.
 * @returns {Place[]} */
export function places() {
  const { valley: seed } = state,
    { at } = state.realm;
  if (drawn.seed !== seed || drawn.at !== at) drawn = { seed, at, places: drawPlaces((seed ?? 1) % 9973) };
  return drawn.places;
}

/** @param {number} seed */
function drawPlaces(seed) {
  /** @type {Place[]} */
  const list = [];
  SPOTS.forEach((spots, ring) => {
    const pick = (/** @type {string[]} */ ids, /** @type {number} */ salt) =>
      ids
        .map((id, i) => ({ id, order: hash(seed * 0.731 + i * 5.17 + ring * 11.3 + salt) }))
        .sort((a, b) => a.order - b.order)
        .map(({ id }) => id);
    const ids = pick(Object.keys(PLACES[ring]), 0),
      roads = pick(Object.keys(ROADS[ring]), 77);
    spots.forEach(([x, y], i) => {
      const id = ids[i],
        road = ROADS[ring][+roads[i % roads.length]];
      const place = { ...PLACES[ring][id], id, ring, i, x, y, road };
      if (id === 'next') place.options = nextValleys(seed);
      list.push(place);
    });
  });
  return list;
}

/** Two valleys to choose from. The first ones lack one thing, later ones two or three.
 * @param {number} seed
 * @returns {FindChoice[]} */
function nextValleys(seed) {
  const { at, valleys } = state.realm,
    own = valleys[at]?.lacks || [],
    many = Math.min(3, 1 + (at >> 1)),
    kinds = Object.keys(LACKS)
      .map((kind, i) => ({ kind, order: hash(seed * 0.37 + i * 7.7) + (own.includes(kind) ? 1 : 0) }))
      .sort((a, b) => a.order - b.order)
      .map(({ kind }) => kind);
  return [0, 1].map((side) => {
    const found = kinds.filter((_, i) => i % 2 === side || i >= many * 2).slice(0, many);
    return {
      name: `A valley without ${found.map((kind) => LACKS[kind].without).join(' and ')}`,
      text: found.map((kind) => LACKS[kind].text).join(' '),
      found,
    };
  });
}

export const placeOf = (/** @type {string} */ id) => places().find((place) => place.id === id);
export const isOpen = (/** @type {string} */ id) => !!state.world.places[id];

/** Where a road could go on to from a place
 * @type {(place: Place) => Place[]} */
export const beyond = ({ ring, i }) =>
  LINKS[ring][i].map((n) => /** @type {Place} */ (places().find((p) => p.ring === ring + 1 && p.i === n)));

/** Whether the village knows of a place: the first ones, and those behind a place it has a road to
 * @type {(place: Place) => boolean} */
export const isKnown = (place) =>
  place.ring === 0 || places().some((from) => isOpen(from.id) && beyond(from).includes(place));

/** What it takes to rebuild the road to a place
 * @type {(place: Place) => Goods} */
export function roadNeed({ road }) {
  const { half } = state.world,
    share = (1 + HARDER * state.realm.at) * (half ? 0.5 : 1);
  return Object.fromEntries(Object.entries(road.need).map(([good, n]) => [good, Math.ceil(n * share)]));
}

/** A place that waits for the player to choose
 * @returns {Place | undefined} */
export const undecided = () => places().find(({ id }) => state.world.places[id]?.choice === null);

/** What friends bring with every delivery
 * @returns {{ place: Place, goods: Goods }[]} */
export const friends = () =>
  places().flatMap((place) => {
    const choice = state.world.places[place.id]?.choice,
      daily = typeof choice === 'number' && place.options[choice].daily;
    if (!daily) return [];
    const goods = Object.fromEntries(
      Object.entries(daily).map(([good, n]) => [good, Math.round(n * state.world.more)]),
    );
    return [{ place, goods }];
  });

/* ---------- the gate and the road works beside it ---------- */

export const gate = () => state.buildings.find((building) => building.type === 'gate');
export const roadWorks = () => state.buildings.find((building) => building.type === 'road');

/** Puts up the gate where the way out of the valley begins: as far west as people can walk */
export function raiseGate() {
  if (gate()) return;
  const ways = distancesFrom(hearth().c, hearth().r);
  for (let c = 24; c < MAP_WIDTH / 2; c++)
    for (let k = 0; k < 40; k++) {
      const r = 76 + (k % 2 ? -1 : 1) * Math.ceil(k / 2);
      if (r >= MAP_DEPTH - 20 || ways[ix(c, r)] < 0 || fitsHere('gate', c, r) || !spotForRoad(c, r)) continue;
      addBuilding('gate', c, r, true);
      return;
    }
  const { c, r } = hearth();
  addBuilding('gate', c - 9, r, true); // no better place: the player has built everywhere
}

/** @type {(c: number, r: number) => Cell | null} */
function spotForRoad(c, r) {
  const ways = distancesFrom(hearth().c, hearth().r);
  for (let far = 4; far < 12; far++)
    for (const [a, b] of [
      [1, 0],
      [1, 1],
      [1, -1],
      [0, 1],
      [0, -1],
      [-1, 0],
    ]) {
      // prettier-ignore
      const spot = { c: c + a * far, r: r + b * far };
      if (ways[ix(spot.c, spot.r)] >= 0 && !fitsHere('road', spot.c, spot.r)) return spot;
    }
  return null;
}

/**
 * Begins to rebuild the road to a place. The materials are gathered at the gate, as for any building.
 * @param {string} id
 * @returns {Building | null} null when there is no room, or another road is under way
 */
export function rebuildRoad(id) {
  const place = placeOf(id),
    from = gate();
  if (!place || !from || roadWorks() || isOpen(id)) return null;
  const spot = spotForRoad(from.c, from.r);
  if (!spot) return null;
  const site = placeBuilding('road', spot);
  site.need = roadNeed(place);
  site.place = id;
  state.world.half = false;
  return site;
}

/** Called when the last stone lies
 * @param {Building} site */
export function openRoad(site) {
  const place = placeOf(site.place || '');
  removeBuilding(site);
  if (!place) return;
  state.world.places[place.id] = { choice: null };
  emit('sound', 'win');
  emit('road', place);
}

/**
 * What the village agrees on with the people of a place. It is for good.
 * @param {string} id
 * @param {number} choice
 * @returns {boolean}
 */
export function settlePlace(id, choice) {
  const place = placeOf(id),
    open = state.world.places[id];
  if (!place || !open || open.choice !== null) return false;
  const option = place.options[choice];
  if (!strike(option)) return false;
  open.choice = choice;
  if (option.daily) receive(option.daily);
  if (option.found) emit('found', option.found);
  return true;
}

/* ---------- as time goes by ---------- */

export function updateWorldBeyond() {
  const { world, age } = state;
  if (age >= world.deliverAt) {
    world.deliverAt = age + DELIVERY;
    for (const { goods } of friends()) receive(goods);
    for (const { good, n } of shipments()) receive({ [good]: n });
    if (shipments().length)
      emit(
        'say',
        `Wagons came. ${shipments()
          .map(({ from, good, n }) => `${from} sent ${n} ${GOODS[good].toLowerCase()}`)
          .join(', ')}`,
      );
    else if (friends().length) emit('say', 'A wagon came from your friends beyond the mountains');
  }
  for (const promise of world.later.filter(({ at }) => at <= age)) {
    world.later.splice(world.later.indexOf(promise), 1);
    receive(promise.gives);
    emit('say', 'The bridge builder kept their word: steel and an iron beam');
    emit('sound', 'win');
  }
}
