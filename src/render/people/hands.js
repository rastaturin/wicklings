import { HEAVY } from '../../data/goods.js';
import { ease, lerp } from '../../util/math.js';
import { isSitting } from './posture.js';

// Where the hands are and what they hold. Points are in the person's own frame: [to the left, up, forward],
// in metres for a person of average height.

export const isLoaded = ({ carry, barrow }) => carry && !barrow;

/** Goods that go on the shoulder */
export const onShoulder = (person) =>
  isLoaded(person) && (HEAVY[person.carry] || person.carry === 'plank' || person.carry === 'ladder');

/**
 * @param {any} person
 * @param {any} body
 * @param {number} stride where they are in their stride, as an angle
 * @param {number} swing how far up the tool is, 0 to 1
 * @param {{ low: number, lean: number }} posture
 * @returns {{ left: number[], right: number[], tool?: string, along?: number[] }} along is where the head of the tool points
 */
export function handsOf(person, body, stride, swing, posture) {
  const { act } = person;
  const atRest = {
    left: hanging(body, 1, stride, posture),
    right: hanging(body, -1, stride, posture),
  };
  if (person.climb) return { left: onLadder(0.2, body.y, 0.5), right: onLadder(-0.2, body.y, 0) };
  const working = HANDS[act]?.(body.act, swing, person);
  if (working) return working;
  if (isSitting(person, body)) return { left: [0.13, 0.62, 0.3], right: [-0.13, 0.62, 0.34] };
  if (person.barrow && person.moving) return { left: [0.25, 0.74, 0.34], right: [-0.25, 0.74, 0.34] };
  if (onShoulder(person)) return { ...atRest, right: [-0.2, 1.42, 0.14] };
  if (isLoaded(person)) return { left: [0.17, 1, 0.32], right: [-0.17, 1, 0.32] };
  return atRest;
}

/** An arm that swings against the leg on its side */
function hanging(body, side, stride, { low, lean }) {
  const angle = -side * Math.cos(stride) * 0.5 * body.v;
  return [
    side * (body.b.shoulder + 0.06 + (1 - body.v) * 0.01),
    0.86 - 0.1 * low + Math.abs(angle) * 0.09,
    Math.sin(angle) * 0.5 + 0.02 + lean * 0.3,
  ];
}

/** A hand that holds a rung, then reaches for a higher one */
function onLadder(x, height, offset) {
  const t = (((height / 0.64 + offset) % 1) + 1) % 1,
    y = t < 0.6 ? lerp(1.75, 1.3, t / 0.6) : lerp(1.3, 1.75, ease((t - 0.6) / 0.4));
  return [x, y, 0.32];
}

/** Both hands on a long handle that comes down from over the shoulder */
function twoHanded(tool, swing) {
  const y = lerp(0.72, 1.62, swing),
    z = lerp(0.52, 0.02, swing),
    angle = lerp(1.75, -0.7, swing),
    along = [0, Math.cos(angle), Math.sin(angle)];
  return { left: [0.05, y - along[1] * 0.22, z - along[2] * 0.22], right: [-0.04, y, z], tool, along };
}

/** The hands for each kind of work, by the time spent on it and the swing of the tool */
const HANDS = {
  chop: (time, swing) => twoHanded('axe', swing),
  dig: (time, swing, { pick }) => twoHanded('pick' + (pick ? pick.t : 1), swing),
  hammer(time, swing) {
    const angle = lerp(1.5, -0.2, swing);
    return {
      left: [0.14, 0.86, 0.4],
      right: [-0.16, lerp(0.86, 1.36, swing), lerp(0.42, 0.2, swing)],
      tool: 'hammer',
      along: [0, Math.cos(angle), Math.sin(angle)],
    };
  },
  reap(time) {
    const s = Math.sin(time * 2.4) * 0.3;
    return {
      left: [0.14 + s, 1, 0.3],
      right: [-0.12 + s, 0.82, 0.42],
      tool: 'scythe',
      along: [0.25 + s, -0.45, 0.8],
    };
  },
  tend(time) {
    const k = time * 2.1;
    return {
      left: [0.12 + Math.sin(k) * 0.05, 0.3 + Math.max(0, Math.cos(k)) * 0.12, 0.42],
      right: [-0.12 - Math.sin(k) * 0.05, 0.3 + Math.max(0, -Math.cos(k)) * 0.12, 0.46],
    };
  },
  eat(time) {
    const k = ease(0.5 + 0.5 * Math.sin(time * 3.2));
    return { left: [0.1, 1.05, 0.26], right: [-0.06, lerp(1.12, 1.44, k), lerp(0.28, 0.16, k)] };
  },
  cheer: (time) => ({
    left: [0.28, 1.95 + Math.sin(time * 7) * 0.06, 0.08],
    right: [-0.28, 1.92 + Math.sin(time * 7 + 1) * 0.06, 0.08],
  }),
};
