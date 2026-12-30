import { NAMES, RANKS, RANK_XP, TRADES } from '../data/people.js';
import { hash } from '../util/math.js';
import { topOf } from '../world/grid.js';
import { ix } from '../world/map.js';
import { emit } from './events.js';
import { state } from './state.js';

/** @type {(f: Folk, t: string) => number} */
export const rank = (person, t) => {
  let k = 0;
  while (k < 4 && (person.skill[t] || 0) >= RANK_XP[k + 1]) k++;
  return k;
};

/**
 * @param {number} c
 * @param {number} r
 * @param {string} [name]
 * @returns {Folk}
 */
export function addFolk(c, r, name) {
  const n = state.folk.length,
    used = new Set(state.folk.map((person) => person.name));
  const f = {
    id: state.nextId++,
    name: name || NAMES.find((x) => !used.has(x)) || 'Settler ' + n,
    look: n,
    seed: hash(n * 7.7 + 3),
    c,
    r,
    x: c + 0.5,
    z: r + 0.5,
    y: topOf(ix(c, r)),
    yaw: hash(n) * 6,
    role: 'any',
    job: null,
    pin: false,
    shy: null,
    task: null,
    carry: null,
    carryCount: 0,
    pick: null,
    axe: 0,
    barrow: false,
    wait: 0,
    love: 0,
    moving: 0,
    stepProgress: 0,
    food: 0.7 + hash(n * 2.2) * 0.3,
    skill: {},
    hammer: 0,
    scythe: 0,
    next: null,
  };
  state.folk.push(f);
  return f;
}

/**
 * The player taps somebody, and they are glad of it
 * @param {Folk} person
 */
export function greet(person) {
  person.love = 1.6;
}

/**
 * @param {Folk} person
 * @param {string} t
 * @param {number} n
 */
export function learn(person, t, n) {
  const a = rank(person, t);
  person.skill[t] = (person.skill[t] || 0) + n;
  const b = rank(person, t);
  if (b > a && b > 1)
    emit(
      'say',
      `${person.name} is now ${b === 3 ? 'an' : 'a'} ${RANKS[b].toLowerCase()} hand at ${TRADES[t].toLowerCase()}`,
    );
}

/** @type {(f: Folk) => number} */
export const pace = (person) => (person.food < 0.08 ? 0.65 : 1) * (state.realm.lore.boots ? 1.25 : 1);

/**
 * How fast somebody works at a trade: hungry is slower, practice is faster
 * @type {(person: Folk, trade: string) => number}
 */
export const speedAt = (person, trade) =>
  (person.food < 0.08 ? 0.65 : 1) *
  (1 + rank(person, trade) * 0.12) *
  (state.realm.lore[trade] ? 1.35 : 1) *
  (state.age < state.world.song ? 1.33 : 1);
