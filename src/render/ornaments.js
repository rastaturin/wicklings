import * as THREE from 'three';
import { IRONC, OAK, OLD, PALE } from './building-parts.js';
import { rand } from './random.js';

/* ---------- small signs of life on walls and roofs ---------- */
const GILT = '#d9b45c';

const ball = (k, tint, x, y, z, r, sx = 1, sy = 1, sz = 1, material = 'plain') => {
  const g = new THREE.SphereGeometry(r, 8, 6);
  g.scale(sx, sy, sz);
  k.add(material, g, tint, x, y, z);
};

/** The signs of trades, drawn round (0, 0) and seen from both sides */
const EMBLEMS = {
  pretzel(k) {
    for (const s of [1, -1]) {
      k.add('plain', new THREE.TorusGeometry(0.13, 0.045, 6, 14), '#c98a45', s * 0.12, 0.04, 0);
      k.beam('#c98a45', [s * 0.14, -0.08, 0], [-s * 0.08, 0.12, 0], 0.06, 'plain');
    }
    k.add(
      'plain',
      new THREE.TorusGeometry(0.2, 0.045, 6, 14, Math.PI),
      '#c98a45',
      0,
      -0.02,
      0,
      0,
      0,
      Math.PI,
    );
  },
  horseshoe(k) {
    k.add(
      'plain',
      new THREE.TorusGeometry(0.19, 0.05, 5, 16, Math.PI * 1.45),
      '#d5dade',
      0,
      0,
      0,
      0,
      0,
      -0.7,
    );
  },
};

/** The sign of a trade made large, to be read from the other side of the valley. (x, y, z) is its middle. */
export function landmark(k, x, y, z, emblem, size, turn = Math.PI / 4) {
  k.push(x, y, z, turn).scale(size);
  EMBLEMS[emblem](k);
  k.pop();
}

/** Striped cloth over a stall, falling from (x, y, z) at the wall to the front */
export function awning(k, x, y, z, w, deep, colours) {
  const n = Math.round(w / 0.32),
    wide = w / n,
    drop = 0.42;
  for (let i = 0; i < n; i++) {
    const at = x - w / 2 + (i + 0.5) * wide,
      tint = colours[i % colours.length];
    k.box(
      'plain',
      tint,
      at,
      y - drop / 2,
      z + deep / 2,
      wide,
      0.05,
      Math.hypot(deep, drop),
      0,
      Math.atan2(drop, deep),
    );
    k.box('plain', tint, at, y - drop - 0.1, z + deep, wide, 0.24, 0.04);
  }
  for (const s of [1, -1])
    k.rod(
      'wood',
      OAK,
      [x + (s * w) / 2, 0, z + deep - 0.05],
      [x + (s * w) / 2, y - drop, z + deep - 0.05],
      0.05,
    );
}

/** A long banner down a wall, ending in two points */
export function banner(k, x, y, z, w, h, tint, trim = '#ecc667') {
  const cloth = new THREE.Shape(
    [[-w / 2, 0], [w / 2, 0], [w / 2, -h], [0, -h + w * 0.45], [-w / 2, -h]].map((q) => new THREE.Vector2(...q)), // prettier-ignore
  );
  k.add('plain', new THREE.ExtrudeGeometry(cloth, { depth: 0.03, bevelEnabled: false }), tint, x, y, z);
  k.add('plain', new THREE.CylinderGeometry(w * 0.24, w * 0.24, 0.03, 12), trim, x, y - h * 0.38, z + 0.04, 0, Math.PI / 2); // prettier-ignore
  k.rod('wood', OLD, [x - w * 0.65, y + 0.02, z + 0.02], [x + w * 0.65, y + 0.02, z + 0.02], 0.035);
}

/** A pennant on a pole that stands on (x, y, z) */
export function pennant(k, x, y, z, h, tint, long = 1) {
  k.rod('wood', OLD, [x, y, z], [x, y + h, z], 0.035, 0.025);
  const cloth = new THREE.Shape(
    [[0, 0], [0, -0.46], [long, -0.3]].map((q) => new THREE.Vector2(...q)), // prettier-ignore
  );
  k.add('plain', new THREE.ExtrudeGeometry(cloth, { depth: 0.02, bevelEnabled: false }), tint, x, y + h, z, Math.PI / 4 - 0.4); // prettier-ignore
}

/** Somebody made of straw, with arms spread to keep the birds off */
export function scarecrow(k, x, z, turn = 0.5) {
  k.push(x, 0, z, turn);
  k.beam(OLD, [0, -0.3, 0], [0, 1.9, 0], 0.08);
  k.beam(OLD, [-0.8, 1.42, 0], [0.8, 1.46, 0], 0.07);
  k.rod('plain', '#4f7f96', [0, 0.72, 0], [0, 1.52, 0], 0.32, 0.18, 8);
  for (const s of [1, -1]) {
    k.rod('plain', '#4f7f96', [s * 0.12, 1.42, 0], [s * 0.68, 1.42, 0], 0.13, 0.15, 7);
    k.rod('straw', '#e8c878', [s * 0.66, 1.43, 0], [s * 0.92, 1.38, 0], 0.05, 0.12, 6);
  }
  ball(k, '#ecd29a', 0, 1.74, 0, 0.19);
  k.rod('straw', '#d9a94e', [0, 1.84, 0], [0, 1.88, 0], 0.42, 0.4, 12);
  k.rod('straw', '#d9a94e', [0, 1.87, 0], [0, 2.2, 0], 0.22, 0.05, 10);
  k.pop();
}

/** A weathercock */
export function vane(k, x, y, z) {
  k.rod('metal', IRONC, [x, y - 0.2, z], [x, y + 0.75, z], 0.025, 0.018);
  k.push(x, y + 0.42, z, rand(-0.5, 0.2));
  k.rod('metal', GILT, [-0.32, 0, 0], [0.34, 0, 0], 0.018);
  k.add('metal', new THREE.ConeGeometry(0.06, 0.16, 6), GILT, 0.4, 0, 0, 0, 0, -Math.PI / 2);
  const cock = new THREE.Shape(
    [
      [-0.26, 0.34],
      [-0.2, 0.12],
      [-0.06, 0.04],
      [0.1, 0.08],
      [0.17, 0.24],
      [0.25, 0.26],
      [0.17, 0.32],
      [0.14, 0.4],
      [0.07, 0.34],
      [0.04, 0.2],
      [-0.08, 0.2],
      [-0.14, 0.36],
    ].map((q) => new THREE.Vector2(...q)),
  );
  k.add('metal', new THREE.ExtrudeGeometry(cock, { depth: 0.03, bevelEnabled: false }), GILT, 0, 0.3, -0.015);
  k.pop();
}

/** A dove that has settled at (x, y, z) */
export function dove(k, x, y, z, turn = 0, tint = '#eeeae2') {
  k.push(x, y, z, turn);
  ball(k, tint, 0, 0.09, 0, 0.09, 1.5, 0.95, 0.9);
  ball(k, tint, 0.12, 0.19, 0, 0.05);
  k.add('plain', new THREE.ConeGeometry(0.05, 0.2, 5), '#c9c6c2', -0.18, 0.1, 0, 0, 0, Math.PI / 2 - 0.2);
  k.add('plain', new THREE.ConeGeometry(0.014, 0.05, 4), '#d9a05c', 0.18, 0.185, 0, 0, 0, -Math.PI / 2);
  k.pop();
}

/** A cat asleep, or sitting up to look at the street */
export function cat(k, x, y, z, turn = 0, tint = '#c98a4f') {
  k.push(x, y, z, turn);
  ball(k, tint, 0, 0.12, 0, 0.12, 1, 1.25, 0.95);
  ball(k, tint, 0, 0.32, 0.05, 0.08);
  for (const s of [1, -1]) k.add('plain', new THREE.ConeGeometry(0.03, 0.07, 4), tint, s * 0.045, 0.4, 0.04);
  k.add(
    'plain',
    new THREE.TorusGeometry(0.11, 0.025, 5, 10, Math.PI),
    tint,
    0.04,
    0.03,
    0.06,
    0,
    Math.PI / 2,
  );
  ball(k, '#f3ead6', 0, 0.16, 0.08, 0.06);
  k.pop();
}

/** A pair of storks on their nest */
export function storks(k, x, y, z) {
  for (let i = 0; i < 26; i++) {
    const a = rand(Math.PI * 2),
      r = 0.3 + rand(0.12),
      b = a + 1 + rand(0.7),
      up = y + rand(0.22);
    k.rod(
      'wood',
      i % 3 ? OAK : PALE,
      [x + Math.cos(a) * r, up, z + Math.sin(a) * r],
      [x + Math.cos(b) * r, up + rand(-0.03, 0.06), z + Math.sin(b) * r],
      0.02,
      0.014,
      4,
    );
  }
  k.rod('straw', '#cdb27c', [x, y, z], [x, y + 0.16, z], 0.24, 0.34, 9);
  stork(k, x - 0.08, y + 0.16, z, 0.4, 0.42);
  stork(k, x + 0.16, y + 0.08, z + 0.1, -0.5, 0.12);
}

function stork(k, x, y, z, turn, legs) {
  k.push(x, y, z, turn);
  for (const s of [1, -1]) k.rod('plain', '#cf5b3c', [0, 0, s * 0.04], [0, legs, s * 0.04], 0.012, 0.012, 4);
  ball(k, '#f6f2ea', 0, legs + 0.1, 0, 0.13, 1.5, 0.9, 0.85);
  ball(k, '#33302f', -0.16, legs + 0.09, 0, 0.09, 1.5, 0.7, 1);
  k.rod('plain', '#f6f2ea', [0.13, legs + 0.14, 0], [0.22, legs + 0.42, 0], 0.045, 0.03, 6);
  ball(k, '#f6f2ea', 0.23, legs + 0.45, 0, 0.055);
  k.rod('plain', '#cf5b3c', [0.26, legs + 0.45, 0], [0.5, legs + 0.38, 0], 0.02, 0.006, 5);
  k.pop();
}

/** A lantern by the door, on a bracket from the wall at z */
export function doorLight(k, x, y, z) {
  k.rod('metal', IRONC, [x, y + 0.2, z], [x, y + 0.2, z + 0.26], 0.018);
  k.box('lit', '#f0b662', x, y, z + 0.24, 0.1, 0.17, 0.1);
  k.add('metal', new THREE.ConeGeometry(0.11, 0.09, 4), IRONC, x, y + 0.13, z + 0.24, Math.PI / 4);
  k.box('metal', IRONC, x, y - 0.1, z + 0.24, 0.14, 0.03, 0.14);
}

/** A cartwheel leaning on something */
export function wheel(k, x, y, z, ry = 0, r = 0.42) {
  k.push(x, y + r, z, ry, -0.16);
  k.add('wood', new THREE.TorusGeometry(r, 0.045, 5, 18), OAK, 0, 0, 0);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4;
    k.beam(PALE, [-Math.cos(a) * r, -Math.sin(a) * r, 0], [Math.cos(a) * r, Math.sin(a) * r, 0], 0.04);
  }
  k.rod('wood', OLD, [0, 0, -0.08], [0, 0, 0.08], 0.08, 0.07, 8);
  k.pop();
}
