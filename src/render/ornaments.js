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

/** What hangs under the arm of a trade sign, drawn round (0, 0) and seen from both sides */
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
      'metal',
      new THREE.TorusGeometry(0.19, 0.05, 5, 16, Math.PI * 1.45),
      '#8f959d',
      0,
      0,
      0,
      0,
      0,
      -0.7,
    );
  },
  sheaf(k) {
    for (let i = -3; i <= 3; i++)
      k.rod('straw', '#e3bf6d', [i * 0.02, -0.24, 0], [i * 0.075, 0.24, 0], 0.02, 0.045, 5);
    k.rod('straw', '#a9824a', [0, -0.05, 0], [0, 0.0, 0], 0.09, 0.09, 8);
  },
  mug(k) {
    k.rod('wood', PALE, [0, -0.18, 0], [0, 0.14, 0], 0.14, 0.12, 10);
    k.rod('plain', '#f6efdf', [0, 0.14, 0], [0, 0.21, 0], 0.14, 0.1, 10);
    k.add('wood', new THREE.TorusGeometry(0.09, 0.025, 5, 10), OLD, 0.16, -0.02, 0);
  },
};

/** A sign on an iron arm, standing out from the front wall at (x, z) */
export function sign(k, x, y, z, emblem) {
  k.rod('metal', IRONC, [x, y + 0.36, z], [x, y + 0.36, z + 0.85], 0.025);
  k.rod('metal', IRONC, [x, y - 0.02, z], [x, y + 0.36, z + 0.5], 0.018);
  k.push(x, y, z + 0.52, Math.PI / 4); // half towards whoever looks from the south-east
  k.add('wood', new THREE.CylinderGeometry(0.33, 0.33, 0.05, 18), '#e9dcc0', 0, 0, 0, 0, Math.PI / 2);
  k.add('wood', new THREE.TorusGeometry(0.33, 0.03, 5, 20), OLD, 0, 0, 0);
  for (const s of [1, -1]) {
    k.push(0, 0, s * 0.06);
    EMBLEMS[emblem](k);
    k.pop();
  }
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
