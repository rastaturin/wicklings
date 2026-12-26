import { TAU, clamp, ease, lerp } from '../../util/math.js';
import { footAt, landAt } from '../../world/grid.js';
import { goodGeo, showGood } from '../good-meshes.js';
import { M4, V3, _e, _q, _s } from '../three-helpers.js';
import { ANKLE, FORE, HIP, SHIN, SPINE, THIGH, UPPER } from './body.js';
import { _a, _x, _y, _z, bone, knee } from './bones.js';
import { barrowGeo, hatGeo, seatGeo, toolGeo } from './gear.js';
import { handsOf, onShoulder } from './hands.js';
import { isSitting, postureOf, swingOf } from './posture.js';
import { NODES, STRIDE } from './walk.js';

// Puts every part of a body where it belongs in this frame. walk.js has already placed the body and the feet;
// posture.js and hands.js say how somebody holds themselves for what they do.

const torso = new M4(); // where the torso is; what hangs on it starts from here
const hips = new V3();
const forward = new V3();
const hands = { left: new V3(), right: new V3() };

const _t = new M4();
const _shoulder = new V3();
const _elbow = new V3();
const _knee = new V3();
const _ankle = new V3();
const _pole = new V3(); // the way a knee or an elbow points

/**
 * @typedef {object} Frame What the parts of one body share in this frame
 * @property {any} person
 * @property {any} body
 * @property {any} m the meshes
 * @property {number} tall
 * @property {number} fx which way they face
 * @property {number} fz
 * @property {number} time
 * @property {boolean} sitting
 * @property {any} posture
 */

/**
 * @param {any} person
 * @param {any} body
 * @param {number} dt
 * @param {number} time
 */
export function pose(person, body, dt, time) {
  const stride = (body.dist / (STRIDE * body.b.tall)) * TAU;
  body.act += dt;
  const swing = swingOf(person, body),
    posture = postureOf(person, body, stride, swing);
  /** @type {Frame} */
  const frame = {
    person,
    body,
    m: body.m,
    tall: body.b.tall,
    fx: Math.sin(body.yaw),
    fz: Math.cos(body.yaw),
    time,
    sitting: isSitting(person, body),
    posture,
  };
  forward.set(frame.fx, 0, frame.fz);
  poseTorso(frame, dt);
  poseHead(frame);
  for (const foot of body.feet) poseLeg(frame, foot);
  const grip = handsOf(person, body, stride, swing, posture);
  poseArm(frame, 'L', 1, grip.left, hands.left);
  poseArm(frame, 'R', -1, grip.right, hands.right);
  holdTool(frame, grip);
  placeKit(frame);
  showLoad(frame);
  for (const name of NODES) if (body.m[name].visible) body.m[name].matrixWorldNeedsUpdate = true;
}

/** A point in the person's own frame, [to the left, up, forward], as a point in the world */
const inWorld = ({ body, tall, fx, fz }, x, y, z, out) =>
  out.set(body.x + fz * x * tall + fx * z * tall, body.y + y * tall, body.z - fx * x * tall + fz * z * tall);

/** Turns _q to these angles: forward, about the vertical, to the side */
const turned = (pitch, yaw, roll = 0) => _q.setFromEuler(_e.set(pitch, yaw, roll, 'YXZ'));

/* ---------- torso and head ---------- */

function poseTorso(frame, dt) {
  const { body, m, tall, fx, fz, posture } = frame,
    { lean, twist, roll, back } = posture,
    sway = swayOf(frame) * 0.012;
  body.hip = settle(frame, hipHeight(frame), dt);
  hips.set(body.x + fx * back * tall + fz * sway, body.hip, body.z + fz * back * tall - fx * sway);
  turned(lean, body.yaw + twist * 0.6, roll - (body.lean || 0) * 0.12 * body.v);
  torso.compose(hips, _q, _s.set(tall, tall, tall));
  m.torso.matrix.copy(torso);
  poseSkirt(frame);
}

/** Shifting from foot to foot while standing */
const swayOf = ({ body, person, time }) => Math.sin(time * 0.5 + person.seed * 9) * (1 - body.v);

/** Hips ride as high as the straighter leg allows, which gives the walk its rise and fall */
function hipHeight({ person, body, tall, sitting, posture }) {
  if (person.climb) return body.y + 0.86 * tall;
  let hip = body.y + (HIP - posture.low) * tall;
  if (sitting) return hip;
  for (const foot of body.feet) {
    if (!foot.down && !foot.idle) continue;
    const away = Math.hypot(foot.x - body.x, foot.z - body.z),
      leg = (THIGH + SHIN) * tall * 0.992,
      ankle = foot.y + (ANKLE + heelLift(foot.pitch)) * tall;
    hip = Math.min(hip, ankle + Math.sqrt(Math.max(0.05, leg * leg - away * away)));
  }
  return hip;
}

/** Rolling onto the toes raises the ankle */
const heelLift = (pitch) => (pitch > 0 ? pitch * 0.11 : 0);

/** Moves the hips to a height without a jerk */
function settle({ person, body, sitting }, height, dt) {
  let hip = body.hip;
  if (!hip || person.climb || sitting !== body.sat)
    hip = hip && !person.climb ? lerp(hip, height, 0.3) : height;
  body.sat = sitting;
  return hip + (height - hip) * Math.min(1, dt * 22 + 0.001);
}

/** The skirt or the hem of the tunic is pushed out by the legs */
function poseSkirt({ person, body, m, tall, fx, fz, sitting }) {
  const ahead = body.feet.map((foot) => (foot.x - body.x) * fx + (foot.z - body.z) * fz),
    wide = Math.max(0, Math.max(...ahead.map(Math.abs)) - 0.1),
    [a, b] = body.feet,
    legs = ((a.x + b.x) / 2 - hips.x) * fx + ((a.z + b.z) / 2 - hips.z) * fz;
  let pitch = clamp(-legs * 0.9, -0.5, 0.3);
  if (sitting) pitch = -1.25;
  else if (person.climb) pitch = 0;
  if (!sitting && !person.climb) pitch += body.v * 0.02;
  turned(pitch, body.yaw);
  _s.set(tall, tall * (sitting ? 0.72 : 1), tall * (1 + wide * (body.b.woman ? 1.1 : 0.55)));
  m.skirt.matrix.compose(hips, _q, _s);
}

const LOOKS_DOWN = { tend: 0.35, chop: 0.15, dig: 0.15 };

function poseHead(frame) {
  const { person, body, m, tall, time, posture } = frame,
    { lean, twist, nod } = posture,
    breath = Math.sin(time * 1.7 + person.seed * 6),
    size = tall * 1.06;
  _a.set(0, SPINE + 0.06 + breath * 0.003, 0.008).applyMatrix4(torso);
  turned(lean * 0.25 + nod + (LOOKS_DOWN[person.act] || 0), body.yaw + swayOf(frame) * 0.35 + twist * 0.15);
  m.head.matrix.compose(_a, _q, _s.set(size, size, size));
  m.hat.matrix.copy(m.head.matrix);
  wear(m.hat, person.hat && hatGeo[person.hat]);
}

/** Shows a mesh with this shape, or nothing */
function wear(mesh, geometry) {
  mesh.visible = !!geometry;
  if (geometry && mesh.geometry !== geometry) mesh.geometry = geometry;
}

/* ---------- legs and arms ---------- */

function poseLeg(frame, foot) {
  const { body, m, tall, fx, fz } = frame,
    name = foot.i ? 'R' : 'L',
    side = foot.i ? -1 : 1;
  _a.set(side * 0.082, -0.02, 0).applyMatrix4(
    _t.compose(hips, turned(0, body.yaw), _s.set(tall, tall, tall)),
  );
  _pole.copy(forward);
  const pitch = placeAnkle(frame, foot, side);
  _pole.x += fz * side * 0.12;
  _pole.z -= fx * side * 0.12;
  knee(_a, _ankle, THIGH * tall, SHIN * tall, _pole, _knee);
  bone(m['thigh' + name], _a, _knee, forward, tall);
  bone(m['shin' + name], _knee, _ankle, forward, tall);
  turned(pitch, body.yaw + side * 0.1);
  m['foot' + name].matrix.compose(_ankle, _q, _s.set(tall, tall, tall));
}

/** Sets _ankle, and returns the pitch of the foot */
function placeAnkle(frame, foot, side) {
  const { person, body, tall, fx, fz, sitting } = frame;
  if (person.climb) {
    // up from rung to rung
    const t = (((body.y / 0.64 + foot.i * 0.5) % 1) + 1) % 1,
      y = t < 0.6 ? lerp(0.42, 0.02, t / 0.6) : lerp(0.02, 0.42, ease((t - 0.6) / 0.4));
    inWorld(frame, side * 0.11, y, 0.2, _ankle);
    return -0.15;
  }
  if (sitting) {
    inWorld(frame, side * 0.12, 0, 0.42 + foot.i * 0.1, _ankle);
    _ankle.y = footAt(_ankle.x, _ankle.z, body.y) + ANKLE * tall;
    _pole.y = 0.8;
    return -0.05;
  }
  // over the planted foot, a little back on the heel and forward on the toes
  const { pitch } = foot;
  let ahead = pitch < 0 ? -0.02 : 0;
  if (pitch > 0 && foot.down) ahead = (1 - Math.cos(pitch)) * 0.12;
  _ankle.set(
    foot.x + fx * ahead,
    foot.y + (ANKLE + heelLift(pitch) + (foot.lift || 0)) * tall,
    foot.z + fz * ahead,
  );
  return pitch;
}

/**
 * @param {Frame} frame
 * @param {'L' | 'R'} name
 * @param {number} side 1 is left, -1 is right
 * @param {number[]} point where the hand is, in the person's own frame
 * @param {any} hand gets the point in the world
 */
function poseArm(frame, name, side, [x, y, z], hand) {
  const { person, body, m, tall, fx, fz, sitting } = frame;
  inWorld(frame, x, y, z, hand);
  if (sitting) hand.y = body.hip + (side > 0 ? 0.06 : 0.08);
  _shoulder.set(side * body.b.shoulder, 0.425, 0).applyMatrix4(torso);
  _pole.set(-fx * 0.9 + fz * side * 0.45, person.climb ? -0.4 : -0.35, -fz * 0.9 - fx * side * 0.45);
  knee(_shoulder, hand, UPPER * tall, FORE * tall, _pole, _elbow);
  bone(m['arm' + name], _shoulder, _elbow, forward, tall);
  bone(m['fore' + name], _elbow, hand, forward, tall);
}

/* ---------- what somebody holds, pushes, sits on and carries ---------- */

/** How far down its handle a tool is held */
const GRIP = { hammer: 0.1, scythe: 0.75 };

/**
 * @param {Frame} frame
 * @param {{ tool?: string, along?: number[] }} grip
 */
function holdTool({ person, body, m, tall, fx, fz }, { tool, along }) {
  const { right } = hands;
  m.held.visible = false;
  if (tool && body.v < 0.4) {
    wear(m.held, toolGeo[tool]);
    _y.set(fz * along[0] + fx * along[2], along[1], -fx * along[0] + fz * along[2]).normalize();
    _x.set(fz, 0, -fx);
    _z.crossVectors(_x, _y).normalize();
    _x.crossVectors(_y, _z);
    const grip = (GRIP[tool] || 0.42) * tall;
    m.held.matrix
      .makeBasis(_x, _y, _z)
      .setPosition(right.x - _y.x * grip, right.y - _y.y * grip, right.z - _y.z * grip);
    if (tool === 'hammer') m.held.matrix.scale(_s.set(0.72, 0.85, 0.72));
  } else if (person.act === 'eat' && person.snack) {
    wear(m.held, goodGeo.loaf);
    m.held.matrix.makeTranslation(right.x, right.y, right.z);
  }
}

/** The barrow in front, or the log somebody sits on */
function placeKit(frame) {
  const { person, body, m, sitting } = frame;
  m.kit.visible = false;
  if (sitting) {
    wear(m.kit, seatGeo);
    inWorld(frame, 0, 0, -0.12, _a);
    _a.y = landAt(_a.x, _a.z);
    turned(0, body.yaw);
  } else if (person.barrow && !person.climb && person.act !== 'eat') {
    wear(m.kit, barrowGeo);
    inWorld(frame, 0, 0, 0.98, _a);
    _a.y = footAt(_a.x, _a.z, body.y);
    turned(-Math.atan2(_a.y - body.y, 1), body.yaw);
  } else return;
  m.kit.matrix.compose(_a, _q, _s.set(1, 1, 1));
}

const LONG = ['log', 'plank', 'ladder'];

function showLoad(frame) {
  const { person, body, tall, posture } = frame,
    { carry, barrow } = person;
  if (!carry) return;
  const shouldered = onShoulder(person),
    long = LONG.includes(carry),
    n = Math.min(barrow ? 5 : shouldered ? 2 : 3, person.carryCount || 1);
  for (let i = 0; i < n; i++) {
    placeLoad(frame, i, n, shouldered);
    showGood(
      carry,
      _a.x,
      _a.y,
      _a.z,
      body.yaw + (long ? Math.PI / 2 : i),
      tall * (shouldered ? 1 : 0.8),
      long ? -posture.lean : 0,
    );
  }
}

/** Sets _a to where piece i of n is: in the barrow, on the shoulder, on the back or in the arms */
function placeLoad(frame, i, n, shouldered) {
  const { person } = frame;
  if (shouldered) _a.set(-0.12 + (i ? 0.1 : 0) - 0.04, 0.53 + i * 0.16, -0.03).applyMatrix4(torso);
  else if (person.climb) _a.set(0, 0.3, -0.2).applyMatrix4(torso);
  else if (person.barrow)
    inWorld(frame, ((i % 2) - 0.5) * 0.24, 0.5 + (i >> 1) * 0.13, 1.12 + ((i % 3) - 1) * 0.16, _a);
  else inWorld(frame, (i - (n - 1) / 2) * 0.13, 0.93, 0.36, _a);
}
