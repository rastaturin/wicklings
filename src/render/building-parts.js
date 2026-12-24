import * as THREE from 'three';
import { lerp } from '../util/math.js';
import { rand } from './random.js';
import { M4 } from './three-helpers.js';

// Buildings, bridges, ladders and goods, put together from beams, stones, tiles and thatch.
export const OAK = '#6f5238';
export const OLD = '#5a4532';
export const PALE = '#a88660';
const DARK = '#3f2f22';
export const STONEC = '#a39a8c';
export const LIMEW = '#d9cdb4';
const STRAWC = '#b89a5e';
const TILE = '#9a5236';
const SLATE = '#6d6a6c';
export const BRICKC = '#a5583f';
export const IRONC = '#4b4e55';

// A gable roof with its ridge along x. Courses overlap, so the edge of every row catches the light.
export function roof(k, kind, w, d, y, h, over = 0.45, rows = 8) {
  const D = d / 2 + over,
    L = Math.hypot(D, (h * D) / (d / 2)),
    a = Math.atan2(h, d / 2),
    Y = y + h;
  const len = w + over * 2,
    step = L / rows;
  for (const s of [1, -1])
    for (let i = 0; i < rows; i++) {
      const t = (i + 0.5) * step,
        z = s * Math.cos(a) * t,
        yy = Y - Math.sin(a) * t;
      if (kind === 'straw')
        for (let j = 0; j < 7; j++)
          k.box(
            'straw',
            STRAWC,
            ((j - 3) * len) / 7,
            yy + 0.1 + rand(0.04),
            z,
            len / 7 + 0.04,
            0.24,
            step * 1.5 + rand(0.1),
            0,
            s * (a - 0.09),
            0,
          );
      else {
        const n = Math.round(len / 0.42);
        for (let j = 0; j < n; j++)
          k.box(
            kind === 'tile' ? 'brick' : 'wood',
            kind === 'tile' ? TILE : kind === 'slate' ? SLATE : OAK,
            ((j + 0.5 - n / 2) * len) / n + (i % 2 ? 0.08 : -0.08),
            yy + 0.07 + rand(0.03),
            z,
            len / n - 0.025,
            0.07,
            step * 1.35,
            0,
            s * (a - 0.1),
            0,
          );
      }
    }
  if (kind === 'straw') {
    for (let j = 0; j < 9; j++)
      k.box('straw', '#9c804a', ((j - 4) * len) / 9, Y + 0.16, 0, len / 9 + 0.02, 0.2, 0.75);
    for (const s of [1, -1]) k.beam(OLD, [-len / 2, Y + 0.2, s * 0.3], [len / 2, Y + 0.2, s * 0.3], 0.06);
  } else k.beam(kind === 'wood' ? OLD : SLATE, [-len / 2, Y + 0.1, 0], [len / 2, Y + 0.1, 0], 0.16);
  for (const x of [-1, 1])
    for (const s of [1, -1])
      k.beam(
        OLD,
        [x * (len / 2 - 0.06), Y - 0.02, 0],
        [x * (len / 2 - 0.06), Y - Math.sin(a) * L, s * D],
        0.13,
      );
}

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

export function door(k, x, z, h = 1.95, w = 1) {
  k.box('wood', DARK, x, h / 2, z, w, h, 0.1);
  for (let i = 0; i < 4; i++)
    k.box('wood', OAK, x + ((i - 1.5) * w) / 4.3, h / 2, z + 0.04, w / 4.6, h - 0.1, 0.08);
  k.beam(OLD, [x - w / 2 - 0.06, 0, z + 0.04], [x - w / 2 - 0.06, h + 0.06, z + 0.04], 0.15);
  k.beam(OLD, [x + w / 2 + 0.06, 0, z + 0.04], [x + w / 2 + 0.06, h + 0.06, z + 0.04], 0.15);
  k.beam(OLD, [x - w / 2 - 0.18, h + 0.06, z + 0.05], [x + w / 2 + 0.18, h + 0.06, z + 0.05], 0.17);
  k.box('metal', IRONC, x + w * 0.3, h * 0.5, z + 0.11, 0.07, 0.1, 0.06);
  k.box('wall', STONEC, x, 0.04, z + 0.35, w + 0.5, 0.14, 0.6);
}

export function win(k, x, y, z, side = 0, w = 0.7, h = 0.72) {
  k.push(x, y, z, side ? Math.PI / 2 : 0);
  k.box('lit', '#1b1814', 0, 0, 0, w, h, 0.06);
  k.glowAt = k.glowAt || [];
  k.glowAt.push(k.at.clone().multiply(new M4().makeTranslation(0, 0, 0.045)));
  k.beam(OLD, [0, -h / 2, 0.06], [0, h / 2, 0.06], 0.05);
  k.beam(OLD, [-w / 2, 0, 0.06], [w / 2, 0, 0.06], 0.05);
  for (const s of [1, -1]) {
    k.beam(OAK, [(s * w) / 2, -h / 2 - 0.08, 0.05], [(s * w) / 2, h / 2 + 0.08, 0.05], 0.11);
    k.beam(OAK, [-w / 2 - 0.1, (s * h) / 2, 0.05], [w / 2 + 0.1, (s * h) / 2, 0.05], 0.11);
    k.box('wood', '#6d7a62', s * (w / 2 + 0.24), 0, 0.06, 0.32, h, 0.05);
  }
  k.pop();
}

export function frame(k, w, d, h, y0) {
  // timbers over plaster, with braces
  k.box('plaster', LIMEW, 0, y0 + h / 2, 0, w - 0.12, h, d - 0.12);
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
}

export function chimney(k, x, z, y0, y1, m = 'wall', tint = STONEC) {
  k.box(m, tint, x, (y0 + y1) / 2, z, 0.85, y1 - y0, 0.75);
  k.box(m, tint, x, y1, z, 1.02, 0.2, 0.92);
  k.box('plain', '#1a1512', x, y1 + 0.11, z, 0.5, 0.04, 0.42);
  k.smokeAt = [x, y1 + 0.3, z];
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
