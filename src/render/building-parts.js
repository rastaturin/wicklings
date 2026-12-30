import * as THREE from 'three';
import { lerp } from '../util/math.js';
import { weeds } from './greenery.js';
import { rand } from './random.js';

// Buildings, bridges, ladders and goods, put together from beams, stones, tiles and thatch.
export const OAK = '#8d6f50';
export const OLD = '#6e5743';
export const TIMBER = '#8c7159'; // the frames of houses, silvered by the weather
export const PALE = '#c2a47c';
export const STONEC = '#c2b7a3';
export const LIMEW = '#efe5cf';
export const SLATE = '#73767c';
export const BRICKC = '#d09a80';
export const IRONC = '#4b4e55';

/** A round wall through [radius, height] points, with its texture laid on in metres */
export function turned(points, round = 18) {
  const g = new THREE.LatheGeometry(
      points.map((q) => new THREE.Vector2(...q)),
      round,
    ),
    U = g.attributes.uv,
    wide = Math.PI * 2 * Math.max(...points.map((q) => q[0])),
    along = [0]; // how far up the wall each point is
  for (let i = 1; i < points.length; i++)
    along.push(along[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * wide, along[i % points.length]);
  g.userData.laid = true;
  return g;
}

/** The same with n flat sides, one of them to the front: spires and steep little roofs */
export function facets(points, n = 4) {
  const across = 1 / Math.cos(Math.PI / n); // points give the middle of a side, the wall goes round by its corners
  const g = new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r * across, y)),
    n,
    Math.PI / n,
  ).toNonIndexed();
  g.computeVertexNormals();
  return g;
}

export function base(k, w, d, h) {
  k.box('wall', STONEC, 0, h / 2 - 0.3, 0, w + 0.16, h + 0.6, d + 0.16);
  k.box('wall', '#a89d8b', 0, -0.2, 0, w + 0.36, 0.62, d + 0.36); // the foot of the wall steps out
  footStones(k, w, d);
}

const FOOT = ['#b0a796', '#c0b7a3', '#9d9688', '#cabda6'];
const FLAGS = ['#d0c6b0', '#c4bba7', '#dbd0b8'];

/** A stone, half sunk in the ground unless it lies on something */
export function stone(k, x, z, r, tint = FOOT[(rand() * FOOT.length) | 0], y = r * 0.15) {
  const g = new THREE.IcosahedronGeometry(r, 0);
  g.scale(1 + rand(0.5), 0.55, 1 + rand(0.3));
  k.add('wall', g, tint, x, y, z, rand(6));
}

/** Loose stones and weeds along the foot of four walls, w by d, but not before the door */
export function footStones(k, w, d, door = 1.6) {
  const green = [];
  const along = (length, at) => {
    for (let s = -length / 2; s <= length / 2; s += 0.34 + rand(0.24)) {
      const [x, z, front] = at(s, 0.26 + rand(0.16));
      if (front && Math.abs(x) < door) continue;
      if (rand() > 0.35) stone(k, x, z, 0.07 + rand(0.1));
      else green.push([x, z]);
    }
  };
  along(w, (s, out) => [s, d / 2 + out, true]);
  along(w, (s, out) => [s, -d / 2 - out, false]);
  along(d, (s, out) => [w / 2 + out, s, false]);
  along(d, (s, out) => [-w / 2 - out, s, false]);
  weeds(k, green);
}

/** The same round a tower */
export function footRing(k, r) {
  const green = [];
  for (let a = 0; a < Math.PI * 2; a += (0.34 + rand(0.2)) / r) {
    const far = r + 0.08 + rand(0.2),
      x = Math.sin(a) * far,
      z = Math.cos(a) * far;
    if (rand() > 0.35) stone(k, x, z, 0.08 + rand(0.1));
    else green.push([x, z]);
  }
  weeds(k, green);
}

/** Flat stones laid in the earth over w by d, round (x, z) */
export function flags(k, x, z, w, d) {
  for (let row = -d / 2; row < d / 2; row += 0.46)
    for (let column = -w / 2; column < w / 2; column += 0.52) {
      if (rand() > 0.72) continue;
      const g = new THREE.CylinderGeometry(0.2 + rand(0.08), 0.24 + rand(0.08), 0.05, 6);
      k.add(
        'wall',
        g,
        FLAGS[(rand() * FLAGS.length) | 0],
        x + column + rand(0.2),
        0.02,
        z + row + rand(0.18),
        rand(6),
      );
    }
}

export function chimney(k, x, z, y0, y1, m = 'wall', tint = STONEC) {
  const lean = rand(-0.03, 0.03);
  k.box(m, tint, x, (y0 + y1) / 2, z, 0.74, y1 - y0, 0.66, 0, 0, lean);
  k.box(m, tint, x, y1 - 0.12, z, 0.88, 0.14, 0.8, 0, 0, lean);
  k.box(m, tint, x, y1 + 0.02, z, 0.78, 0.16, 0.7, 0, 0, lean);
  k.box('plaster', '#efe5d0', x, y1 - 0.42, z, 0.77, 0.5, 0.69, 0, 0, lean); // the top is limed against the soot
  for (const side of [-0.17, 0.17]) {
    const up = y1 + 0.38 + rand(0.12);
    k.rod('plain', '#cf8460', [x + side, y1 + 0.08, z], [x + side, up, z], 0.14, 0.11, 10);
    k.rod('plain', '#2b2320', [x + side, up - 0.01, z], [x + side, up + 0.01, z], 0.08, 0.08, 10);
  }
  k.smokeAt = [x, y1 + 0.55, z];
}

export const posts = (k, w, d, h, t = 0.2) => {
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      k.beam(OAK, [(x * w) / 2, -0.3, (z * d) / 2], [(x * w) / 2, h, (z * d) / 2], t);
      k.beam(OLD, [(x * w) / 2, h - 0.75, (z * d) / 2], [x * (w / 2 - 0.65), h, (z * d) / 2], 0.11);
    }
  for (const z of [-1, 1]) k.beam(OAK, [-w / 2 - 0.2, h, (z * d) / 2], [w / 2 + 0.2, h, (z * d) / 2], 0.17);
  for (const x of [-1, 1]) k.beam(OAK, [(x * w) / 2, h, -d / 2], [(x * w) / 2, h, d / 2], 0.17);
};

export function anvil(k, x, z) {
  k.rod('wood', OLD, [x, 0, z], [x, 0.5, z], 0.27, 0.25, 9);
  k.box('metal', IRONC, x, 0.56, z, 0.26, 0.14, 0.3);
  k.box('metal', '#6b6f77', x, 0.69, z, 0.24, 0.13, 0.62);
  k.rod('metal', '#6b6f77', [x, 0.69, z + 0.3], [x, 0.72, z + 0.56], 0.09, 0.02, 6);
}

export function fence(k, w, d, gate = 1.4) {
  const line = (a, b) => {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.2));
    for (let i = 0; i <= n; i++) {
      const x = lerp(a[0], b[0], i / n),
        z = lerp(a[1], b[1], i / n);
      k.beam(OAK, [x, -0.2, z], [x + rand(-0.03, 0.03), 0.72 + rand(0.08), z], 0.09);
    }
    for (const y of [0.32, 0.6]) k.beam(PALE, [a[0], y, a[1]], [b[0], y + rand(-0.04, 0.04), b[1]], 0.06);
  };
  const X = w / 2 - 0.05,
    Z = d / 2 - 0.05;
  line([-X, -Z], [X, -Z]);
  line([-X, -Z], [-X, Z]);
  line([X, -Z], [X, Z]);
  line([-X, Z], [-gate / 2, Z]);
  line([gate / 2, Z], [X, Z]);
}
