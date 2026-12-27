import * as THREE from 'three';
import { lerp } from '../util/math.js';
import { weeds } from './greenery.js';
import { rand } from './random.js';

// Buildings, bridges, ladders and goods, put together from beams, stones, tiles and thatch.
export const OAK = '#8d6f50';
export const OLD = '#6e5743';
export const PALE = '#c2a47c';
const DARK = '#4c3a2c';
export const STONEC = '#c2b7a3';
export const LIMEW = '#efe5cf';
export const SLATE = '#73767c';
export const BRICKC = '#bd7f66';
export const IRONC = '#4b4e55';

export function gable(k, m, tint, w, d, y, h) {
  for (const s of [1, -1]) {
    const g = new THREE.BufferGeometry(),
      t = 0.1;
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        s > 0 ? [0, y, d / 2, 0, y, -d / 2, 0, y + h, 0] : [0, y, -d / 2, 0, y, d / 2, 0, y + h, 0],
        3,
      ),
    );
    g.setAttribute('normal', new THREE.Float32BufferAttribute([s, 0, 0, s, 0, 0, s, 0, 0], 3));
    k.add(m, g, tint, s * (w / 2 - t), 0, 0);
  }
}

export function door(k, x, z, h = 1.95, w = 1, paint = OAK) {
  k.box('wood', DARK, x, h / 2, z, w, h, 0.1);
  for (let i = 0; i < 4; i++)
    k.box('wood', paint, x + ((i - 1.5) * w) / 4.3, h / 2, z + 0.04, w / 4.6, h - 0.1, 0.08);
  k.beam(OLD, [x - w / 2 - 0.06, 0, z + 0.04], [x - w / 2 - 0.06, h + 0.06, z + 0.04], 0.15);
  k.beam(OLD, [x + w / 2 + 0.06, 0, z + 0.04], [x + w / 2 + 0.06, h + 0.06, z + 0.04], 0.15);
  k.beam(OLD, [x - w / 2 - 0.18, h + 0.06, z + 0.05], [x + w / 2 + 0.18, h + 0.06, z + 0.05], 0.17);
  k.box('metal', IRONC, x + w * 0.3, h * 0.5, z + 0.11, 0.07, 0.1, 0.06);
  k.box('wall', STONEC, x, 0.04, z + 0.35, w + 0.5, 0.14, 0.6);
  flags(k, x, z + 1.05, w, 0.8);
}

export function win(k, x, y, z, side = 0, w = 0.7, h = 0.72, shutters = '#7d9088') {
  k.push(x, y, z, side ? Math.PI / 2 : 0);
  k.box('plain', '#4d5a62', 0, 0, 0, w, h, 0.06);
  k.beam(OLD, [0, -h / 2, 0.06], [0, h / 2, 0.06], 0.05);
  k.beam(OLD, [-w / 2, 0, 0.06], [w / 2, 0, 0.06], 0.05);
  for (const s of [1, -1]) {
    k.beam(OAK, [(s * w) / 2, -h / 2 - 0.08, 0.05], [(s * w) / 2, h / 2 + 0.08, 0.05], 0.11);
    k.beam(OAK, [-w / 2 - 0.1, (s * h) / 2, 0.05], [w / 2 + 0.1, (s * h) / 2, 0.05], 0.11);
    k.box('wood', shutters, s * (w / 2 + 0.24), 0, 0.06, 0.32, h, 0.05);
  }
  k.box('wall', STONEC, 0, -h / 2 - 0.12, 0.1, w + 0.26, 0.1, 0.2);
  k.pop();
}

export function frame(k, w, d, h, y0, wash = LIMEW) {
  // timbers over plaster, with braces
  k.box('plaster', wash, 0, y0 + h / 2, 0, w - 0.12, h, d - 0.12);
  const B = (a, b, t = 0.17) => k.beam(OLD, a, b, t);
  for (const s of [1, -1]) {
    for (const t of [1, -1])
      B([(s * w) / 2, y0 - 0.05, (t * d) / 2], [(s * w) / 2, y0 + h, (t * d) / 2], 0.22);
    for (const y of [y0 + 0.06, y0 + h - 0.06]) {
      B([-w / 2, y, (s * d) / 2], [w / 2, y, (s * d) / 2]);
      B([(s * w) / 2, y, -d / 2], [(s * w) / 2, y, d / 2]);
    }
    const n = Math.round(w / 1.5);
    for (let i = 1; i < n; i++)
      B([-w / 2 + (i * w) / n, y0, (s * d) / 2], [-w / 2 + (i * w) / n, y0 + h, (s * d) / 2], 0.14);
    B([(s * w) / 2, y0, 0], [(s * w) / 2, y0 + h, 0], 0.14);
    B([s * (w / 2 - 0.05), y0 + 0.1, d / 2], [s * (w / 2 - w / n), y0 + h - 0.1, d / 2], 0.12);
    B([(s * w) / 2, y0 + 0.1, d / 2], [(s * w) / 2, y0 + h - 0.1, 0.1], 0.12);
  }
}

export function base(k, w, d, h) {
  k.box('wall', STONEC, 0, h / 2 - 0.3, 0, w + 0.16, h + 0.6, d + 0.16);
  k.box('wall', '#a89d8b', 0, -0.2, 0, w + 0.36, 0.62, d + 0.36); // the foot of the wall steps out
  footStones(k, w, d);
}

const FOOT = ['#b0a796', '#c0b7a3', '#9d9688', '#cabda6'];
const FLAGS = ['#d0c6b0', '#c4bba7', '#dbd0b8'];

/** A stone half sunk in the ground */
export function stone(k, x, z, r, tint = FOOT[(rand() * FOOT.length) | 0]) {
  const g = new THREE.IcosahedronGeometry(r, 0);
  g.scale(1 + rand(0.5), 0.55, 1 + rand(0.3));
  k.add('wall', g, tint, x, r * 0.15, z, rand(6));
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
  k.rod('plaster', '#b8785a', [x, y1 + 0.08, z], [x, y1 + 0.42, z], 0.2, 0.16, 10);
  k.rod('plain', '#2b2320', [x, y1 + 0.41, z], [x, y1 + 0.43, z], 0.12, 0.12, 10);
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
