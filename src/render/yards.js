import * as THREE from 'three';
import { hash } from '../util/math.js';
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

/** Things stand here from the first day (0), once there is a path to the door (1), and after a long time (2) */
const YARDS = {
  home(k, level, look, flip) {
    bush(k, -1.75 * flip, 1.72, 0.26, look);
    if (level < 1) return;
    woodpile(k, 0.2, -1.72, 1.9);
    barrel(k, 2.2 * flip, 1.45);
    bush(k, 1.75 * flip, 1.78, 0.22, look + 1);
    if (level < 2) return;
    climber(k, -1.55 * flip, 1.46, 0.8, 1.9, look);
    kitchenBed(k, -2.24, -0.2, 0.44, 2.2);
    bush(k, -1.3, -1.75, 0.3);
  },
  house(k, level, look) {
    bush(k, -1.9, 2.05, 0.27, look);
    bush(k, -1.35, 2.1, 0.2, look + 1);
    if (level < 1) return;
    bush(k, 1.3, 2.08, 0.24, look);
    barrel(k, 2.28, -1.6);
    woodpile(k, -0.4, -2.05, 2.2);
    if (level < 2) return;
    climber(k, -1.75, 1.74, 0.7, 2.4, look);
    kitchenBed(k, -2.26, 0, 0.36, 2.6);
  },
  hearth(k, level) {
    bush(k, -1.1, 2.3, 0.25, 0);
    if (level < 1) return;
    woodpile(k, 0.6, -2.2, 3.4);
    bush(k, 1.05, 2.28, 0.22, 3);
    if (level < 2) return;
    bush(k, -3.25, -1.2, 0.34, 1);
    bush(k, -3.22, -0.5, 0.28, 3);
    kitchenBed(k, -3.25, 0.7, 0.42, 1.6);
  },
  bake(k, level) {
    bush(k, -2.3, 1.78, 0.24, 1);
    if (level < 1) return;
    woodpile(k, -0.6, -1.76, 2.6);
    barrel(k, 0.02, 1.75);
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
    if (level > 0) barrel(k, -2.72, 1.7);
    if (level > 1) woodpile(k, 0.4, -1.76, 2.4);
  },
  wood(k, level) {
    if (level > 0) woodpile(k, -0.1, -1.76, 2.8);
    if (level > 1) bush(k, -2.2, 1.7, 0.28);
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
    YARDS[type](k, level, variant, variant === 1 || variant === 3 ? -1 : 1);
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
