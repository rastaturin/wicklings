import { HEAVY } from '../../data/goods.js';
import { TAU, clamp, ease, lerp } from '../../util/math.js';
import { footAt, landAt } from '../../world/grid.js';
import { goodGeo, showGood } from '../good-meshes.js';
import { M4, V3, _e, _q, _s } from '../three-helpers.js';
import { ANKLE, FORE, HIP, SHIN, SPINE, THIGH, UPPER } from './body.js';
import { _a, _x, _y, _z, bone, knee } from './bones.js';
import { barrowGeo, hatGeo, seatGeo, toolGeo } from './gear.js';
import { NODES, STRIDE } from './walk.js';

const swing = (c) => {
  c %= 1;
  return c < 0.5 ? ease(c / 0.5) : c < 0.63 ? 1 - ((c - 0.5) / 0.13) ** 2 : 0;
}; // slow lift, quick blow, short rest

const _m2 = new M4();
const _t = new M4();
const _hip = new V3();
const _fw = new V3();
const _up = new V3(0, 1, 0);
const _sh = new V3();
const _hd = [new V3(), new V3()];
const _el = new V3();
const _kn = new V3();
const _an = new V3();
const _pole = new V3();

export function pose(f, dt, time) {
  const B = f.body,
    m = B.m,
    T = B.b.tall,
    act = f.act,
    v = B.v,
    idle = 1 - v,
    fx = Math.sin(B.yaw),
    fz = Math.cos(B.yaw),
    ph = (B.dist / (STRIDE * T)) * TAU;
  B.act += dt;
  const at = (x, y, z, o) => o.set(B.x + fz * x * T + fx * z * T, B.y + y * T, B.z - fx * x * T + fz * z * T);
  _fw.set(fx, 0, fz);
  const sit = act === 'sit' && v < 0.15,
    climb = f.climb,
    chop = act === 'chop' || act === 'dig',
    c = (B.act * ({ chop: 0.62, dig: 0.72, hammer: 1.25 }[act] || 1) + f.seed) % 1,
    hit = chop || act === 'hammer' ? swing(c) : 0;
  if ((chop || act === 'hammer') && v < 0.2) {
    if (c > 0.6 && !B.struck) {
      B.struck = true;
      f.strike = (f.strike || 0) + 1;
    }
    if (c < 0.5) B.struck = false;
  }
  const breath = Math.sin(time * 1.7 + f.seed * 6),
    sway = Math.sin(time * 0.5 + f.seed * 9) * idle;
  let lean = v * (0.07 + (f.carry && !f.barrow ? 0.06 : 0) + (f.barrow ? 0.1 : 0)),
    twist = -Math.cos(ph) * 0.1 * v,
    low = 0,
    hz = 0,
    roll = Math.sin(ph) * 0.025 * v,
    nod = 0;
  if (chop && v < 0.3) {
    lean = lerp(0.52, -0.1, hit);
    low = lerp(0.1, 0.02, hit);
    twist = lerp(0.1, -0.35, hit);
  } else if (act === 'hammer' && v < 0.3) {
    lean = lerp(0.24, 0.1, hit);
    twist = lerp(0.05, -0.15, hit);
  } else if (act === 'tend' && v < 0.3) {
    lean = 0.95 + Math.sin(B.act * 1.6) * 0.06;
    low = 0.12;
    hz = -0.12;
  } else if (act === 'reap' && v < 0.3) {
    lean = 0.42;
    twist = Math.sin(B.act * 2.4) * 0.5;
    low = 0.05;
  } else if (act === 'cheer') low = Math.abs(Math.sin(B.act * 5)) * -0.06;
  if (sit) {
    lean = 0.12;
    low = 0.5;
    hz = -0.12;
    nod = 0.15;
  }
  if (climb) lean = 0.1;
  // hips ride as high as the straighter leg allows, which gives the walk its rise and fall
  const F = B.feet;
  let hip = B.y + (HIP - low) * T;
  if (climb) {
    hip = B.y + 0.86 * T;
  } else if (!sit)
    for (const q of F)
      if (q.down || q.idle) {
        const d = Math.hypot(q.x - B.x, q.z - B.z),
          L = (THIGH + SHIN) * T * 0.992;
        hip = Math.min(
          hip,
          q.y + (ANKLE + (q.pitch > 0 ? q.pitch * 0.11 : 0)) * T + Math.sqrt(Math.max(0.05, L * L - d * d)),
        );
      }
  if (!B.hip || climb || sit !== B.sat) B.hip = B.hip && !climb ? lerp(B.hip, hip, 0.3) : hip;
  B.sat = sit;
  B.hip += (hip - B.hip) * Math.min(1, dt * 22 + 0.001);
  _hip.set(B.x + fx * hz * T + fz * sway * 0.012, B.hip, B.z + fz * hz * T - fx * sway * 0.012);
  // torso and head
  _e.set(lean, B.yaw + twist * 0.6, roll - (B.lean || 0) * 0.12 * v, 'YXZ');
  _q.setFromEuler(_e);
  _m2.compose(_hip, _q, _s.set(T, T, T));
  m.torso.matrix.copy(_m2);
  const bow = Math.max(
    0,
    Math.max(
      Math.abs((F[0].x - B.x) * fx + (F[0].z - B.z) * fz),
      Math.abs((F[1].x - B.x) * fx + (F[1].z - B.z) * fz),
    ) - 0.1,
  );
  const ahead = ((F[0].x + F[1].x) / 2 - _hip.x) * fx + ((F[0].z + F[1].z) / 2 - _hip.z) * fz;
  _e.set(sit ? -1.25 : climb ? 0 : clamp(-ahead * 0.9, -0.5, 0.3) + v * 0.02, B.yaw, 0, 'YXZ');
  _t.compose(
    _hip,
    _q.setFromEuler(_e),
    _s.set(T, T * (sit ? 0.72 : 1), T * (1 + (B.b.woman ? bow * 1.1 : bow * 0.55))),
  );
  m.skirt.matrix.copy(_t);
  _a.set(0, SPINE + 0.06 + breath * 0.003, 0.008).applyMatrix4(_m2);
  _e.set(
    lean * 0.25 + nod + (act === 'tend' ? 0.35 : 0) + (chop ? 0.15 : 0),
    B.yaw + sway * 0.35 + twist * 0.15,
    0,
    'YXZ',
  );
  m.head.matrix.compose(_a, _q.setFromEuler(_e), _s.set(T * 1.06, T * 1.06, T * 1.06));
  m.hat.matrix.copy(m.head.matrix);
  const H = f.hat && hatGeo[f.hat];
  m.hat.visible = !!H;
  if (H && m.hat.geometry !== H) m.hat.geometry = H;
  // legs
  for (const q of F) {
    const S = q.i ? 'R' : 'L',
      side = q.i ? -1 : 1;
    _a.set(side * 0.082, -0.02, 0).applyMatrix4(
      _t.compose(_hip, _q.setFromEuler(_e.set(0, B.yaw, 0, 'YXZ')), _s.set(T, T, T)),
    );
    let pitch = q.pitch;
    _pole.copy(_fw);
    if (climb) {
      const t = (((B.y / 0.64 + q.i * 0.5) % 1) + 1) % 1,
        y = t < 0.6 ? lerp(0.42, 0.02, t / 0.6) : lerp(0.02, 0.42, ease((t - 0.6) / 0.4));
      at(side * 0.11, y, 0.2, _an);
      pitch = -0.15;
    } else if (sit) {
      at(side * 0.12, 0, 0.42 + q.i * 0.1, _an);
      _an.y = footAt(_an.x, _an.z, B.y) + ANKLE * T;
      pitch = -0.05;
      _pole.y = 0.8;
    } else {
      const h = pitch > 0 ? pitch * 0.11 : 0;
      _an.set(
        q.x - fx * (pitch < 0 ? 0.02 : 0),
        q.y + (ANKLE + h + (q.lift || 0)) * T,
        q.z - fz * (pitch < 0 ? 0.02 : 0),
      );
      if (pitch > 0 && q.down) {
        _an.x += fx * (1 - Math.cos(pitch)) * 0.12;
        _an.z += fz * (1 - Math.cos(pitch)) * 0.12;
      }
    }
    _pole.x += fz * side * 0.12;
    _pole.z -= fx * side * 0.12;
    knee(_a, _an, THIGH * T, SHIN * T, _pole, _kn);
    bone(m['thigh' + S], _a, _kn, _fw, T);
    bone(m['shin' + S], _kn, _an, _fw, T);
    _e.set(pitch, B.yaw + side * 0.1, 0, 'YXZ');
    m['foot' + S].matrix.compose(_an, _q.setFromEuler(_e), _s.set(T, T, T));
  }
  // hands: what each one is doing, in the person's own frame [right, up, forward]
  let L,
    Rr,
    tool = null,
    dir = null;
  const load = f.carry && !f.barrow,
    heavy = load && (HEAVY[f.carry] || f.carry === 'plank' || f.carry === 'ladder'),
    hang = (s) => {
      const a = (s > 0 ? -1 : 1) * Math.cos(ph) * 0.5 * v;
      return [
        s * (B.b.shoulder + 0.06 + idle * 0.01),
        0.86 - 0.1 * low + Math.abs(a) * 0.09,
        Math.sin(a) * 0.5 + 0.02 + lean * 0.3,
      ];
    };
  L = hang(1);
  Rr = hang(-1);
  if (climb) {
    for (const s of [1, -1]) {
      const t = (((B.y / 0.64 + (s > 0 ? 0.5 : 0)) % 1) + 1) % 1,
        y = t < 0.6 ? lerp(1.75, 1.3, t / 0.6) : lerp(1.3, 1.75, ease((t - 0.6) / 0.4));
      if (s > 0) L = [0.2, y, 0.32];
      else Rr = [-0.2, y, 0.32];
    }
  } else if (chop) {
    const k = hit,
      y = lerp(0.72, 1.62, k),
      z = lerp(0.52, 0.02, k),
      a = lerp(1.75, -0.7, k);
    Rr = [-0.04, y, z];
    dir = [0, Math.cos(a), Math.sin(a)];
    L = [0.05, y - dir[1] * 0.22, z - dir[2] * 0.22];
    tool = act === 'chop' ? 'axe' : 'pick' + (f.pick ? f.pick.t : 1);
  } else if (act === 'hammer') {
    Rr = [-0.16, lerp(0.86, 1.36, hit), lerp(0.42, 0.2, hit)];
    const a = lerp(1.5, -0.2, hit);
    dir = [0, Math.cos(a), Math.sin(a)];
    tool = 'hammer';
    L = [0.14, 0.86, 0.4];
  } else if (act === 'reap') {
    const s = Math.sin(B.act * 2.4) * 0.3;
    Rr = [-0.12 + s, 0.82, 0.42];
    L = [0.14 + s, 1, 0.3];
    dir = [0.25 + s, -0.45, 0.8];
    tool = 'scythe';
  } else if (act === 'tend') {
    const k = B.act * 2.1;
    L = [0.12 + Math.sin(k) * 0.05, 0.3 + Math.max(0, Math.cos(k)) * 0.12, 0.42];
    Rr = [-0.12 - Math.sin(k) * 0.05, 0.3 + Math.max(0, -Math.cos(k)) * 0.12, 0.46];
  } else if (act === 'eat') {
    const k = ease(0.5 + 0.5 * Math.sin(B.act * 3.2));
    Rr = [-0.06, lerp(1.12, 1.44, k), lerp(0.28, 0.16, k)];
    L = [0.1, 1.05, 0.26];
  } else if (act === 'cheer') {
    L = [0.28, 1.95 + Math.sin(B.act * 7) * 0.06, 0.08];
    Rr = [-0.28, 1.92 + Math.sin(B.act * 7 + 1) * 0.06, 0.08];
  } else if (sit) {
    L = [0.13, 0.62, 0.3];
    Rr = [-0.13, 0.62, 0.34];
  } else if (f.barrow && f.moving) {
    L = [0.25, 0.74, 0.34];
    Rr = [-0.25, 0.74, 0.34];
  } else if (heavy) Rr = [-0.2, 1.42, 0.14];
  else if (load) {
    L = [0.17, 1, 0.32];
    Rr = [-0.17, 1, 0.32];
  }
  for (const s of [1, -1]) {
    const S = s > 0 ? 'L' : 'R',
      h = _hd[s > 0 ? 0 : 1];
    at(...(s > 0 ? L : Rr), h);
    if (sit) h.y = B.hip + (s > 0 ? 0.06 : 0.08);
    _sh.set(s * B.b.shoulder, 0.425, 0).applyMatrix4(_m2);
    _pole.set(-fx * 0.9 + fz * s * 0.45, climb ? -0.4 : -0.35, -fz * 0.9 - fx * s * 0.45);
    knee(_sh, h, UPPER * T, FORE * T, _pole, _el);
    bone(m['arm' + S], _sh, _el, _fw, T);
    bone(m['fore' + S], _el, h, _fw, T);
  }
  // what is held
  const held = m.held,
    kit = m.kit;
  held.visible = kit.visible = false;
  if (tool && v < 0.4) {
    held.visible = true;
    if (held.geometry !== toolGeo[tool]) held.geometry = toolGeo[tool];
    _y.set(fz * dir[0] + fx * dir[2], dir[1], -fx * dir[0] + fz * dir[2]).normalize();
    _x.set(fz, 0, -fx);
    _z.crossVectors(_x, _y).normalize();
    _x.crossVectors(_y, _z);
    const g = tool === 'hammer' ? 0.1 : tool === 'scythe' ? 0.75 : 0.42;
    held.matrix
      .makeBasis(_x, _y, _z)
      .setPosition(_hd[1].x - _y.x * g * T, _hd[1].y - _y.y * g * T, _hd[1].z - _y.z * g * T);
    if (tool === 'hammer') held.matrix.scale(_s.set(0.72, 0.85, 0.72));
  } else if (act === 'eat' && f.snack) {
    held.visible = true;
    if (held.geometry !== goodGeo.loaf) held.geometry = goodGeo.loaf;
    held.matrix.makeTranslation(_hd[1].x, _hd[1].y, _hd[1].z);
  }
  if (f.barrow && !sit && !climb && act !== 'eat') {
    kit.visible = true;
    if (kit.geometry !== barrowGeo) kit.geometry = barrowGeo;
    at(0, 0, 0.98, _a);
    _a.y = footAt(_a.x, _a.z, B.y);
    kit.matrix.compose(
      _a,
      _q.setFromEuler(_e.set(Math.atan2(_a.y - B.y, 1) * -1, B.yaw, 0, 'YXZ')),
      _s.set(1, 1, 1),
    );
  } else if (sit) {
    kit.visible = true;
    if (kit.geometry !== seatGeo) kit.geometry = seatGeo;
    at(0, 0, -0.12, _a);
    _a.y = landAt(_a.x, _a.z);
    kit.matrix.compose(_a, _q.setFromEuler(_e.set(0, B.yaw, 0, 'YXZ')), _s.set(1, 1, 1));
  }
  if (f.carry) {
    const n = Math.min(f.barrow ? 5 : heavy ? 2 : 3, f.n || 1);
    for (let i = 0; i < n; i++) {
      if (f.barrow) at(((i % 2) - 0.5) * 0.24, 0.5 + (i >> 1) * 0.13, 1.12 + ((i % 3) - 1) * 0.16, _a);
      else if (heavy) _a.set(-0.12 + (i ? 0.1 : 0) - 0.04, 0.53 + i * 0.16, -0.03).applyMatrix4(_m2);
      else at((i - (n - 1) / 2) * 0.13, 0.93, 0.36, _a);
      if (climb && !heavy) _a.set(0, 0.3, -0.2).applyMatrix4(_m2);
      const long = f.carry === 'log' || f.carry === 'plank' || f.carry === 'ladder';
      showGood(
        f.carry,
        _a.x,
        _a.y,
        _a.z,
        B.yaw + (long ? Math.PI / 2 : i),
        T * (heavy ? 1 : 0.8),
        long ? -lean : 0,
      );
    }
  }
  for (const k of NODES) {
    const q = m[k];
    if (q.visible) q.matrixWorldNeedsUpdate = true;
  }
}
