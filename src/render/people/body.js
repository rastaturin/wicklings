import * as THREE from 'three';
import { TAU } from '../../util/math.js';
import { M4, V3, color } from '../three-helpers.js';

// People: smooth jointed bodies whose feet are planted in the world and stay there until they step.
const SKIN = ['#c18d6c', '#d3a283', '#8c5f45', '#a97a59'];
const HAIR = ['#33241a', '#5b4028', '#8a6438', '#241f1e', '#8f887f', '#6d3a20'];

const CLOTH = {
  wool: '#6b6050',
  blue: '#48617a',
  green: '#5a663d',
  rust: '#8a4d33',
  linen: '#c4b594',
  plum: '#66505f',
  hide: '#6b4a30',
  slate: '#565c62',
  ochre: '#a07a3c',
};

const DRESS = [
  ['linen', 'hide', 'wool'],
  ['blue', 'linen', 'slate'],
  ['green', 'wool', 'hide'],
  ['ochre', 'linen', 'wool'],
  ['plum', 'linen', 'slate'],
  ['rust', 'hide', 'wool'],
  ['slate', 'linen', 'hide'],
  ['linen', 'green', 'wool'],
  ['blue', 'hide', 'wool'],
];

// A smooth tube through rings of [y, half width, half depth, forward, colour]
export function loft(rings, seg = 12, cap = true) {
  const P = [],
    C = [],
    I = [],
    U = [];
  rings.forEach(([y, rx, rz, z0 = 0, c, x0 = 0]) => {
    const q = c instanceof THREE.Color ? c : color(c);
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * TAU;
      P.push(x0 + Math.cos(a) * rx, y, z0 + Math.sin(a) * rz);
      C.push(q.r, q.g, q.b);
      U.push((i / seg) * 1.5, y * 3);
    }
  });
  const n = seg + 1;
  for (let j = 0; j < rings.length - 1; j++)
    for (let i = 0; i < seg; i++) {
      const a = j * n + i,
        b = a + n;
      I.push(a, b, a + 1, a + 1, b, b + 1);
    }
  if (rings[0][0] > rings[rings.length - 1][0])
    for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]];
  if (cap)
    for (const j of [0, rings.length - 1]) {
      const [y, , , z0 = 0, c, x0 = 0] = rings[j],
        q = c instanceof THREE.Color ? c : color(c),
        k = P.length / 3,
        up = rings[rings.length - 1][0] > rings[0][0] === j > 0;
      P.push(x0, y, z0);
      C.push(q.r, q.g, q.b);
      U.push(0.5, 0.5);
      for (let i = 0; i < seg; i++)
        up ? I.push(k, j * n + i + 1, j * n + i) : I.push(k, j * n + i, j * n + i + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  const O = g.attributes.normal;
  for (let j = 0; j < rings.length; j++) {
    const a = j * n,
      b = a + seg,
      v = new V3(O.getX(a) + O.getX(b), O.getY(a) + O.getY(b), O.getZ(a) + O.getZ(b)).normalize();
    O.setXYZ(a, v.x, v.y, v.z);
    O.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

/** @param {any[][]} list */
export function fuse(list) {
  // [geometry, x, y, z, rx, ry, rz, colour]
  const out = { position: [], normal: [], color: [], uv: [] };
  for (const [g0, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, c] of list) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone();
    g.applyMatrix4(new M4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z));
    const n = g.attributes.position.count;
    out.position.push(...g.attributes.position.array);
    out.normal.push(...g.attributes.normal.array);
    if (g.attributes.color && !c) out.color.push(...g.attributes.color.array);
    else {
      const q = color(c || '#fff');
      for (let i = 0; i < n; i++) out.color.push(q.r, q.g, q.b);
    }
    for (let i = 0; i < n; i++)
      out.uv.push(
        g.attributes.uv ? g.attributes.uv.getX(i) : 0,
        g.attributes.uv ? g.attributes.uv.getY(i) : 0,
      );
  }
  const g = new THREE.BufferGeometry();
  for (const [k, s] of /** @type {[string, number][]} */ ([
    ['position', 3],
    ['normal', 3],
    ['color', 3],
    ['uv', 2],
  ]))
    g.setAttribute(k, new THREE.Float32BufferAttribute(out[k], s));
  return g;
}

export const ball = (r, a = 12, b = 9) => new THREE.SphereGeometry(r, a, b);
const dim = (c, k) => color(c).multiplyScalar(k);
export const THIGH = 0.43;
export const SHIN = 0.42;
export const ANKLE = 0.075;
export const HIP = 0.9;
export const UPPER = 0.29;
export const FORE = 0.27;
export const SPINE = 0.5;
const hide = '#4a3322'; // belts and boots
const bodies = {};

/** How the nth person looks */
function lookOf(n) {
  const woman = n % 2 === 1,
    [shirt, over, legs] = DRESS[n % 9].map((name) => CLOTH[name]);
  return {
    n,
    woman,
    skin: SKIN[(n * 5 + 1) % 4],
    hair: n % 9 === 6 ? HAIR[4] : HAIR[[1, 2, 0, 5, 3][n % 5]],
    topC: shirt,
    vest: over,
    legC: legs,
    /** how broad they are */
    s: [1, 0.95, 1.1, 1, 0.93, 1.05, 0.97][(n * 3) % 7],
    /** half the width of the shoulders */
    sh: woman ? 0.165 : 0.195,
  };
}

/** The parts of one person, by how they look. Each part starts at the joint it hangs from. */
export function body(n) {
  if (bodies[n]) return bodies[n];
  const look = lookOf(n),
    parts = {
      torso: torso(look),
      skirt: skirt(look),
      head: head(look),
      arm: upperArm(look),
      fore: forearm(look),
      thigh: thigh(look),
      shin: shin(look),
      foot: foot(),
    };
  for (const name in parts) if (parts[name].index) parts[name] = parts[name].toNonIndexed();
  return (bodies[n] = {
    ...parts,
    woman: look.woman,
    tall: [1, 0.95, 1.03, 0.94, 0.99, 0.97, 1.02][n % 7],
    shoulder: look.sh * 0.92,
  });
}

/** From the hips at 0 to the collar, with a waistcoat or bodice over the shirt */
function torso({ woman, s, sh, topC, vest, skin }) {
  const bust = woman ? 0.125 : 0.118;
  return fuse([
    [
      loft(
        [
          [-0.1, 0.15 * s, 0.115 * s, 0, topC],
          [0, 0.158 * s, 0.118 * s, 0, topC],
          [0.09, 0.14 * s, 0.105 * s, 0, vest],
          [0.2, 0.142 * s, 0.106 * s, 0.004, vest],
          [0.33, 0.165 * s, bust * s, 0.012, vest],
          [0.42, sh * 0.97 * s, 0.108 * s, 0.002, vest],
          [0.475, sh * 0.86, 0.092, -0.004, topC],
          [0.51, 0.1, 0.068, -0.004, topC],
          [0.535, 0.058, 0.055, 0, skin],
          [0.6, 0.05, 0.052, 0.008, skin],
        ],
        16,
      ),
    ],
    [
      loft(
        [
          [0.055, 0.156 * s, 0.12 * s, 0, hide],
          [0.105, 0.15 * s, 0.116 * s, 0, hide],
        ],
        16,
        false,
      ),
    ],
    [new THREE.BoxGeometry(0.05, 0.045, 0.02), 0, 0.08, 0.12 * s, 0, 0, 0, '#c9a24a'],
    [new THREE.BoxGeometry(0.075, 0.09, 0.05), 0.13 * s, 0.02, 0.07, 0, 0.7, 0, hide],
    [ball(0.062, 10, 8), sh * 0.86, 0.43, -0.004, 0, 0, 0, topC],
    [ball(0.062, 10, 8), -sh * 0.86, 0.43, -0.004, 0, 0, 0, topC],
  ]);
}

/** Skirt or tunic hem, hung from the belt and pushed out by the legs */
function skirt({ woman, s, topC }) {
  const len = woman ? 0.62 : 0.2;
  return fuse([
    [
      loft(
        [
          [0.06, 0.155 * s, 0.12 * s, 0, topC],
          [-0.06, 0.178 * s, 0.145 * s, 0, topC],
          [-len * 0.55, 0.19 * s, 0.165 * s, 0, topC],
          [-len, (woman ? 0.225 : 0.195) * s, (woman ? 0.21 : 0.172) * s, 0, dim(topC, 0.86)],
        ],
        18,
        false,
      ),
    ],
    ...(woman
      ? [
          [
            loft(
              [
                [0.04, 0.1, 0.012, 0.128 * s, CLOTH.linen],
                [-0.2, 0.115, 0.012, 0.17 * s, CLOTH.linen],
                [-0.46, 0.125, 0.012, 0.195 * s, CLOTH.linen],
              ],
              8,
            ),
          ],
        ]
      : []),
  ]);
}

/** Skull, jaw, nose, brow, ears, eyes and hair */
function head({ n, woman, skin, hair }) {
  /** @type {any[][]} */
  const H = [
    [
      loft(
        [
          [-0.02, 0.035, 0.04, 0.012, skin],
          [0.0, 0.058, 0.066, 0.018, skin],
          [0.045, 0.072, 0.084, 0.012, skin],
          [0.1, 0.08, 0.094, 0.004, skin],
          [0.15, 0.078, 0.092, -0.002, skin],
          [0.19, 0.06, 0.072, -0.004, skin],
          [0.212, 0.03, 0.036, -0.004, skin],
        ],
        16,
      ),
    ],
    [new THREE.ConeGeometry(0.014, 0.042, 6), 0, 0.078, 0.1, -0.5, 0, 0, dim(skin, 0.95).getStyle()],
    [new THREE.BoxGeometry(0.034, 0.007, 0.006), 0, 0.036, 0.083, 0, 0, 0, '#8a4f43'],
  ];
  for (const q of [1, -1]) {
    H.push(
      [ball(0.019, 7, 6), q * 0.079, 0.085, -0.004, 0, 0, 0, skin],
      [ball(0.0105, 8, 6), q * 0.03, 0.1, 0.082, 0, 0, 0, '#efe7dc'],
      [ball(0.0072, 7, 6), q * 0.03, 0.1, 0.0895, 0, 0, 0, '#2a1c14'],
      [new THREE.BoxGeometry(0.03, 0.007, 0.012), q * 0.031, 0.122, 0.088, 0, q * 0.2, 0, hair],
    );
  }
  H.push([
    loft(
      [
        [0.09, 0.083, 0.055, -0.048, hair],
        [0.13, 0.09, 0.088, -0.018, hair],
        [0.175, 0.083, 0.095, -0.008, hair],
        [0.212, 0.055, 0.066, -0.008, hair],
        [0.23, 0.015, 0.018, -0.008, hair],
      ],
      16,
    ),
  ]);
  if (woman)
    H.push([
      loft(
        [
          [0.17, 0.083, 0.06, -0.045, hair],
          [0.09, 0.092, 0.055, -0.05, hair],
          [0, 0.088, 0.045, -0.055, hair],
          [-0.08, 0.07, 0.036, -0.06, dim(hair, 0.85)],
          [-0.14, 0.03, 0.02, -0.062, dim(hair, 0.8)],
        ],
        14,
      ),
    ]);
  else if (n % 3 !== 2)
    H.push([
      loft(
        [
          [0.06, 0.07, 0.03, 0.058, hair],
          [0.02, 0.062, 0.042, 0.05, hair],
          [-0.03, 0.042, 0.034, 0.05, hair],
          [-0.07, 0.012, 0.012, 0.052, dim(hair, 0.9)],
        ],
        12,
      ),
    ]);
  return fuse(H);
}

function upperArm({ s, topC }) {
  return loft(
    [
      [0.01, 0.048 * s, 0.05 * s, 0, topC],
      [-0.1, 0.046 * s, 0.048 * s, 0, topC],
      [-UPPER, 0.039, 0.041, 0, topC],
      [-UPPER - 0.02, 0.034, 0.036, 0, topC],
    ],
    10,
  );
}

/** With the hand */
function forearm({ topC, skin }) {
  return fuse([
    [
      loft(
        [
          [0.02, 0.038, 0.04, 0, topC],
          [-0.08, 0.04, 0.041, 0, topC],
          [-0.18, 0.034, 0.036, 0, dim(topC, 0.85)],
          [-0.185, 0.026, 0.028, 0, skin],
          [-FORE + 0.01, 0.021, 0.024, 0, skin],
        ],
        10,
      ),
    ],
    [
      loft(
        [
          [-FORE + 0.02, 0.02, 0.026, 0, skin],
          [-FORE - 0.03, 0.021, 0.037, 0.004, skin],
          [-FORE - 0.075, 0.017, 0.03, 0.008, skin],
          [-FORE - 0.095, 0.008, 0.014, 0.01, skin],
        ],
        8,
      ),
    ],
    [new THREE.CapsuleGeometry(0.0095, 0.035, 3, 6), 0, -FORE - 0.025, 0.042, 0.5, 0, 0, skin],
  ]);
}

function thigh({ s, legC }) {
  return loft(
    [
      [0.03, 0.078 * s, 0.084 * s, 0, legC],
      [-0.1, 0.078 * s, 0.082 * s, 0, legC],
      [-0.28, 0.06, 0.063, 0.004, legC],
      [-THIGH - 0.02, 0.05, 0.054, 0.004, legC],
    ],
    10,
  );
}

/** With the top of the boot */
function shin({ legC }) {
  return loft(
    [
      [0.03, 0.05, 0.054, 0.002, legC],
      [-0.05, 0.052, 0.058, -0.006, legC],
      [-0.12, 0.057, 0.063, -0.01, hide],
      [-0.24, 0.052, 0.056, -0.006, hide],
      [-SHIN - 0.01, 0.041, 0.046, 0, hide],
    ],
    10,
  );
}

function foot() {
  return fuse([
    [
      loft(
        [
          [0.04, 0.04, 0.046, -0.004, hide],
          [0, 0.043, 0.066, 0.012, hide],
          [-0.035, 0.046, 0.1, 0.038, hide],
          [-0.058, 0.048, 0.118, 0.05, hide],
        ],
        12,
      ),
    ],
    [
      loft(
        [
          [-0.054, 0.05, 0.122, 0.05, '#22160e'],
          [-ANKLE, 0.05, 0.122, 0.05, '#22160e'],
        ],
        12,
      ),
    ],
  ]);
}
