import * as THREE from 'three';
import { hash, lerp } from '../util/math.js';
import { MAP_WIDTH } from '../world/map.js';
import { wear } from '../world/grid.js';
import { IRONC, OAK, OLD, PALE, STONEC } from './building-parts.js';
import { variantOf } from './building-plans.js';
import { bush, climber, kitchenBed } from './greenery.js';
import { Kit } from './kit.js';
import { rand, visualRandom } from './random.js';

/* ---------- yards: a house gathers things around it while people come and go ---------- */
// All of it keeps to the plot of the building and to its walls, so nobody walks through it. It is there to be looked
// at: the goods of the village are drawn elsewhere.

/**
 * Where a home keeps its things. Every look has walls of its own, so it has places of its own too.
 * @typedef {object} HomeYard
 * @property {number[][]} bushes x, z and how wide; the first grows from the start
 * @property {number[]} wood x, z and how long
 * @property {number[]} barrel
 * @property {number[]} washing from x, z to x, z
 * @property {number[]} climber x, z, how wide and how high
 * @property {number[]} bed x, z, w and d of the kitchen garden
 * @property {number[]} [hives]
 */

/** @type {HomeYard[]} */
const COTTAGE_YARDS = [
  {
    bushes: [[-1.75, 1.72, 0.26], [1.75, 1.78, 0.22], [-1.3, -1.75, 0.3]],
    wood: [0.2, -1.68, 1.9],
    barrel: [2.2, 1.5],
    washing: [2.32, -1.6, 2.32, 1.0],
    climber: [-1.8, 1.44, 0.4, 1.9],
    bed: [-2.24, -0.2, 0.44, 2.2],
  },
  {
    bushes: [[-1.75, 1.72, 0.26], [1.75, 1.5, 0.26], [0.95, 1.55, 0.22]],
    wood: [-0.4, -1.75, 2.2],
    barrel: [-2.0, 1.2],
    washing: [2.32, -1.7, 2.32, 0.8],
    climber: [0.72, 0.98, 0.35, 1.8],
    bed: [-2.24, -0.4, 0.44, 2],
    hives: [1.6, -1.72],
  },
  {
    bushes: [[-1.35, 1.6, 0.28], [1.75, 1.85, 0.2], [-2.0, 1.45, 0.3]],
    wood: [0.6, -1.78, 1.8],
    barrel: [2.15, 1.45],
    washing: [2.34, -1.7, 2.34, 1.0],
    climber: [1.68, 1.62, 0.35, 2.3],
    bed: [-1.5, -1.68, 1.3, 0.44],
  },
  {
    bushes: [[-1.75, 1.75, 0.26], [1.65, 1.6, 0.26], [2.05, 1.5, 0.2]],
    wood: [-0.4, -1.74, 2.2],
    barrel: [-2.2, 1.35],
    washing: [-2.34, -1.6, -2.34, 0.9],
    climber: [-1.75, 1.49, 0.4, 1.8],
    bed: [1.6, -1.6, 1.4, 0.5],
    hives: [1.6, -1.1],
  },
  {
    bushes: [[-1.55, 1.72, 0.26], [1.75, 1.72, 0.24], [2.1, 1.35, 0.26]],
    wood: [-1.98, -0.2, 0],
    barrel: [2.1, -1.4],
    washing: [-2.32, -1.6, -2.32, 1.2],
    climber: [-0.72, 1.45, 0.35, 1.7],
    bed: [2.16, 0, 0.44, 1.8],
    hives: [0, -1.8],
  },
]; // prettier-ignore

/** @type {HomeYard[]} */
const HOUSE_YARDS = [
  {
    bushes: [[-1.75, 2.05, 0.27], [-1.25, 2.1, 0.22], [1.3, 2.1, 0.24]],
    wood: [-0.4, -2.05, 2.2],
    barrel: [2.28, 1.5],
    washing: [2.36, -1.9, 2.36, 0.9],
    climber: [-1.75, 1.72, 0.35, 2.4],
    bed: [-2.3, -0.2, 0.32, 2.6],
  },
  {
    bushes: [[-1.35, 2.1, 0.26], [1.35, 2.1, 0.24], [1.85, 1.7, 0.26]],
    wood: [-0.4, -2.1, 2.2],
    barrel: [2.0, 1.15],
    washing: [-2.34, -1.7, -2.34, 1.0],
    climber: [-1.72, 1.67, 0.35, 2.6],
    bed: [1.7, -2.05, 1.2, 0.5],
  },
  {
    bushes: [[-1.9, 2.05, 0.27], [1.35, 2.1, 0.26], [-1.35, 2.1, 0.22]],
    wood: [-0.4, -2.05, 2.2],
    barrel: [2.28, 1.6],
    washing: [2.36, -1.8, 2.36, 1.1],
    climber: [-1.75, 1.72, 0.3, 2.4],
    bed: [-2.3, 0, 0.32, 2.6],
  },
  {
    bushes: [[1.35, 1.8, 0.26], [-0.5, 1.95, 0.24], [2.0, 1.75, 0.24]],
    wood: [-0.2, -2.12, 2.2],
    barrel: [2.26, 1.35],
    washing: [2.36, -2.0, 2.36, 0.9],
    climber: [1.88, 1.38, 0.35, 2.6],
    bed: [-2.1, -0.8, 0.44, 2],
  },
]; // prettier-ignore

/**
 * @param {Kit} k
 * @param {number} level
 * @param {number} look
 * @param {HomeYard} yard
 */
function homeYard(k, level, look, yard) {
  const { bushes, wood, barrel: cask, washing, climber: ivy, bed, hives } = yard;
  const [first, ...later] = bushes;
  bush(k, first[0], first[1], first[2], look);
  if (level < 1) return;
  if (wood[2]) woodpile(k, wood[0], wood[1], wood[2]);
  barrel(k, cask[0], cask[1]);
  washingLine(k, washing, look);
  later.forEach(([x, z, r], i) => bush(k, x, z, r, look + 1 + i));
  if (level < 2) return;
  climber(k, ivy[0], ivy[1], ivy[2], ivy[3], look);
  kitchenBed(k, bed[0], bed[1], bed[2], bed[3]);
  if (hives) for (const x of [-0.3, 0.3]) hive(k, hives[0] + x, hives[1]);
}

/** Things stand here from the first day (0), once there is a path to the door (1), and after a long time (2) */
const YARDS = {
  home: (k, level, look) => homeYard(k, level, look, COTTAGE_YARDS[look % COTTAGE_YARDS.length]),
  house: (k, level, look) => homeYard(k, level, look, HOUSE_YARDS[look % HOUSE_YARDS.length]),
  hearth(k, level) {
    bush(k, -1.35, 1.95, 0.27, 0);
    if (level < 1) return;
    woodpile(k, 1.2, -2.3, 3.4);
    bush(k, 1.2, 2.1, 0.22, 3);
    if (level < 2) return;
    bush(k, -3.25, -1.2, 0.34, 1);
    bush(k, -3.22, -0.5, 0.28, 3);
    kitchenBed(k, -3.25, 0.7, 0.42, 1.6);
  },
  bake(k, level) {
    bush(k, 0.42, 1.75, 0.24, 1);
    if (level < 1) return;
    woodpile(k, -1.1, -1.86, 2.6);
    barrel(k, 2.7, 1.5);
    if (level > 1) sacks(k, -2.75, 0.4);
  },
  mill(k, level) {
    if (level > 0) sacks(k, 1.25, 1.95);
    if (level > 1) {
      bush(k, -1.75, 1.75, 0.3, 2);
      bush(k, -2.1, 1.1, 0.26, 4);
    }
  },
  forge(k, level) {
    if (level > 0) barrel(k, 2.75, 1.65);
    if (level > 1) woodpile(k, 0.8, -1.82, 2.4);
  },
  wood(k, level) {
    if (level > 0) barrel(k, -2.2, 1.6);
    if (level > 1) bush(k, -2.25, 0.9, 0.28);
  },
};

const plans = {};

/** The yard of a building at a level, as geometry by material, or nothing */
export function yardPlan(building, level) {
  const { type } = building;
  if (!YARDS[type]) return null;
  const variant = variantOf(building),
    key = `${type}${variant}|${level}`;
  if (!plans[key]) {
    visualRandom.seed = 900 + variant * 37 + type.charCodeAt(1);
    const k = new Kit();
    YARDS[type](k, level, variant);
    plans[key] = k.geo();
  }
  return plans[key];
}

/** How long people have come and gone here, by how worn the ground is before the door */
export function yardLevel({ c, r }) {
  let worn = 0;
  for (let row = r; row < r + 3; row++)
    for (let column = c - 1; column < c + 2; column++) worn += wear[row * MAP_WIDTH + column] || 0;
  return worn > 2.4 ? 2 : worn > 0.5 ? 1 : 0;
}

const LINEN = ['#f6f1e6', '#f6f1e6', '#e9d3b6', '#b9cdd2', '#e6b9a4', '#d9d7a8'];

/** Shirts and sheets drying on a line along z */
function washingLine(k, line, look) {
  const [x, z0, , z1] = line;
  const high = 1.5,
    hang = (t) => high - 0.14 * Math.sin(t * Math.PI),
    at = (t) => [x, hang(t), lerp(z0, z1, t)];
  for (const z of [z0, z1]) k.beam(OAK, [x, -0.2, z], [x, high + 0.08, z], 0.07);
  for (let i = 0; i < 6; i++) k.rod('straw', '#e6dcc4', at(i / 6), at((i + 1) / 6), 0.01, 0.01, 4);
  for (let t = 0.14; t < 0.88; t += 0.2) {
    const tint = LINEN[((rand() * LINEN.length + look) % LINEN.length) | 0],
      wide = rand(0.32, 0.44),
      low = rand(0.45, 0.7),
      [, y, z] = at(t);
    k.box('cloth', tint, x, y - low / 2, z, 0.02, low, wide);
    if (rand() < 0.4)
      for (const s of [1, -1])
        k.box('cloth', tint, x, y - 0.16, z + s * (wide / 2 + 0.05), 0.02, 0.28, 0.13, 0, s * -0.5);
  }
}

/** A straw hive */
function hive(k, x, z) {
  k.box('wood', OAK, x, 0.16, z, 0.5, 0.06, 0.46);
  for (const s of [1, -1]) k.beam(OAK, [x + s * 0.18, -0.1, z], [x + s * 0.18, 0.15, z], 0.07);
  for (let i = 0; i < 6; i++) {
    const r = 0.2 * Math.sqrt(1 - (i / 6.2) ** 2);
    k.add(
      'straw',
      new THREE.TorusGeometry(r, 0.045, 5, 12),
      '#dcbf82',
      x,
      0.24 + i * 0.065,
      z,
      0,
      Math.PI / 2,
    );
  }
  k.box('plain', '#4a3b30', x, 0.25, z + 0.23, 0.1, 0.05, 0.04);
}

function woodpile(k, x, z, w) {
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < w / 0.21; i++) {
      const at = x - w / 2 + 0.1 + i * 0.21 + (row % 2) * 0.1;
      if (row > 2 && hash(i * 3.1 + x) > 0.6) continue;
      k.rod(
        'wood',
        i % 3 ? OAK : OLD,
        [at, 0.1 + row * 0.18, z - 0.17],
        [at, 0.1 + row * 0.18, z + 0.17],
        0.1,
        0.1,
        6,
      );
    }
}

function barrel(k, x, z) {
  const side = [
    [0.21, 0],
    [0.27, 0.3],
    [0.22, 0.66],
  ].map((q) => new THREE.Vector2(...q));
  k.add('wood', new THREE.LatheGeometry(side, 12), OAK, x, 0, z);
  k.rod('plain', '#5f7d86', [x, 0.56, z], [x, 0.58, z], 0.21, 0.21, 12);
  for (const y of [0.14, 0.5]) k.rod('metal', IRONC, [x, y, z], [x, y + 0.05, z], 0.262, 0.262, 12);
}

function sacks(k, x, z) {
  for (let i = 0; i < 3; i++) {
    const g = new THREE.SphereGeometry(0.24, 9, 7);
    g.scale(1, 1.15, 0.8);
    k.add(
      'plaster',
      g,
      '#d9c8a4',
      x + i * 0.3 - 0.3,
      0.24,
      z + rand(-0.06, 0.06),
      rand(1),
      0,
      rand(-0.2, 0.2),
    );
  }
  k.box('wood', PALE, x, 0.02, z, 1.1, 0.05, 0.6);
  k.box('wall', STONEC, x - 0.5, 0.05, z + 0.25, 0.2, 0.14, 0.16);
}
