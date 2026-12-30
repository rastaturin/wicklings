// Guests: one at a time somebody comes through the gate, sits down by the fire, and waits for an answer
import { DEALS, GUESTS } from '../data/guests.js';
import { SITES } from '../world/shape.js';
import { nearestStandable } from '../world/paths.js';
import { strike } from './deals.js';
import { emit } from './events.js';
import { addFolk } from './folk.js';
import { canReach, distance } from './geometry.js';
import { campfire } from './needs.js';
import { random } from './random.js';
import { hasSeen } from './scouting.js';
import { hearth, state } from './state.js';
import { takeStep } from './steps/index.js';
import { friends, gate, roadWorks } from './world.js';

const BETWEEN = [110, 190]; // seconds from one guest to the next

/** When a guest may come at all
 * @type {Record<string, () => boolean>} */
const WHEN = {
  miner: () => SITES.ore.length > 0 && !hasSeen('ore') && !hasSeen('glow'),
  friend: () => friends().length > 0,
  bard: () => !roadWorks(),
};

/** Everybody to be drawn: the village and its guest */
export const everybody = () => (state.guest ? [...state.folk, state.guest] : state.folk);

/** What the guest offers
 * @returns {Guest | null} */
export function guestOffer() {
  const { guest } = state.world;
  if (!guest) return null;
  const spec = GUESTS[guest.kind];
  if (guest.kind !== 'pedlar') return spec;
  const other = (guest.n + 1 + (guest.n % (DEALS.length - 1))) % DEALS.length;
  return { ...spec, options: [DEALS[guest.n % DEALS.length], DEALS[other], ...spec.options] };
}

/**
 * @param {number} choice
 * @returns {boolean}
 */
export function answerGuest(choice) {
  const { guest } = state.world,
    offer = guestOffer();
  if (!guest || !offer || guest.leaving || !strike(offer.options[choice])) return false;
  guest.leaving = true;
  if (state.guest) state.guest.task = null;
  if (offer.options[choice].folk && state.guest) state.guest = state.world.guest = null; // they are one of those who stay
  state.world.nextGuest = state.age + BETWEEN[0] + random() * (BETWEEN[1] - BETWEEN[0]);
  return true;
}

/** Sometimes somebody comes */
export function inviteGuest() {
  const { world, age } = state,
    door = gate();
  if (world.guest || age < world.nextGuest || !door) return;
  let kinds = Object.keys(GUESTS).filter((kind) => WHEN[kind]?.() ?? true);
  const fresh = kinds.filter((kind) => !world.met.includes(kind));
  if (fresh.length) kinds = fresh;
  const kind = kinds[Math.floor(random() * kinds.length)];
  world.met = [...(fresh.length ? world.met : []), kind];
  world.guest = { kind, n: Math.floor(random() * 1000), here: false, leaving: false };
  bringGuest(door);
}

/** Gives the guest a body. After a game was loaded they sit by the fire at once.
 * @param {Cell} at */
export function bringGuest(at) {
  const spot = nearestStandable(at.c, at.r + 1, 3) || at,
    person = addFolk(spot.c, spot.r);
  state.folk.pop();
  person.look = 5 + ((state.world.guest?.n || 0) % 19);
  person.hat = null;
  state.guest = person;
}

export const guestSeat = () => {
  const { x, z } = campfire();
  return nearestStandable(x - 2.6, z + 1.6, 2) || hearth();
};

/** @param {number} dt */
export function updateGuest(dt) {
  const { guest: person } = state,
    { guest } = state.world;
  if (!person || !guest) return;
  person.food = 1;
  person.moving = 0;
  person.love = Math.max(0, person.love - dt);
  if (person.task) return takeStep(person, person.task, dt);
  const goal = guest.leaving ? gate() : guestSeat(),
    there = !goal || distance(person, goal) < 2 || !canReach(person, goal);
  if (!there) {
    person.task = {
      refs: [],
      says: guest.leaving ? 'Going on' : 'Coming to the fire',
      steps: [{ go: goal }],
    };
    return;
  }
  if (guest.leaving) {
    state.guest = state.world.guest = null;
    return;
  }
  if (!guest.here) {
    guest.here = true;
    emit('say', `${GUESTS[guest.kind].name} is at your fire`);
    emit('sound', 'done');
  }
  const { x, z } = campfire();
  person.task = {
    idle: true,
    refs: [],
    says: 'Waiting for an answer',
    steps: [{ work: 2.5, act: 'sit', at: { x, z } }],
  };
}
