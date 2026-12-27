import * as THREE from 'three';
import { rand } from './random.js';
import { V3 } from './three-helpers.js';

/* ---------- sprays of leaves, for trees, bushes and whatever climbs a wall ---------- */

/** aCard is a number from 0 to 1 for each spray, so that a tree can lose some of them */
export function cards(list) {
  // flat sprays, shaded as if they were one round crown
  const n = list.length,
    P = new Float32Array(n * 18),
    O = new Float32Array(n * 18),
    U = new Float32Array(n * 12),
    C = new Float32Array(n * 18),
    K = new Float32Array(n * 6),
    v = new V3(),
    q = [
      [-0.5, -0.5],
      [0.5, -0.5],
      [0.5, 0.5],
      [-0.5, -0.5],
      [0.5, 0.5],
      [-0.5, 0.5],
    ];
  list.forEach((c, i) => {
    K.fill(rand(), i * 6, i * 6 + 6);
    q.forEach(([a, b], k) => {
      v.copy(c.p)
        .addScaledVector(c.u, a * c.s)
        .addScaledVector(c.v, b * c.s);
      const o = i * 18 + k * 3;
      P[o] = v.x;
      P[o + 1] = v.y;
      P[o + 2] = v.z;
      O[o] = c.n.x;
      O[o + 1] = c.n.y;
      O[o + 2] = c.n.z;
      U[i * 12 + k * 2] = a + 0.5;
      U[i * 12 + k * 2 + 1] = b + 0.5;
      C[o] = c.c.r;
      C[o + 1] = c.c.g;
      C[o + 2] = c.c.b;
    });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(O, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setAttribute('aCard', new THREE.BufferAttribute(K, 1));
  return g;
}

export function rig(n) {
  const u = new V3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).cross(n).normalize();
  return [u, n.clone().cross(u).normalize()];
}
