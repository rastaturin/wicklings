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
  return (f.body = {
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
  });
}

export function moveBody(f, dt) {
  // where the body is, and where each foot stands
  const B = f.body,
    T = B.b.tall,
    step = STRIDE * T;
  if (f.inside && f.inside.done) {
    B.x = f.x;
    B.y = f.y;
    B.z = f.z;
    for (const q of B.feet) q.set = false;
    return false;
  }
  const jump = Math.hypot(f.x - B.x, f.z - B.z) > 2.5;
  if (jump) {
    B.x = f.x;
    B.y = f.y;
    B.z = f.z;
    for (const q of B.feet) q.set = false;
  }
  const k = f.climb ? 1 - Math.exp(-dt * 16) : 1 - Math.exp(-dt * 7),
    ox = B.x,
    oz = B.z;
  B.x += (f.x - B.x) * k;
  B.z += (f.z - B.z) * k;
  B.y += (f.y - B.y) * (1 - Math.exp(-dt * (f.climb ? 30 : 11)));
  const mx = B.x - ox,
    mz = B.z - oz,
    moved = Math.hypot(mx, mz),
    v = dt > 0 ? moved / dt : 0;
  B.v += (Math.min(1, v / 1.6) - B.v) * (1 - Math.exp(-dt * 12));
  let want = f.turn === undefined ? B.yaw : f.turn;
  if (v > 0.5 && !f.climb) want = Math.atan2(mx, mz);
  const dy = wrap(want - B.yaw);
  B.yaw += dy * (1 - Math.exp(-dt * (v > 0.5 ? 9 : 6)));
  B.lean = clamp(dy, -0.5, 0.5);
  if (f.climb) {
    B.rise = (B.rise || 0) + dt;
    for (const q of B.feet) q.set = false;
    return true;
  }
  const fx = Math.sin(B.yaw),
    fz = Math.cos(B.yaw),
    walking = v > 0.35,
    wide = (B.b.woman ? 0.075 : 0.09) * T;
  if (walking) B.dist += moved;
  for (const q of B.feet) {
    const side = q.i ? -1 : 1,
      sx = fz * side * wide,
      sz = -fx * side * wide;
    const busy =
        f.act === 'chop' || f.act === 'dig'
          ? q.i
            ? -0.16
            : 0.2
          : f.act === 'reap' || f.act === 'tend'
            ? q.i
              ? -0.12
              : 0.14
            : q.i
              ? -0.035
              : 0.04,
      rx = B.x + sx * 1.25 + fx * busy,
      rz = B.z + sz * 1.25 + fz * busy;
    if (!q.set) {
      q.set = true;
      q.down = true;
      q.x = rx;
      q.z = rz;
      q.y = footAt(rx, rz, B.y);
      q.pitch = 0;
      q.idle = 0;
    }
    if (walking) {
      q.idle = 0;
      const t = (((B.dist / step + q.i * 0.5) % 1) + 1) % 1;
      if (t < STANCE) {
        if (!q.down) {
          q.down = true;
          q.x = B.x + sx + fx * REACH * T;
          q.z = B.z + sz + fz * REACH * T;
          q.y = footAt(q.x, q.z, B.y);
        }
        const u = t / STANCE;
        q.pitch = u < 0.14 ? -0.32 * (1 - u / 0.14) : u > 0.6 ? ease((u - 0.6) / 0.4) * 0.72 : 0;
        q.lift = 0;
      } else {
        if (q.down) {
          q.down = false;
          q.ox = q.x;
          q.oz = q.z;
          q.oy = q.y;
        }
        const u = (t - STANCE) / (1 - STANCE),
          e = ease(u),
          left = (1 - u) * (1 - STANCE) * step,
          tx = B.x + sx + fx * (REACH * T + left),
          tz = B.z + sz + fz * (REACH * T + left);
        q.x = lerp(q.ox, tx, e);
        q.z = lerp(q.oz, tz, e);
        const g = footAt(q.x, q.z, B.y);
        q.y = lerp(q.oy, footAt(tx, tz, B.y), e);
        q.y = Math.max(q.y, g - 0.02);
        q.lift = Math.sin(Math.PI * Math.min(1, u * 1.1)) * 0.1 * (1 - u * 0.35);
        q.pitch = u < 0.45 ? lerp(0.72, 0.08, u / 0.45) : lerp(0.08, -0.32, (u - 0.45) / 0.55);
      }
    } else {
      // standing: a foot left in the wrong place takes a small step
      if (!q.idle && Math.hypot(q.x - rx, q.z - rz) > (q.down ? 0.1 : 0.01) && !B.feet[1 - q.i].idle) {
        q.idle = 0.001;
        q.ox = q.x;
        q.oz = q.z;
        q.oy = q.y;
        q.op = q.pitch;
      }
      if (q.idle) {
        q.idle = Math.min(1, q.idle + dt / 0.26);
        const e = ease(q.idle);
        q.x = lerp(q.ox, rx, e);
        q.z = lerp(q.oz, rz, e);
        q.y = lerp(q.oy, footAt(rx, rz, B.y), e);
        q.lift = Math.sin(Math.PI * e) * 0.05;
        q.pitch = lerp(q.op, 0, e);
        if (q.idle >= 1) {
          q.idle = 0;
          q.down = true;
          q.lift = 0;
        }
      } else {
        q.down = true;
        q.pitch *= 1 - Math.min(1, dt * 10);
        q.lift = 0;
      }
    }
  }
  return true;
}
