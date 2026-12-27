import * as THREE from 'three';
import { TAU, hash } from '../util/math.js';
import {
  BRICKC,
  IRONC,
  OAK,
  OLD,
  PALE,
  STONEC,
  anvil,
  base,
  chimney,
  fence,
  flags,
  footRing,
  footStones,
  posts,
  stone,
  turned,
} from './building-parts.js';
import { blossom, climber, weeds } from './greenery.js';
import { HOME_VARIANTS, homePlans } from './home-plans.js';
import { Kit } from './kit.js';
import { door, farWindows, peephole, win } from './openings.js';
import { doorLight, dove, sign, storks, vane, wheel } from './ornaments.js';
import { rand, visualRandom } from './random.js';
import { brow, cone, roof } from './roofs.js';
import { toolOn } from './tool-shapes.js';
import { bare, frame, gabledRoof, truss } from './walls.js';

const WEST = -Math.PI / 2;

/** A small open turret with a bell in it, astride a ridge */
function bellTurret(k, x, y, z) {
  k.box('wood', OAK, x, y + 0.05, z, 0.8, 0.5, 0.8);
  for (const s of [1, -1])
    for (const t of [1, -1])
      k.beam(OAK, [x + s * 0.32, y + 0.2, z + t * 0.32], [x + s * 0.32, y + 1, z + t * 0.32], 0.09);
  k.add('metal', turned([[0.21, 0], [0.15, 0.12], [0.12, 0.28], [0.02, 0.34]], 12), '#d9b45c', x, y + 0.5, z); // prettier-ignore
  k.push(x, 0, z);
  cone(k, 0.68, y + 0.98, 0.85, 5);
  vane(k, 0, y + 1.85, 0);
  k.pop();
}

/** Grass and daisies on a roof of turf */
function turf(k, w, d, y, h) {
  const angle = Math.atan2(h, d / 2);
  for (const s of [1, -1]) {
    k.push(0, y + h + 0.32, 0, s > 0 ? 0 : Math.PI, angle);
    const long = Math.hypot(h, d / 2) + 0.4;
    weeds(
      k,
      Array.from({ length: 70 }, () => [rand(-0.5, 0.5) * (w + 0.6), 0.1 + rand(long)]),
    );
    k.pop();
  }
}

function antlers(k, x, y, z) {
  k.box('wood', OLD, x, y, z, 0.2, 0.3, 0.06);
  for (const s of [1, -1]) {
    k.rod('plain', '#e6dac0', [x + s * 0.05, y + 0.08, z], [x + s * 0.32, y + 0.3, z + 0.12], 0.03, 0.02, 5);
    k.rod(
      'plain',
      '#e6dac0',
      [x + s * 0.32, y + 0.3, z + 0.12],
      [x + s * 0.3, y + 0.58, z + 0.1],
      0.02,
      0.008,
      5,
    );
    k.rod(
      'plain',
      '#e6dac0',
      [x + s * 0.2, y + 0.2, z + 0.08],
      [x + s * 0.16, y + 0.45, z + 0.1],
      0.018,
      0.007,
      5,
    );
  }
}

/* Every plan stands with its door to the south (+z) and the middle of its plot at 0. */
const PLANS = {
  ...homePlans,
  hearth(k) {
    // the hall everybody shares: a porch for the door, a bell on the roof, and storks at the end of it
    const wash = '#f8f0dd',
      straw = '#e3c88f';
    k.push(0, 0, -0.2);
    base(k, 6, 3.5, 0.6);
    frame(k, 6, 3.5, 1.85, 0.6, wash, 1);
    gabledRoof(k, 6, 3.5, 2.4, 2.75, { cover: 'straw', wash, hip: 1.35, over: 0.34, straw });
    k.pop();
    k.push(0, 0, 1.25, WEST);
    frame(k, 1.8, 2.3, 2.3, 0.1, wash, 2);
    gabledRoof(k, 1.8, 2.3, 2.35, 1.65, { cover: 'straw', wash, over: 0.34, straw });
    k.pop();
    door(k, 0, 2.18, 2.1, 1.2, '#c98a5c');
    peephole(k, 0, 3.0, 2.14, 0, 0.42, 0.6);
    doorLight(k, 0.86, 1.75, 2.17);
    for (const x of [-2.05, 2.05]) {
      win(k, x, 1.55, 1.57, 0, 0.85, 0.8, '#7fa2ab');
      k.box('wood', '#a9835c', x, 0.98, 1.75, 1, 0.17, 0.2);
      blossom(k, x, 1.08, 1.77, 0.95, x > 0 ? 0 : 3);
      k.box('plaster', wash, x, 3.05, 1.05, 0.9, 0.8, 1.1);
      win(k, x, 3.08, 1.62, 0, 0.6, 0.48, '');
      brow(k, x, 2.86, 1.6, 1.15, 0.64, 1.9, straw);
    }
    for (const z of [-1, 0.6]) win(k, 3.02, 1.6, z, 1, 0.7, 0.78, '#7fa2ab');
    peephole(k, 3.0, 3.0, -0.2, 1, 0.42, 0.6);
    farWindows(
      k,
      [
        [-2.1, 1.6, 1.97],
        [0, 1.6, 1.97],
        [2.1, 1.6, 1.97],
      ],
      [
        [3.02, 1.6, 0.9],
        [3.02, 1.6, -0.5],
      ],
      '#7fa2ab',
    );
    chimney(k, -1.75, -1, 2.6, 6.0);
    bellTurret(k, 0.3, 5.05, -0.2);
    storks(k, 1.6, 5.25, -0.2);
    climber(k, -1.3, 1.58, 0.5, 2.1);
    k.box('wood', OAK, 2.05, 0.42, 2.1, 1.5, 0.08, 0.36);
    for (const x of [1.45, 2.65]) k.beam(OLD, [x, 0, 2.1], [x, 0.4, 2.1], 0.1);
    k.rod('wood', OAK, [-2.9, 0, 2.05], [-2.9, 0.8, 2.05], 0.32, 0.32, 12);
    for (const y of [0.2, 0.56])
      k.rod('metal', IRONC, [-2.9, y, 2.05], [-2.9, y + 0.07, 2.05], 0.335, 0.335, 12);
  },
  wood(k) {
    base(k, 3.6, 2.8, 0.3);
    win(k, 1.95, 1.35, 0, 1, 0.6, 0.6, '#8fa36a');
    for (let i = 0; i < 8; i++) {
      const y = 0.28 + i * 0.25,
        log = i % 3 ? '#a3825f' : '#947253';
      for (const s of [1, -1]) {
        if (s < 0 || i > 6) k.rod('wood', log, [-2.05, y, s * 1.4], [2.05, y, s * 1.4], 0.14, 0.13, 8);
        else {
          k.rod('wood', log, [-2.05, y, 1.4], [-0.55, y, 1.4], 0.14, 0.13, 8);
          k.rod('wood', log, [0.55, y, 1.4], [2.05, y, 1.4], 0.13, 0.14, 8);
        }
        k.rod('wood', log, [s * 1.8, y + 0.12, -1.65], [s * 1.8, y + 0.12, 1.65], 0.14, 0.13, 8);
      }
    }
    k.box('plain', '#17110d', 0, 1.1, 0, 3.4, 2, 2.6);
    gabledRoof(k, 3.7, 2.8, 2.3, 1.45, { cover: 'straw', boards: true, straw: '#93a262' });
    turf(k, 3.7, 2.8, 2.3, 1.45);
    door(k, 0, 1.42, 1.85, 0.95, '#8f7350', '');
    antlers(k, 0, 2.42, 1.62);
    chimney(k, -1.1, -0.5, 2.3, 4.4);
    k.smokeAt = undefined; // nobody lives here
    k.rod('wood', PALE, [2.05, 0, 1.7], [2.05, 0.42, 1.7], 0.3, 0.28, 10);
    toolOn(k, 'axe', 2.0, 0.4, 1.7, 0.6, 0, -0.5);
    wheel(k, -1.45, 0, 1.68, 0.1, 0.4);
  },
  mine(k) {
    for (const [x, z] of [
      [-0.9, -1.9],
      [0.9, -1.9],
      [0, -3.3],
    ])
      k.beam(OAK, [x, -0.6, z], [0, 2.5, -2.6], 0.13);
    k.rod('wood', PALE, [-0.5, 1.1, -2.2], [0.5, 1.1, -2.2], 0.1, 0.1, 8);
    k.rod('metal', IRONC, [0, 2.45, -2.6], [0, 1.2, -2.6], 0.015);
    k.rod('wood', OLD, [0, 0.9, -2.6], [0, 1.22, -2.6], 0.16, 0.2, 9);
    for (const s of [1, -1])
      for (let i = 0; i < 5; i++)
        k.beam(OLD, [s * 3.35, -0.4, 2.6 - i * 1.3], [s * 3.35, 0.7, 2.6 - i * 1.3], 0.12);
    for (const s of [1, -1]) k.beam(PALE, [s * 3.35, 0.55, 2.6], [s * 3.35, 0.55, -2.6], 0.08);
    k.beam(PALE, [-3.35, 0.55, -2.7], [3.35, 0.55, -2.7], 0.08);
    k.box('wood', PALE, 2.6, 0.24, 2.55, 0.95, 0.5, 0.6, 0.3);
    for (const [x, z] of [
      [-3.1, -2.4],
      [-3.2, 2.3],
      [3.15, -2.3],
    ])
      for (let i = 0; i < 12; i++) stone(k, x + rand(-0.45, 0.45), z + rand(-0.45, 0.45), 0.1 + rand(0.16));
  },
  saw(k) {
    posts(k, 5.2, 3, 2.3);
    flags(k, 0, 0, 5.4, 3.2);
    footStones(k, 5.2, 3, 3);
    k.box('wall', STONEC, 0, 0.12, -1.55, 5.3, 0.5, 0.3);
    k.beam(OAK, [0, -0.3, -1.5], [0, 2.3, -1.5], 0.18);
    roof(k, 'wood', 5.2, 3, 2.3, 1.6, { over: 0.45 });
    truss(k, 5.2, 3, 2.3, 1.6);
    for (let i = 0; i < 6; i++) k.box('wood', PALE, 0, 0.25 + i * 0.3, -1.48, 5.1, 0.27, 0.07);
    for (const x of [-1.6, 1.2])
      for (const s of [1, -1]) k.beam(OLD, [x + s * 0.35, 0, 0.2], [x - s * 0.2, 1, 0.2], 0.12);
    k.rod('wood', '#7a6048', [-2.3, 1.05, 0.2], [2, 1.05, 0.2], 0.25, 0.22, 10);
    k.rod('wood', PALE, [2, 1.05, 0.2], [2.03, 1.05, 0.2], 0.2, 0.2, 10);
    k.box('metal', '#8e949b', 0.1, 1.25, 0.2, 0.04, 0.55, 1.6, 0.06);
    k.box('straw', '#cfae78', -0.2, 0.03, 0.5, 2.4, 0.07, 1.5);
    for (let i = 0; i < 5; i++)
      k.box('wood', PALE, -1.7, 0.1 + i * 0.09, 1.05, 1.9, 0.07, 0.34, rand(-0.05, 0.05));
  },
  kiln(k) {
    const p = [
      [1.55, -0.3],
      [1.6, 0.5],
      [1.45, 1.3],
      [1.1, 2.1],
      [0.7, 2.7],
      [0.5, 3.1],
      [0.52, 3.35],
      [0.3, 3.35],
      [0.3, 3],
    ];
    k.add('wall', turned(p, 20), '#dcbda0');
    for (const y of [0.35, 1.35])
      k.add(
        'wall',
        new THREE.TorusGeometry(y < 1 ? 1.6 : 1.45, 0.07, 5, 22),
        '#7e7268',
        0,
        y,
        0,
        0,
        Math.PI / 2,
      );
    k.box('wall', STONEC, 0, 0.55, 1.42, 1.5, 1.7, 0.55);
    k.box('lit', '#120c09', 0, 0.55, 1.7, 0.72, 0.95, 0.04);
    k.box('wall', '#8d8377', 0, 1.12, 1.72, 1, 0.24, 0.1);
    footRing(k, 1.62);
    flags(k, 0, 2.35, 2, 0.9);
    for (let i = 0; i < 14; i++)
      k.box(
        'brick',
        BRICKC,
        -1.75 + (i % 3) * 0.02,
        0.08 + ((i / 7) | 0) * 0.15,
        0.55 + (i % 7) * 0.17,
        0.3,
        0.14,
        0.15,
      );
    k.fireAt = [0, 0.4, 1.74, 0.6, 0.6];
    k.smokeAt = [0, 3.4, 0];
    k.box('wall', STONEC, 1.35, 0.25, 1.65, 0.8, 0.5, 0.5);
  },
  farm(k) {
    fence(k, 6, 5);
    for (let r = 0; r < 3; r++) {
      k.box('plain', '#5d4330', 0, 0.02, -1.5 + r * 1.35, 5, 0.16, 0.75);
    }
  },
  field(k) {
    for (let r = 0; r < 9; r++) k.box('plain', '#6a4d35', 0, 0.02, -3 + r * 0.72, 9.4, 0.13, 0.42, 0, 0, 0);
    for (const x of [-4.9, 4.9]) for (const z of [-3.4, 3.2]) k.beam(OAK, [x, -0.2, z], [x, 0.9, z], 0.1);
  },
  mill(k) {
    const wash = '#faf3e4';
    k.add('wall', turned([[2.15, -0.3], [2.05, 1.05]]), '#d6cbb5'); // prettier-ignore
    k.add('plaster', turned([[2.03, 1], [1.8, 2.4], [1.62, 3.9], [1.56, 5.2]]), wash); // prettier-ignore
    k.add('wood', new THREE.TorusGeometry(1.62, 0.1, 5, 20), OLD, 0, 5.12, 0, 0, Math.PI / 2);
    k.add('wood', new THREE.TorusGeometry(1.76, 0.06, 5, 20), OLD, 0, 2.7, 0, 0, Math.PI / 2);
    cone(k, 2.0, 5.15, 2.2, 10);
    vane(k, 0, 7.35, 0);
    k.rod('wood', OLD, [0, 5.3, 1.2], [0, 5.4, 2.35], 0.16, 0.13, 8);
    door(k, 0, 2.02, 1.95, 1, '#6f9aa6');
    peephole(k, 0, 3.3, 1.72, 0, 0.42, 0.6);
    for (const [y, a, out] of [
      [1.85, 1.5, 1.91],
      [3.5, 0.95, 1.69],
      [4.4, 1.75, 1.62],
    ]) {
      k.push(0, 0, 0, a);
      win(k, 0, y, out, 0, 0.55, 0.62, y < 2 ? '#8fb0b0' : '');
      k.pop();
    }
    k.push(0, 0, 0, 0.8);
    bare(k, 0, 1.3, 1.98);
    bare(k, 0.5, 4.5, 1.52);
    k.pop();
    sign(k, 1.0, 2.35, 1.6, 'sheaf');
    k.sailAt = [0, 5.4, 2.3];
    footRing(k, 2.15);
    flags(k, 0, 2.9, 1.4, 1);
    k.rod('wall', '#d6cbb5', [1.8, 0, 2.05], [1.8, 0.22, 2.05], 0.45, 0.45, 16);
  },
  bake(k) {
    const wash = '#f6dcab';
    k.push(0, 0, -0.1);
    base(k, 5, 2.8, 0.5);
    frame(k, 5, 2.8, 1.8, 0.5, wash, 2);
    gabledRoof(k, 5, 2.8, 2.25, 2.0, { cover: 'tile', wash, hip: 0.9, over: 0.38 });
    k.pop();
    k.push(-1.2, 0, 0.75, WEST);
    frame(k, 1.4, 1.9, 2.15, 0.2, wash, 1);
    gabledRoof(k, 1.4, 1.9, 2.3, 1.4, { cover: 'tile', wash, over: 0.26 });
    k.pop();
    door(k, -1.2, 1.46, 1.95, 1, '#6f9aa6');
    peephole(k, -1.2, 2.95, 1.44, 0, 0.36, 0.5);
    sign(k, -2.05, 1.9, 1.46, 'pretzel');
    win(k, 2.52, 1.45, -0.1, 1, 0.85, 0.78, '#8fb0b0');
    farWindows(
      k,
      [
        [-1.6, 1.45, 1.52],
        [1.2, 1.45, 1.52],
      ],
      [[2.52, 1.45, 0.3]],
      '#8fb0b0',
    );
    // the oven, with loaves cooling beside it
    k.add('brick', new THREE.SphereGeometry(0.95, 16, 8, 0, TAU, 0, Math.PI / 2), BRICKC, 1.3, 0.55, 1.4);
    k.box('brick', BRICKC, 1.3, 0.25, 1.6, 1.9, 0.7, 1.3);
    k.box('lit', '#2a1710', 1.3, 0.82, 2.27, 0.62, 0.5, 0.1);
    k.box('wall', '#d6cbb5', 1.3, 1.12, 2.25, 0.8, 0.14, 0.16);
    for (const x of [0.6, 0.78, 2.0])
      k.add('plain', new THREE.SphereGeometry(0.1, 8, 6).scale(1.3, 0.8, 1), '#d39a54', x, 0.66, 2.1);
    k.fireAt = [1.3, 0.75, 2.34, 0.5, 0.36];
    flags(k, 1.3, 2.9, 1.8, 0.8);
    chimney(k, 1.5, -0.55, 2.6, 5.0, 'brick', BRICKC);
    dove(k, 0.4, 4.14, -0.1, 2.4);
    climber(k, -0.02, 1.32, 0.5, 2.0);
  },
  lamp(k) {
    k.beam(OLD, [0, -0.4, 0], [0, 2.7, 0], 0.14);
    k.beam(OLD, [0, 2.45, 0], [0.55, 2.62, 0], 0.09);
    k.beam(OLD, [0, 2.05, 0], [0.32, 2.52, 0], 0.07);
    k.box('metal', IRONC, 0.52, 2.52, 0, 0.26, 0.05, 0.26);
    k.box('metal', IRONC, 0.52, 2.12, 0, 0.24, 0.04, 0.24);
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        k.beam(IRONC, [0.52 + x * 0.1, 2.12, z * 0.1], [0.52 + x * 0.1, 2.5, z * 0.1], 0.025);
    k.lampAt = [0.52, 2.3, 0];
    k.box('wall', STONEC, 0, 0.02, 0, 0.42, 0.22, 0.42);
  },
  bench(k) {
    posts(k, 3.4, 2, 2.1, 0.16);
    flags(k, 0, 0.2, 3.6, 2.4);
    footStones(k, 3.4, 2, 2);
    k.box('wall', STONEC, 0, 0.14, -1.02, 3.5, 0.5, 0.28);
    roof(k, 'wood', 3.4, 2, 2.1, 1.15, { over: 0.36 });
    truss(k, 3.4, 2, 2.1, 1.15);
    k.box('wood', PALE, 0, 0.82, -0.55, 2.7, 0.12, 0.75);
    for (const x of [-1.2, 1.2]) for (const z of [-0.85, -0.25]) k.beam(OAK, [x, 0, z], [x, 0.8, z], 0.12);
    toolOn(k, 'hammer', -0.7, 0.92, -0.6, 0.7, Math.PI / 2, 0);
    toolOn(k, 'axe', 0.5, 0.92, -0.45, -0.9, Math.PI / 2, 0);
    for (let i = 0; i < 4; i++) k.box('wood', OAK, 0, 1.15 + i * 0.24, -0.98, 3.3, 0.22, 0.05);
    toolOn(k, 'pick2', 0.9, 1.15, -0.93, Math.PI / 2, 0, 0, 0.8);
    k.box('wood', PALE, 0.95, 0.58, 1.55, 0.5, 0.1, 1);
    for (const z of [1.2, 1.9]) k.beam(OAK, [0.95, 0, z], [0.95, 0.55, z], 0.1);
  },
  forge(k) {
    base(k, 5.2, 3.1, 0.2);
    flags(k, 0.6, 1.9, 3.6, 1.2);
    k.box('wall', STONEC, -2.4, 1.2, 0, 0.35, 2.3, 3);
    k.box('wall', STONEC, 0, 1.2, -1.4, 5.1, 2.3, 0.35);
    for (const x of [0.2, 2.45]) k.beam(OAK, [x, -0.2, 1.4], [x, 2.35, 1.4], 0.2);
    k.beam(OAK, [-2.6, 2.35, 1.4], [2.65, 2.35, 1.4], 0.2);
    k.beam(OAK, [2.45, 2.35, -1.4], [2.45, 2.35, 1.4], 0.18);
    roof(k, 'slate', 5.2, 3.1, 2.3, 1.85, { over: 0.38, hip: 0.95 });
    truss(k, 5.0, 3.1, 2.3, 1.25);
    sign(k, 0.2, 1.75, 1.5, 'horseshoe');
    wheel(k, -2.0, 0.2, 1.62, 0.1, 0.42);
    k.box('wall', '#8b7f74', -1.1, 0.55, -0.6, 1.6, 1.1, 1.2);
    k.box('wall', '#8b7f74', -1.1, 1.9, -0.85, 1.3, 0.9, 0.8);
    k.fireAt = [-1.1, 1.13, -0.55, 1, 0.7, 1];
    chimney(k, -1.1, -0.85, 2.3, 5.1);
    k.rod('wood', OAK, [0.8, 0.02, -0.5], [0.8, 0.6, -0.5], 0.3, 0.33, 12);
    k.rod('plain', '#2c4048', [0.8, 0.56, -0.5], [0.8, 0.58, -0.5], 0.29, 0.29, 12);
    anvil(k, 0.98, 1.95);
    toolOn(k, 'hammer', 1.6, 1.3, -1.18, Math.PI / 2, 0, 0.1);
    toolOn(k, 'pick2', 2, 1, -1.18, Math.PI / 2, 0, -0.1);
  },
  dock(k) {
    footStones(k, 3, 3.1, 0);
    for (let i = 0; i < 7; i++) k.box('wood', i % 2 ? PALE : OAK, 0, 0.06, -1.35 + i * 0.45, 2.9, 0.1, 0.42);
    k.beam(OAK, [0, 0, 0], [0, 3.3, 0], 0.24);
    k.beam(OAK, [-1.2, 3.1, 0], [3.7, 3.7, 0], 0.2);
    k.beam(OLD, [0, 1.8, 0], [1.9, 3.45, 0], 0.14);
    k.beam(OLD, [-1.1, 0.1, 0], [0, 1.7, 0], 0.13);
    k.add('wood', new THREE.TorusGeometry(0.6, 0.06, 6, 20), PALE, -0.45, 1.35, 0.3);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 4;
      k.beam(
        PALE,
        [-0.45 - Math.cos(a) * 0.58, 1.35 - Math.sin(a) * 0.58, 0.3],
        [-0.45 + Math.cos(a) * 0.58, 1.35 + Math.sin(a) * 0.58, 0.3],
        0.05,
      );
    }
    k.rod('straw', '#a58d62', [-0.3, 1.9, 0.2], [3.6, 3.7, 0], 0.02);
    k.rod('straw', '#a58d62', [3.6, 3.7, 0], [3.6, 0.6, 0], 0.022);
    k.box('metal', IRONC, 3.6, 0.55, 0, 0.12, 0.2, 0.06);
    k.box('wood', PALE, -0.9, 0.4, -0.9, 0.7, 0.6, 0.6, 0.2);
  },
  chest(k) {
    k.box('wood', OAK, 0, 0.24, 0, 0.95, 0.5, 0.6, 0.15);
    k.push(0, 0.48, 0, 0.15);
    k.add(
      'wood',
      new THREE.CylinderGeometry(0.3, 0.3, 0.95, 12, 1, false, 0, Math.PI),
      OLD,
      0,
      0,
      0,
      0,
      -Math.PI / 2,
      Math.PI / 2,
    );
    for (const x of [-0.32, 0.32]) {
      k.box('metal', '#8a713c', x, -0.22, 0.01, 0.07, 0.5, 0.63);
      k.box('metal', '#8a713c', x, 0.28, 0, 0.07, 0.06, 0.2);
    }
    k.box('metal', '#c9a24a', 0, -0.02, 0.31, 0.16, 0.2, 0.05);
    k.pop();
  },
  pile(k) {
    k.box('wood', PALE, 0, 0.03, 0, 1, 0.06, 0.8);
  },
  lantern(k) {
    k.add(
      'wall',
      turned(
        [
          [2.4, -0.4],
          [2.35, 0.9],
          [2, 1],
          [1.6, 4.6],
          [1.45, 7.4],
          [1.9, 7.8],
          [1.95, 8.15],
          [1.1, 8.15],
        ],
        18,
      ),
      '#a9a193',
    );
    door(k, 0, 2.32, 2.1, 1.1);
    footRing(k, 2.45);
    for (const [y, a] of [
      [3.4, 0.5],
      [5.6, 1.1],
    ]) {
      k.push(0, y, 0, a);
      k.box('lit', '#17130f', 0, 0, 1.66 - (y - 3.4) * 0.06, 0.4, 0.8, 0.12);
      k.pop();
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      k.beam(
        IRONC,
        [Math.cos(a) * 1.1, 8.1, Math.sin(a) * 1.1],
        [Math.cos(a) * 1.1, 10, Math.sin(a) * 1.1],
        0.09,
      );
      k.beam(
        IRONC,
        [Math.cos(a) * 1.8, 8.1, Math.sin(a) * 1.8],
        [Math.cos(a) * 1.8, 8.8, Math.sin(a) * 1.8],
        0.05,
      );
    }
    k.add('metal', new THREE.TorusGeometry(1.8, 0.04, 5, 24), IRONC, 0, 8.8, 0, 0, Math.PI / 2);
    k.add('metal', new THREE.ConeGeometry(1.55, 1.3, 16), '#6b5a48', 0, 10.6, 0);
    k.rod('metal', '#c9a24a', [0, 11.2, 0], [0, 11.9, 0], 0.05, 0.02);
    k.lampAt = [0, 9.1, 0];
  },
};

export const TALL = {
  hearth: 6.4,
  wood: 4.2,
  mine: 2.6,
  saw: 4,
  kiln: 3.5,
  farm: 1.2,
  field: 1.3,
  mill: 7.8,
  bake: 5.2,
  home: 5.1,
  house: 7.4,
  lamp: 2.8,
  bench: 3.2,
  forge: 5,
  dock: 3.8,
  chest: 0.8,
  pile: 1,
  lantern: 12,
};

/** Which of its looks a building has. It goes by the place, so that it stays the same in a saved game. */
export const variantOf = ({ type, c, r }) =>
  HOME_VARIANTS[type] ? Math.floor(hash(c * 0.731 + r * 0.419) * HOME_VARIANTS[type]) : 0;

const LEANING = ['hearth', 'wood', 'saw', 'bake', 'home', 'house', 'bench', 'forge'];

const planGeo = {}; // built once each: geometry by material, and where light and smoke come from

export function buildingPlan(type, variant = 0) {
  const key = type + variant;
  if (planGeo[key]) return planGeo[key];
  visualRandom.seed = 31 + type.length * 17 + type.charCodeAt(0) + variant * 101;
  const k = new Kit();
  PLANS[type](k, variant);
  if (LEANING.includes(type)) k.settle(rand(-0.022, 0.022), rand(-0.012, 0.02), rand(-0.007, 0.007));
  return (planGeo[key] = {
    geo: k.geo(),
    smokeAt: k.smokeAt,
    fireAt: k.fireAt,
    lampAt: k.lampAt,
    sailAt: k.sailAt,
  });
}
