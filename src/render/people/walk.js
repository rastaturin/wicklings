import * as THREE from 'three';
import { clamp, ease, hash, lerp, wrap } from '../../util/math.js';
import { footAt } from '../../world/grid.js';
import { mats } from '../materials.js';
import { body } from './body.js';

/* ---------- walking ---------- */
export const STRIDE = 1.46;
const STANCE = 0.6;
const REACH = (STRIDE * STANCE) / 2;

export const NODES = [
  'torso',
  'skirt',
  'head',
  'armL',
  'armR',
  'foreL',
  'foreR',
  'thighL',
  'thighR',
  'shinL',
  'shinR',
  'footL',
  'footR',
  'hat',
  'held',
  'kit',
];

/**
 * Gives somebody a body: its meshes, and where they and the feet are
 * @param {any} f
 */
export function embody(f) {
  const b = body(f.look),
    g = new THREE.Group(),
    m = {};
  for (const k of NODES) {
    const q = (m[k] = new THREE.Mesh(
      b[k.replace(/[LR]$/, '')] || b.torso,
      k === 'held' || k === 'kit' ? mats.goods : mats.skin,
    ));
    q.matrixAutoUpdate = false;
    q.castShadow = true;
    q.receiveShadow = true;
    q.frustumCulled = false;
    g.add(q);
  }
  m.hat.visible = m.held.visible = m.kit.visible = false;
  return {
    b,
    g,
    m,
    x: f.x,
    y: f.y,
    z: f.z,
    yaw: f.yaw || 0,
    dist: hash(f.look) * 3,
    v: 0,
    act: f.seed * 9,
    feet: [0, 1].map((i) => ({ i, down: true, x: 0, y: 0, z: 0, set: false, u: 0, pitch: 0, lift: 0 })),
    pose: 0,
  };
}

/**
 * Moves the body after the person, and lets the feet follow the body. Says whether there is anything to draw.
 * @param {any} person
 * @param {any} body
 * @param {number} dt
 */
export function moveBody(person, body, dt) {
  const asleep = person.inside && person.inside.done;
  if (asleep || Math.hypot(person.x - body.x, person.z - body.z) > 2.5) {
    // out of sight, or too far to walk: start again from there
    body.x = person.x;
    body.y = person.y;
    body.z = person.z;
    liftFeet(body);
    if (asleep) return false;
  }
  const { speed, moved, heading } = follow(person, body, dt);
  turnBody(person, body, heading, speed, dt);
  if (person.climb) {
    liftFeet(body);
    return true;
  }
  const walking = speed > 0.35;
  if (walking) body.dist += moved;
  for (const foot of body.feet) {
    const rest = restingPlace(person, body, foot);
    if (!foot.set) plant(body, foot, rest);
    if (walking) walkFoot(body, foot);
    else standFoot(body, foot, rest, dt);
  }
  return true;
}

/** The next frame that needs them sets the feet down anew */
function liftFeet(body) {
  for (const foot of body.feet) foot.set = false;
}

/** The body trails a little behind, which smooths the way from cell to cell */
function follow({ x, y, z, climb }, body, dt) {
  const near = 1 - Math.exp(-dt * (climb ? 16 : 7)),
    wasX = body.x,
    wasZ = body.z;
  body.x += (x - body.x) * near;
  body.z += (z - body.z) * near;
  body.y += (y - body.y) * (1 - Math.exp(-dt * (climb ? 30 : 11)));
  const dx = body.x - wasX,
    dz = body.z - wasZ,
    moved = Math.hypot(dx, dz),
    speed = dt > 0 ? moved / dt : 0;
  body.v += (Math.min(1, speed / 1.6) - body.v) * (1 - Math.exp(-dt * 12));
  return { speed, moved, heading: Math.atan2(dx, dz) };
}

/** Faces where they go, or what they work on, and leans into the turn */
function turnBody({ turn, climb }, body, heading, speed, dt) {
  const fast = speed > 0.5,
    want = fast && !climb ? heading : (turn ?? body.yaw),
    rest = wrap(want - body.yaw);
  body.yaw += rest * (1 - Math.exp(-dt * (fast ? 9 : 6)));
  body.lean = clamp(rest, -0.5, 0.5);
}

/* ---------- feet: planted in the world until they step ---------- */

/** How far each foot is ahead when standing at some work: [left, right] */
const STANCES = { chop: [0.2, -0.16], dig: [0.2, -0.16], reap: [0.14, -0.12], tend: [0.14, -0.12] };
const AT_EASE = [0.04, -0.035];

/** A point beside the body, so far to the side of this foot and so far ahead */
function beside({ x, z, yaw, b }, foot, wide, ahead) {
  const fx = Math.sin(yaw),
    fz = Math.cos(yaw),
    side = (foot.i ? -1 : 1) * (b.woman ? 0.075 : 0.09) * b.tall * wide;
  return { x: x + fz * side + fx * ahead, z: z - fx * side + fz * ahead };
}

const restingPlace = ({ act }, body, foot) => beside(body, foot, 1.25, (STANCES[act] || AT_EASE)[foot.i]);

function plant(body, foot, { x, z }) {
  Object.assign(foot, { set: true, down: true, x, z, y: footAt(x, z, body.y), pitch: 0, idle: 0 });
}

/** Remembers where a step starts from */
function lift(foot) {
  foot.ox = foot.x;
  foot.oy = foot.y;
  foot.oz = foot.z;
  foot.op = foot.pitch;
}

/** The stride goes with the distance walked, so a foot on the ground never slides */
function walkFoot(body, foot) {
  const step = STRIDE * body.b.tall,
    t = (((body.dist / step + foot.i * 0.5) % 1) + 1) % 1;
  foot.idle = 0;
  if (t < STANCE) standOn(body, foot, t / STANCE);
  else swingFoot(body, foot, (t - STANCE) / (1 - STANCE), step);
}

/** The part of a stride with the foot on the ground, from heel to toe */
function standOn(body, foot, part) {
  if (!foot.down) {
    foot.down = true;
    Object.assign(foot, beside(body, foot, 1, REACH * body.b.tall));
    foot.y = footAt(foot.x, foot.z, body.y);
  }
  foot.lift = 0;
  foot.pitch = 0;
  if (part < 0.14) foot.pitch = -0.32 * (1 - part / 0.14);
  if (part > 0.6) foot.pitch = ease((part - 0.6) / 0.4) * 0.72;
}

/** The part of a stride with the foot in the air, to where the body will be */
function swingFoot(body, foot, part, step) {
  if (foot.down) {
    foot.down = false;
    lift(foot);
  }
  const e = ease(part),
    left = (1 - part) * (1 - STANCE) * step,
    to = beside(body, foot, 1, REACH * body.b.tall + left);
  foot.x = lerp(foot.ox, to.x, e);
  foot.z = lerp(foot.oz, to.z, e);
  foot.y = Math.max(lerp(foot.oy, footAt(to.x, to.z, body.y), e), footAt(foot.x, foot.z, body.y) - 0.02);
  foot.lift = Math.sin(Math.PI * Math.min(1, part * 1.1)) * 0.1 * (1 - part * 0.35);
  foot.pitch = part < 0.45 ? lerp(0.72, 0.08, part / 0.45) : lerp(0.08, -0.32, (part - 0.45) / 0.55);
}

/** Standing: a foot left in the wrong place takes a small step, one foot at a time */
function standFoot(body, foot, rest, dt) {
  const off = Math.hypot(foot.x - rest.x, foot.z - rest.z);
  if (!foot.idle && off > (foot.down ? 0.1 : 0.01) && !body.feet[1 - foot.i].idle) {
    foot.idle = 0.001;
    lift(foot);
  }
  if (!foot.idle) {
    foot.down = true;
    foot.pitch *= 1 - Math.min(1, dt * 10);
    foot.lift = 0;
    return;
  }
  foot.idle = Math.min(1, foot.idle + dt / 0.26);
  const e = ease(foot.idle);
  foot.x = lerp(foot.ox, rest.x, e);
  foot.z = lerp(foot.oz, rest.z, e);
  foot.y = lerp(foot.oy, footAt(rest.x, rest.z, body.y), e);
  foot.lift = Math.sin(Math.PI * e) * 0.05;
  foot.pitch = lerp(foot.op, 0, e);
  if (foot.idle < 1) return;
  foot.idle = 0;
  foot.down = true;
  foot.lift = 0;
}
