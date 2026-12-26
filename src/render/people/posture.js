import { ease, lerp } from '../../util/math.js';

// How somebody holds their body for what they do. All angles are in radians, all lengths in metres
// for a person of average height.

/** Blows per second */
const PACE = { chop: 0.62, dig: 0.72, hammer: 1.25 };

/** Slow lift, quick blow, short rest: 0 is down, 1 is up */
function blow(part) {
  if (part < 0.5) return ease(part / 0.5);
  return part < 0.63 ? 1 - ((part - 0.5) / 0.13) ** 2 : 0;
}

/**
 * Where somebody is in a swing of an axe, a pick or a hammer, 0 to 1. Counts the blows that land.
 * @returns {number}
 */
export function swingOf(person) {
  const { act, body } = person;
  if (!PACE[act]) return 0;
  const part = (body.act * PACE[act] + person.seed) % 1;
  if (body.v < 0.2) {
    if (part > 0.6 && !body.struck) {
      body.struck = true;
      person.strike = (person.strike || 0) + 1;
    }
    if (part < 0.5) body.struck = false;
  }
  return blow(part);
}

/**
 * lean: forward; twist: about the spine; low: how far the hips sink; back: how far they shift;
 * roll: from side to side; nod: of the head
 * @param {any} person
 * @param {number} stride where they are in their stride, as an angle
 * @param {number} swing from swingOf()
 */
export function postureOf(person, stride, swing) {
  const { act, body, carry, barrow, climb } = person,
    walk = body.v,
    posture = {
      lean: walk * (0.07 + (carry && !barrow ? 0.06 : 0) + (barrow ? 0.1 : 0)),
      twist: -Math.cos(stride) * 0.1 * walk,
      low: 0,
      back: 0,
      roll: Math.sin(stride) * 0.025 * walk,
      nod: 0,
    };
  if (act === 'cheer') posture.low = Math.abs(Math.sin(body.act * 5)) * -0.06;
  else if (walk < 0.3) Object.assign(posture, AT_WORK[act]?.(swing, body.act));
  if (isSitting(person)) Object.assign(posture, { lean: 0.12, low: 0.5, back: -0.12, nod: 0.15 });
  if (climb) posture.lean = 0.1;
  return posture;
}

export const isSitting = ({ act, body }) => act === 'sit' && body.v < 0.15;

const swinging = (swing) => ({
  lean: lerp(0.52, -0.1, swing),
  low: lerp(0.1, 0.02, swing),
  twist: lerp(0.1, -0.35, swing),
});

const AT_WORK = {
  chop: swinging,
  dig: swinging,
  hammer: (swing) => ({ lean: lerp(0.24, 0.1, swing), twist: lerp(0.05, -0.15, swing) }),
  tend: (swing, time) => ({ lean: 0.95 + Math.sin(time * 1.6) * 0.06, low: 0.12, back: -0.12 }),
  reap: (swing, time) => ({ lean: 0.42, twist: Math.sin(time * 2.4) * 0.5, low: 0.05 }),
};
