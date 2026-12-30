import * as THREE from 'three';
import { TAU, hash } from '../util/math.js';
import {
  IRONC,
  OAK,
  OLD,
  PALE,
  STONEC,
  base,
  chimney,
  facets,
  fence,
  footRing,
  stone,
  turned,
} from './building-parts.js';
import { ADDON_TALL, addonPlans } from './addons.js';
import { FIND_TALL, findPlans } from './find-plans.js';
import { HOME_VARIANTS, dormer, homePlans } from './home-plans.js';
import { Kit } from './kit.js';
import { door, farWindows, peephole, win } from './openings.js';
import { banner, scarecrow, storks, vane, wheel } from './ornaments.js';
import { rand, visualRandom } from './random.js';
import { frame, gabledRoof } from './walls.js';
import { workshopPlans } from './workshop-plans.js';

const WEST = -Math.PI / 2;

/** The hall everybody shares. Its bell tower is the tallest thing in the village, under a spire of green copper. */
function villageHall(k) {
  const wash = '#fdf6e6',
    shutters = '#4f87a0';
  k.push(0.85, 0, -0.2);
  base(k, 5, 3.7, 0.5);
  frame(k, 5, 3.7, 2.1, 0.5, wash, 1);
  gabledRoof(k, 5, 3.7, 2.55, 3.0, { cover: 'crimson', wash, hip: 0.95, over: 0.4 });
  k.pop();
  // the porch
  k.push(0, 0, 1.45, WEST);
  gabledRoof(k, 1.5, 1.9, 2.35, 1.25, { cover: 'crimson', wash, over: 0.26 });
  k.pop();
  for (const x of [-0.82, 0.82]) k.beam(OAK, [x, 0, 2.1], [x, 2.4, 2.1], 0.2);
  k.box('wall', STONEC, 0, 0.1, 1.9, 2, 0.24, 0.9);
  door(k, 0, 1.67, 2.15, 1.25, '#c8553d');
  for (const x of [1.55, 2.65]) win(k, x, 1.65, 1.68, 0, 0.72, 0.95, shutters);
  for (const z of [-1.1, 0.6]) win(k, 3.38, 1.65, z, 1, 0.72, 0.95, shutters);
  peephole(k, 3.36, 3.5, -0.2, 1, 0.5, 0.75);
  dormer(k, 2.05, 3.65, 1.25, 'crimson', wash, '');
  farWindows(k, [-2.4, -1, 0.4].map((x) => [x, 1.65, 2.08]), [[2.95, 1.6, 0.4]], shutters); // prettier-ignore
  bellTower(k, -2.1, 0.25, wash);
  chimney(k, 2.3, -1.1, 3, 6.3);
  storks(k, 1.35, 5.62, -0.2);
  k.box('wood', OAK, 2.1, 0.42, 2.15, 1.5, 0.08, 0.36);
  for (const x of [1.5, 2.7]) k.beam(OLD, [x, 0, 2.15], [x, 0.4, 2.15], 0.1);
}

function bellTower(k, x, z, wash) {
  k.push(x, 0, z);
  k.add('wall', facets([[1.12, -0.3], [1.05, 1.3]]), '#d6cbb5'); // prettier-ignore
  k.add(
    'plaster',
    facets([
      [1.0, 1.25],
      [0.94, 5.7],
    ]),
    wash,
  );
  for (const sx of [1, -1])
    for (const sz of [1, -1])
      for (let i = 0; i < 9; i++)
        k.box('wall', '#d6cbb5', sx * 0.92, 1.5 + i * 0.48, sz * 0.92, i % 2 ? 0.36 : 0.24, 0.3, i % 2 ? 0.24 : 0.36); // prettier-ignore
  k.box('wall', '#d6cbb5', 0, 5.75, 0, 2.2, 0.22, 2.2);
  // where the bell hangs
  for (const sx of [1, -1])
    for (const sz of [1, -1]) k.box('plaster', wash, sx * 0.8, 6.45, sz * 0.8, 0.36, 1.3, 0.36);
  k.add('metal', turned([[0.5, 0], [0.36, 0.22], [0.3, 0.6], [0.05, 0.75]], 14), '#e6b84c', 0, 6.15, 0); // prettier-ignore
  k.box('wood', OLD, 0, 7.0, 0, 1.7, 0.14, 0.14);
  k.box('wall', '#d6cbb5', 0, 7.15, 0, 2.1, 0.18, 2.1);
  k.add('plain', facets([[1.3, 7.15], [0.95, 7.5], [0.62, 8.2], [0.03, 10.8]]), '#6fae97'); // prettier-ignore
  k.add('metal', new THREE.SphereGeometry(0.13, 10, 8), '#e6b84c', 0, 10.8, 0);
  vane(k, 0, 10.95, 0);
  for (const [ry, out] of [
    [0, 1],
    [Math.PI / 2, 1],
    [Math.PI, 1],
    [-Math.PI / 2, 1],
  ]) {
    // prettier-ignore
    k.push(0, 0, 0, ry);
    clock(k, 4.75, out);
    k.pop();
  }
  peephole(k, 0, 2.1, 1.02, 0, 0.42, 0.7);
  banner(k, 0, 3.95, 1.0, 0.75, 1.45, '#c8553d');
  peephole(k, 1.0, 3.0, 0, 1, 0.42, 0.7);
  k.pop();
}

function clock(k, y, z) {
  k.add('plain', new THREE.CylinderGeometry(0.58, 0.58, 0.06, 24), '#a9803f', 0, y, z, 0, Math.PI / 2);
  k.add('plain', new THREE.CylinderGeometry(0.49, 0.49, 0.08, 24), '#fdf8ec', 0, y, z, 0, Math.PI / 2);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    k.box(
      'plain',
      '#4a3b30',
      Math.sin(a) * 0.4,
      y + Math.cos(a) * 0.4,
      z + 0.045,
      0.045,
      0.09,
      0.02,
      0,
      0,
      -a,
    );
  }
  // it is always a fine late morning
  k.beam('#3a2f28', [0, y, z + 0.06], [-0.15, y + 0.2, z + 0.06], 0.06, 'plain');
  k.beam('#3a2f28', [0, y, z + 0.06], [0.1, y + 0.37, z + 0.06], 0.045, 'plain');
}

/** A tall headframe with its wheel, a bucket on the rope, and a cart of stone */
function quarry(k) {
  const top = 4.1,
    z = -2.45;
  for (const x of [-0.95, 0.95]) {
    k.beam(OAK, [x * 1.25, -0.6, z - 0.75], [x * 0.5, top, z], 0.2);
    k.beam(OAK, [x * 1.25, -0.6, z + 0.75], [x * 0.5, top, z], 0.2);
    k.beam(OLD, [x * 1.05, 1.3, z - 0.52], [x * 1.05, 1.3, z + 0.52], 0.13);
  }
  for (const y of [1.3, 2.7]) k.beam(OLD, [-1.1 + y * 0.12, y, z], [1.1 - y * 0.12, y, z], 0.13);
  k.push(0, top + 0.1, z, 0);
  k.add('wood', new THREE.TorusGeometry(0.78, 0.09, 6, 24), '#c8553d');
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI;
    k.beam(PALE, [-Math.cos(a) * 0.76, -Math.sin(a) * 0.76, 0], [Math.cos(a) * 0.76, Math.sin(a) * 0.76, 0], 0.08); // prettier-ignore
  }
  k.rod('metal', IRONC, [0, 0, -0.35], [0, 0, 0.35], 0.09, 0.09, 8);
  k.pop();
  k.rod('straw', '#e3cf9c', [0.78, top + 0.1, z], [0.78, 1.2, z], 0.03);
  k.rod('wood', PALE, [0.78, 0.75, z], [0.78, 1.2, z], 0.24, 0.32, 10);
  for (const s of [1, -1])
    for (let i = 0; i < 5; i++)
      k.beam(OLD, [s * 3.35, -0.4, 2.6 - i * 1.3], [s * 3.35, 0.7, 2.6 - i * 1.3], 0.12);
  for (const s of [1, -1]) k.beam(PALE, [s * 3.35, 0.55, 2.6], [s * 3.35, 0.55, -2.6], 0.08);
  k.beam(PALE, [-3.35, 0.55, -2.7], [3.35, 0.55, -2.7], 0.08);
  k.push(-2.75, 0, -2.0, 0.5);
  k.box('wood', '#a9835c', 0, 0.62, 0, 1.3, 0.5, 0.85);
  for (const x of [-0.42, 0.42]) for (const s of [1, -1]) wheel(k, x, 0, s * 0.5, 0, 0.26);
  for (let i = 0; i < 9; i++) stone(k, rand(-0.45, 0.45), rand(-0.25, 0.25), 0.2, '#d2cabb', 0.9);
  k.pop();
  for (const [x, at] of [
    [-3.1, 2.3],
    [3.05, -2.2],
  ])
    // prettier-ignore
    for (let i = 0; i < 12; i++) stone(k, x + rand(-0.45, 0.45), at + rand(-0.45, 0.45), 0.12 + rand(0.2));
}

/* Every plan stands with its door to the south (+z) and the middle of its plot at 0. */
const PLANS = {
  ...homePlans,
  ...workshopPlans,
  ...addonPlans,
  ...findPlans,
  hearth: villageHall,
  mine: quarry,
  farm(k) {
    fence(k, 6, 5);
    scarecrow(k, 2.35, -1.9);
    for (let r = 0; r < 3; r++) {
      k.box('plain', '#5d4330', 0, 0.02, -1.5 + r * 1.35, 5, 0.16, 0.75);
    }
  },
  field(k) {
    for (let r = 0; r < 9; r++) k.box('plain', '#6a4d35', 0, 0.02, -3 + r * 0.72, 9.4, 0.13, 0.42, 0, 0, 0);
    for (const x of [-4.9, 4.9]) for (const z of [-3.4, 3.2]) k.beam(OAK, [x, -0.2, z], [x, 0.9, z], 0.1);
    scarecrow(k, -3.9, -3.25, 0.7);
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
  hearth: 9.5,
  wood: 4.4,
  mine: 4.8,
  saw: 3.8,
  kiln: 5.4,
  farm: 1.8,
  field: 1.8,
  mill: 7.8,
  bake: 5,
  home: 5.1,
  house: 7.4,
  lamp: 2.8,
  bench: 3.2,
  forge: 6.7,
  dock: 6.2,
  chest: 0.8,
  pile: 1,
  lantern: 12,
  ...ADDON_TALL,
  ...FIND_TALL,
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
    movings: k.movings,
  });
}
