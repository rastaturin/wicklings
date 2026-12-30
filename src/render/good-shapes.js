import * as THREE from 'three';
import { TAU } from '../util/math.js';
import { IRONC, OAK, OLD, PALE } from './building-parts.js';
import { rand } from './random.js';
import { toolShape } from './tool-shapes.js';

/* ---------- goods, small enough to carry ---------- */
export const lumpGeo = (() => {
  const g = new THREE.IcosahedronGeometry(0.17, 0);
  return g;
})();

export const GOOD_SHAPES = {
  log: (k) => {
    k.rod('wood', '#6b533c', [-0.5, 0.1, 0], [0.5, 0.1, 0], 0.1, 0.095, 9);
    for (const s of [1, -1])
      k.rod('wood', '#c9a878', [s * 0.5, 0.1, 0], [s * 0.505, 0.1, 0], 0.082, 0.082, 9);
  },
  firewood: (k) => {
    for (const [y, z] of [
      [0.05, -0.08],
      [0.05, 0.08],
      [0.14, 0],
    ])
      k.rod('wood', '#b08a5c', [-0.2, y, z], [0.2, y, z], 0.055, 0.05, 5);
  },
  plank: (k) => {
    for (let i = 0; i < 2; i++) k.box('wood', '#b8946a', 0, 0.04 + i * 0.06, i * 0.03, 1, 0.045, 0.2);
  },
  stone: (k) => k.add('wall', lumpGeo, '#b5aea2', 0, 0.12, 0, 1, 0.4),
  clay: (k) => k.add('plain', lumpGeo, '#a8694a', 0, 0.12, 0, 2, 0.3),
  coal: (k) => k.add('plain', lumpGeo, '#26262c', 0, 0.12, 0, 3, 0.8),
  ore: (k) => k.add('wall', lumpGeo, '#a0694c', 0, 0.12, 0, 0.4, 1),
  bloom: (k) => k.add('plain', lumpGeo, '#6a4638', 0, 0.12, 0, 1, 1.4),
  sand: (k) => sack(k, '#cdb389', '#e2cfa0'),
  lime: (k) => sack(k, '#b9aa88', '#f4f0e6'),
  flour: (k) => sack(k, '#c7b48c', '#f6eeda'),
  mortar: (k) => {
    k.rod('wood', OAK, [0, 0, 0], [0, 0.26, 0], 0.14, 0.18, 10);
    k.rod('plain', '#b9b3a6', [0, 0.22, 0], [0, 0.25, 0], 0.16, 0.16, 10);
  },
  brick: (k) => {
    for (let i = 0; i < 4; i++)
      k.box('plain', '#a5583f', ((i % 2) - 0.5) * 0.24, 0.05 + (i >> 1) * 0.1, 0, 0.22, 0.09, 0.2);
  },
  glass: (k) => k.box('metal', '#a9cfcb', 0, 0.24, 0, 0.4, 0.46, 0.03, 0.3, -0.2),
  iron: (k) => {
    for (let i = 0; i < 2; i++) k.box('metal', '#8d939b', 0, 0.04, (i - 0.5) * 0.16, 0.36, 0.07, 0.12);
  },
  steel: (k) => {
    for (let i = 0; i < 3; i++) k.box('metal', '#b4c0cc', 0, 0.03 + i * 0.05, 0, 0.42, 0.04, 0.12, i * 0.2);
  },
  gear: (k) => {
    k.add('metal', new THREE.TorusGeometry(0.19, 0.06, 5, 16), '#d9b45c', 0, 0.26, 0);
    k.rod('metal', '#d9b45c', [-0.18, 0.26, 0], [0.18, 0.26, 0], 0.035);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      k.box('metal', '#d9b45c', Math.cos(a) * 0.27, 0.26 + Math.sin(a) * 0.27, 0, 0.08, 0.08, 0.1, 0, 0, a);
    }
  },
  beam: (k) => {
    for (const y of [0.05, 0.25]) k.box('metal', '#59606b', 0, y, 0, 1.3, 0.05, 0.22);
    k.box('metal', '#59606b', 0, 0.15, 0, 1.3, 0.18, 0.06);
  },
  nails: (k) => {
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7;
      k.rod('metal', '#9aa1aa', [Math.cos(a) * 0.05, 0.02, Math.sin(a) * 0.05], [Math.cos(a) * 0.17, 0.3, Math.sin(a) * 0.17], 0.012, 0.03, 5); // prettier-ignore
    }
  },
  tile: (k) => {
    for (let i = 0; i < 4; i++)
      k.box('plain', '#d2553f', 0, 0.04 + i * 0.07, i * 0.02, 0.42, 0.05, 0.3, i * 0.06);
  },
  pipe: (k) => {
    for (const [y, z] of [[0.1, -0.11], [0.1, 0.11], [0.29, 0]]) k.rod('plain', '#cf8157', [-0.4, y, z], [0.4, y, z], 0.1, 0.1, 9); // prettier-ignore
  },
  furniture: (k) => {
    k.box('wood', '#b98a56', 0, 0.42, 0, 0.6, 0.06, 0.42);
    for (const x of [-0.24, 0.24]) for (const z of [-0.15, 0.15]) k.beam(OAK, [x, 0, z], [x, 0.4, z], 0.06);
  },
  clear: (k) => k.box('metal', '#e2fbff', 0, 0.26, 0, 0.44, 0.5, 0.03, 0.3, -0.2),
  copperore: (k) => k.add('wall', lumpGeo, '#4f9a83', 0, 0.12, 0, 0.4, 1),
  copper: (k) => {
    for (let i = 0; i < 2; i++) k.box('metal', '#d27a45', 0, 0.04, (i - 0.5) * 0.16, 0.36, 0.07, 0.12);
  },
  bell: (k) => {
    k.rod('metal', '#d27a45', [0, 0, 0], [0, 0.36, 0], 0.26, 0.12, 12);
    k.add('metal', new THREE.SphereGeometry(0.12, 10, 6), '#d27a45', 0, 0.36, 0);
  },
  glow: (k) => crystal(k, 0.5),
  berry: (k) => {
    basketShape(k);
    for (let i = 0; i < 12; i++)
      k.add(
        'plain',
        new THREE.IcosahedronGeometry(0.05, 1),
        '#8f2744',
        rand(-0.13, 0.13),
        0.23 + rand(0.04),
        rand(-0.13, 0.13),
      );
  },
  grain: (k) => {
    for (let i = 0; i < 12; i++) {
      const a = i * 0.52;
      k.rod(
        'straw',
        '#d9b765',
        [Math.cos(a) * 0.04, 0, Math.sin(a) * 0.04],
        [Math.cos(a) * 0.15, 0.62 + rand(0.08), Math.sin(a) * 0.15],
        0.018,
        0.03,
        4,
      );
    }
    k.rod('straw', '#8d6f3c', [0, 0.26, 0], [0, 0.31, 0], 0.1, 0.1, 8);
  },
  bread: (k) => {
    basketShape(k);
    for (const [x, z] of [
      [-0.06, -0.05],
      [0.07, 0],
      [-0.02, 0.08],
    ])
      k.add('plain', new THREE.SphereGeometry(0.1, 9, 6), '#b9793a', x, 0.24, z, x * 9);
  },
  ladder: (k) => {
    for (const s of [1, -1]) k.beam(OAK, [-0.6, 0.06, s * 0.14], [0.6, 0.06, s * 0.14], 0.045);
    for (let i = 0; i < 5; i++)
      k.rod('wood', PALE, [-0.48 + i * 0.24, 0.06, -0.14], [-0.48 + i * 0.24, 0.06, 0.14], 0.02, 0.02, 5);
  },
  torch: (k) => {
    for (const s of [1, -1]) {
      k.rod('wood', OAK, [s * 0.05, 0, 0], [s * 0.12, 0.5, 0], 0.025, 0.03, 5);
      k.rod('plain', '#2a1d14', [s * 0.12, 0.45, 0], [s * 0.135, 0.6, 0], 0.045, 0.04, 6);
    }
  },
  barrow: (k) => barrowShape(k),
  lens: (k) => {
    k.add('metal', new THREE.TorusGeometry(0.24, 0.04, 7, 18), '#b79245', 0, 0.28, 0);
    k.add('metal', new THREE.SphereGeometry(0.22, 14, 8), '#bfe0da', 0, 0.28, 0);
  },
};

for (const t of ['pick1', 'pick2', 'pick3', 'axe', 'hammer', 'scythe'])
  GOOD_SHAPES[t] = (k) => {
    k.push(-0.4, 0.06, 0, Math.PI / 2, Math.PI / 2, 0);
    toolShape(k, t);
    k.pop();
  };

function sack(k, bag, fill) {
  k.add(
    'plaster',
    new THREE.LatheGeometry(
      [
        [0, 0],
        [0.17, 0.01],
        [0.2, 0.14],
        [0.16, 0.3],
        [0.13, 0.34],
        [0.15, 0.37],
      ].map((q) => new THREE.Vector2(...q)),
      10,
    ),
    bag,
  );
  k.add('plain', new THREE.SphereGeometry(0.13, 9, 5, 0, TAU, 0, Math.PI / 2), fill, 0, 0.33, 0);
}

function basketShape(k) {
  k.add('straw', new THREE.CylinderGeometry(0.21, 0.16, 0.22, 11, 1, true), '#a88552', 0, 0.11, 0);
  k.add('straw', new THREE.CylinderGeometry(0.16, 0.16, 0.02, 11), '#7d613a', 0, 0.02, 0);
  k.add('straw', new THREE.TorusGeometry(0.21, 0.022, 5, 14), '#8d6f43', 0, 0.22, 0, 0, Math.PI / 2);
}

export function crystal(k, s) {
  for (const [x, z, h, a] of [
    [0, 0, 1.1, 0],
    [-0.22, 0.1, 0.75, 0.35],
    [0.2, 0.12, 0.65, -0.4],
    [0.05, -0.22, 0.8, 0.1],
  ]) {
    k.push(x * s, 0, z * s, 0, a * 0.4, a);
    k.add('gem', new THREE.CylinderGeometry(0.13 * s, 0.16 * s, h * s, 6), '#5fb3a8', 0, (h * s) / 2, 0);
    k.add('gem', new THREE.ConeGeometry(0.13 * s, 0.24 * s, 6), '#a9e6da', 0, h * s + 0.12 * s, 0);
    k.pop();
  }
}

export function barrowShape(k) {
  k.box('wood', PALE, 0, 0.42, 0.28, 0.56, 0.06, 0.72);
  for (const s of [1, -1]) {
    k.box('wood', OAK, s * 0.29, 0.55, 0.28, 0.05, 0.28, 0.78, 0, 0, s * -0.2);
    k.beam(OAK, [s * 0.2, 0.38, 0.85], [s * 0.26, 0.66, -0.62], 0.055);
    k.beam(OLD, [s * 0.22, 0.4, 0.05], [s * 0.24, 0.02, -0.02], 0.055);
  }
  k.box('wood', OAK, 0, 0.55, 0.66, 0.56, 0.28, 0.05);
  k.add('wood', new THREE.TorusGeometry(0.2, 0.04, 6, 16), OLD, 0, 0.22, 0.92, Math.PI / 2);
  k.rod('metal', IRONC, [-0.12, 0.22, 0.92], [0.12, 0.22, 0.92], 0.03, 0.03, 6);
}
