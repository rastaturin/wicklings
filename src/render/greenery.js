import * as THREE from 'three';
import { rig } from './leaves.js';
import { rand } from './random.js';
import { V3, color } from './three-helpers.js';

/* ---------- what grows on walls, in window boxes and along the fence ---------- */
const LEAF = ['#5f7d42', '#8fa85c'];
const BLOOMS = [
  ['#d8756a', '#f0d9a0', '#e9e2d6'],
  ['#e6b65c', '#d98a6a', '#f2ead8'],
  ['#c58bb0', '#e9e2d6', '#8f8fc4'],
  ['#d46a6a', '#e8a0a0', '#f2ead8'],
  ['#8f8fc4', '#e6c86c', '#e9e2d6'],
];

const spray = (p, n, s, [dark, light] = LEAF) => {
  const [u, v] = rig(
    n
      .clone()
      .add(new V3(rand(-0.5, 0.5), rand(-0.2, 0.6), rand(-0.5, 0.5)))
      .normalize(),
  );
  return { p, u, v, n, s, c: color(dark).lerp(color(light), rand()) };
};

const flower = (k, x, y, z, tint, r = 0.05) =>
  k.add('plain', new THREE.IcosahedronGeometry(r, 0), tint, x, y, z);

const pickOne = (list) => list[(rand() * list.length) | 0];

/** Ivy and roses up a wall that looks to the south at z, from x on both sides, up to h */
export function climber(k, x, z, w, h, look = 0) {
  const list = [];
  for (let i = 0; i < w * h * 11; i++) {
    const up = rand() ** 1.25,
      wide = w * (0.75 - 0.45 * up + 0.25 * Math.sin(up * 7)),
      p = new V3(x + rand(-0.5, 0.5) * wide, 0.1 + up * h, z + rand(0.05, 0.2));
    list.push(spray(p, new V3(rand(-0.4, 0.4), 0.55, 1).normalize(), rand(0.28, 0.46)));
    if (i % 3 === 0) flower(k, p.x, p.y, z + 0.24, pickOne(BLOOMS[look % 5]), 0.045);
  }
  k.leaves(list);
}

/** Flowers in a box, w wide */
export function blossom(k, x, y, z, w, look = 0) {
  const list = [];
  for (let i = 0; i < w * 12; i++) {
    const at = x + rand(-0.5, 0.5) * w;
    list.push(
      spray(new V3(at, y + rand(0.02, 0.12), z + rand(-0.06, 0.1)), new V3(0, 0.8, 0.6), rand(0.16, 0.26)),
    );
    flower(k, at + rand(-0.05, 0.05), y + rand(0.1, 0.24), z + rand(-0.04, 0.14), pickOne(BLOOMS[look % 5]));
  }
  k.leaves(list);
}

/** A round bush r wide, in bloom if it has a look */
export function bush(k, x, z, r, look = -1) {
  const list = [];
  for (let i = 0; i < 9 + r * 26; i++) {
    const n = new V3(rand(-1, 1), rand(-0.1, 1), rand(-1, 1)).normalize(),
      p = new V3(x + n.x * r * 0.75, r * 0.5 + n.y * r * 0.62, z + n.z * r * 0.75);
    list.push(
      spray(
        p,
        n
          .clone()
          .setY(n.y + 0.5)
          .normalize(),
        r * rand(0.75, 1.1),
      ),
    );
    if (look >= 0 && i % 2)
      flower(k, x + n.x * r, r * 0.55 + n.y * r * 0.85, z + n.z * r, pickOne(BLOOMS[look % 5]), 0.055);
  }
  k.leaves(list);
}

/** Small weeds and daisies, at each [x, z] */
export function weeds(k, spots) {
  const list = [];
  for (const [x, z] of spots) {
    for (let i = 0; i < 3; i++) {
      const n = new V3(rand(-1, 1), 1.2, rand(-1, 1)).normalize();
      list.push(
        spray(new V3(x + rand(-0.1, 0.1), rand(0.04, 0.12), z + rand(-0.1, 0.1)), n, rand(0.2, 0.32)),
      );
    }
    if (rand() > 0.65)
      flower(k, x + rand(-0.08, 0.08), rand(0.14, 0.2), z + rand(-0.08, 0.08), '#f2ead8', 0.035);
  }
  k.leaves(list);
}

/** Rows of something green for the kitchen */
export function kitchenBed(k, x, z, w, d) {
  k.box('plain', '#86664a', x, 0.03, z, w, 0.12, d);
  const list = [],
    rows = Math.max(1, Math.round(d / 0.4));
  for (let r = 0; r < rows; r++)
    for (let i = 0; i < w / 0.26; i++) {
      const n = new V3(rand(-0.5, 0.5), 1, rand(-0.5, 0.5)).normalize(),
        p = new V3(x - w / 2 + 0.13 + i * 0.26, 0.17, z - d / 2 + ((r + 0.5) * d) / rows);
      for (let q = 0; q < 2; q++)
        list.push(spray(p, n, rand(0.24, 0.34), r % 2 ? ['#6f8f56', '#a9c077'] : ['#5b7f58', '#86a584']));
    }
  k.leaves(list);
}
