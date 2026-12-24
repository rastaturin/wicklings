import { NAMES, RANKS, RANK_XP, TRADES } from '../data/people.js';
import { hash } from '../util/math.js';
import { topOf } from '../world/grid.js';
import { ix } from '../world/map.js';
import { emit } from './events.js';
import { state } from './state.js';

/** @type {(f: Folk, t: string) => number} */
export const rank = (f, t) => {
  let k = 0;
  while (k < 4 && (f.skill[t] || 0) >= RANK_XP[k + 1]) k++;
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
    used = new Set(state.folk.map((f) => f.name));
  const f = {
    id: state.uid++,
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
    n: 0,
    pick: null,
    axe: 0,
    barrow: false,
    wait: 0,
    love: 0,
    moving: 0,
    p: 0,
    over: 0,
    food: 0.7 + hash(n * 2.2) * 0.3,
    rest: 0.6 + hash(n * 5.2) * 0.4,
    skill: {},
    hammer: 0,
    scythe: 0,
    inside: null,
    next: null,
  };
  state.folk.push(f);
  return f;
}

/**
 * @param {Folk} f
 * @param {string} t
 * @param {number} n
 */
export function learn(f, t, n) {
  const a = rank(f, t);
  f.skill[t] = (f.skill[t] || 0) + n;
  const b = rank(f, t);
  if (b > a && b > 1)
    emit(
      'say',
      `${f.name} is now ${b === 3 ? 'an' : 'a'} ${RANKS[b].toLowerCase()} hand at ${TRADES[t].toLowerCase()}`,
    );
}

/** @type {(f: Folk) => number} */
export const pace = (f) => (f.food < 0.08 ? 0.65 : 1) * (f.rest < 0.08 ? 0.7 : 1) * (f.dim ? 0.75 : 1);
