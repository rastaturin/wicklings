import * as THREE from 'three';
import { BRICKC, OAK, OLD, STONEC, base, chimney, turned } from './building-parts.js';
import { blossom, climber } from './greenery.js';
import { door, farWindows, peephole, win } from './openings.js';
import { cat, doorLight, dove, vane } from './ornaments.js';
import { brow, cone, roof } from './roofs.js';
import { bare, frame, gable, gabledRoof, leanTo } from './walls.js';

/* ---------- homes: no two neighbours build alike ---------- */
// Each stands with its door to the south (+z) and the middle of its plot at 0.

const EAST = Math.PI / 2;
const WEST = -Math.PI / 2;

/** Thatch that comes low over the ends, and two windows looking out from under it */
function browCottage(k) {
  const wash = '#f8f0dd',
    straw = '#e6cb92';
  base(k, 3.9, 2.8, 0.5);
  frame(k, 3.9, 2.8, 1.75, 0.5, wash, 1);
  gabledRoof(k, 3.9, 2.8, 2.2, 2.1, { cover: 'straw', wash, hip: 1.05, straw });
  door(k, -0.35, 1.44, 1.9, 0.95, '#6f9aa6');
  win(k, 1.1, 1.38, 1.42, 0, 0.7, 0.72, '#8fb0b0');
  win(k, -1.4, 1.38, 1.42, 0, 0.5, 0.65, '');
  win(k, 1.97, 1.38, 0, 1, 0.75, 0.75, '#8fb0b0');
  peephole(k, 1.95, 2.72, 0, 1, 0.36, 0.5);
  for (const x of [-0.85, 0.95]) {
    k.box('plaster', wash, x, 2.75, 1.05, 0.8, 0.75, 0.9);
    win(k, x, 2.8, 1.52, 0, 0.52, 0.44, '');
    brow(k, x, 2.6, 1.5, 1.1, 0.58, 1.6, straw);
  }
  chimney(k, 1.0, -0.55, 2.3, 4.85);
  windowBox(k, 1.1, 1.6, 0);
  doorLight(k, 0.38, 1.6, 1.46);
  bare(k, 1.93, 0.75, 0.85, 1);
  farWindows(
    k,
    [
      [-1.2, 1.38, 1.42],
      [1.1, 1.38, 1.42],
    ],
    [[1.97, 1.38, 0]],
    '#8fb0b0',
  );
}

/** A wing with the door in it comes forward from the middle of the house */
function wingCottage(k) {
  const wash = '#f2d9a6',
    straw = '#cdbb95';
  base(k, 3.9, 2.4, 0.45);
  k.push(0, 0, -0.25);
  frame(k, 3.9, 2.4, 1.65, 0.45, wash);
  gabledRoof(k, 3.9, 2.4, 2.05, 2.05, { cover: 'straw', wash, straw });
  k.pop();
  k.push(-0.45, 0, 0.8, WEST);
  base(k, 1.6, 2, 0.45);
  frame(k, 1.6, 2, 1.75, 0.45, wash, 2);
  gabledRoof(k, 1.6, 2, 2.15, 1.35, { cover: 'straw', wash, over: 0.32, straw });
  k.pop();
  door(k, -0.45, 1.64, 1.85, 0.9, '#8fa36a');
  peephole(k, -0.45, 2.75, 1.62, 0, 0.36, 0.5);
  win(k, 1.25, 1.32, 0.97, 0, 0.62, 0.66, '#9fb27c');
  win(k, 1.97, 1.32, -0.3, 1, 0.75, 0.72, '#9fb27c');
  windowBox(k, 1.25, 1.12, 1);
  chimney(k, 1.15, -0.75, 2.3, 4.7, 'brick', BRICKC);
  doorLight(k, 0.25, 1.6, 1.64);
  dove(k, -0.6, 3.92, 0.9, 0.5);
  farWindows(
    k,
    [
      [-0.2, 1.32, 1.47],
      [1.2, 1.32, 1.47],
    ],
    [[1.97, 1.32, 0.6]],
    '#9fb27c',
  );
}

/** A narrow house with its gable to the street, tiled, with a low room at its side */
function gableCottage(k) {
  const wash = '#f0cdb6';
  k.push(0.35, 0, 0, WEST);
  base(k, 3.1, 2.9, 0.45);
  frame(k, 3.1, 2.9, 1.8, 0.45, wash, 1);
  gabledRoof(k, 3.1, 2.9, 2.2, 2.25, { cover: 'tile', wash, hip: 0.85, over: 0.36 });
  k.pop();
  leanTo(k, 'tile', -1.12, -0.15, WEST, 2.5, 0.95, 1.35, 0.85, { material: 'wall', tint: '#d6cbb5' });
  door(k, 0.1, 1.6, 1.9, 0.95, '#8aa06a');
  win(k, 1.12, 1.38, 1.6, 0, 0.6, 0.68, '');
  win(k, 0.35, 2.95, 1.6, 0, 0.62, 0.66, '#9db0bb');
  win(k, 1.83, 1.4, 0.1, 1, 0.75, 0.72, '#9db0bb');
  windowBox(k, 0.35, 1.76, 2, 2.5);
  windowBox(k, 1.12, 1.76, 2);
  chimney(k, 0.95, -0.7, 2.6, 4.95, 'brick', BRICKC);
  doorLight(k, -0.6, 1.6, 1.6);
  cat(k, -1.7, 1.68, 0.5, -0.6);
  farWindows(
    k,
    [
      [-0.95, 1.38, 1.6],
      [0.3, 1.38, 1.6],
    ],
    [],
    '#9db0bb',
  );
}

/** Old and long, its thatch sweeping down over a bread oven at one end */
function sweepCottage(k) {
  const wash = '#f8f1e2',
    straw = '#dcc394';
  k.push(-0.35, 0, 0);
  base(k, 3.2, 2.9, 0.45);
  frame(k, 3.2, 2.9, 1.7, 0.45, wash, 2);
  gabledRoof(k, 3.2, 2.9, 2.1, 2.15, { cover: 'straw', wash, hip: 0.95, straw });
  k.pop();
  leanTo(k, 'straw', 1.22, 0, EAST, 2.4, 0.95, 1.25, 0.75, { material: 'wall', tint: '#d9ceb8', straw });
  door(k, 0.35, 1.49, 1.85, 0.95, '#d79a6c');
  win(k, -1.05, 1.34, 1.47, 0, 0.75, 0.72, '#d79a78');
  k.box('plaster', wash, -0.55, 2.66, 1.05, 0.9, 0.75, 0.95);
  win(k, -0.55, 2.72, 1.54, 0, 0.6, 0.46, '');
  brow(k, -0.55, 2.5, 1.52, 1.25, 0.62, 1.6, straw);
  windowBox(k, -1.05, 1.64, 3);
  chimney(k, 0.75, -0.45, 2.3, 4.8, 'brick', BRICKC);
  climber(k, 0.98, 1.49, 0.45, 2.1, 3);
  bare(k, -1.75, 0.72, 1.45);
  farWindows(k, [[0.35, 1.34, 1.47]], [[1.97, 1.34, 0]], '#d79a78');
}

/** Stone below and boards above, with a balcony full of flowers under the gable */
function balconyCottage(k) {
  k.push(0, 0, -0.15, WEST);
  base(k, 3, 3.5, 0.3);
  k.box('plaster', '#f3ecdc', 0, 1.15, 0, 2.95, 1.9, 3.4);
  k.box('wood', '#b08a62', 0, 2.4, 0, 3.05, 0.75, 3.5);
  gabledRoof(k, 3.1, 3.5, 2.75, 1.7, { cover: 'wood', boards: true, over: 0.5 });
  k.pop();
  const front = 1.4;
  for (const x of [-1.3, 1.3]) k.beam(OAK, [x, 1.85, front], [x, 2.15, front + 0.45], 0.1);
  k.box('wood', OAK, 0, 2.2, front + 0.26, 3.1, 0.08, 0.56);
  for (let x = -1.5; x <= 1.51; x += 0.2)
    k.beam('#c9a57c', [x, 2.22, front + 0.5], [x, 2.7, front + 0.5], 0.06);
  k.beam(OAK, [-1.55, 2.72, front + 0.5], [1.55, 2.72, front + 0.5], 0.08);
  for (const x of [-1, 0, 1]) windowBox(k, x, front + 0.62, x + 1, 2.62);
  win(k, 0, 3, front + 0.08, 0, 0.6, 0.7, '#7fa39c');
  door(k, -0.4, 1.4, 1.75, 0.95, '#7fa39c');
  win(k, 0.95, 1.25, 1.39, 0, 0.66, 0.66, '#d9bd7c');
  for (const z of [-0.8, 0.5]) win(k, 1.74, 1.25, z, 1, 0.6, 0.66, '#d9bd7c');
  chimney(k, -0.85, -0.75, 2.8, 4.8);
  // stones keep the shingles down
  for (const s of [1, -1])
    for (const z of [-1.2, -0.3, 0.6])
      k.add('wall', new THREE.IcosahedronGeometry(0.13, 0), STONEC, s * 1.25, 3.42, z, z * 3);
  farWindows(
    k,
    [
      [-0.6, 1.25, 1.65],
      [0.6, 1.25, 1.65],
    ],
    [[1.74, 1.25, 0.6]],
    '#d9bd7c',
  );
}

const COTTAGES = [browCottage, wingCottage, gableCottage, sweepCottage, balconyCottage];

/* ---------- brick houses ---------- */

function brickFloor(k, w, d) {
  base(k, w + 0.1, d + 0.1, 0.4);
  k.box('brick', BRICKC, 0, 1.3, 0, w, 2, d);
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      for (let i = 0; i < 6; i++)
        k.box(
          'wall',
          '#dcd1bb',
          (x * w) / 2,
          0.55 + i * 0.32,
          (z * d) / 2,
          i % 2 ? 0.34 : 0.24,
          0.27,
          i % 2 ? 0.24 : 0.34,
        );
}

/** The ends of the beams that carry a floor reaching out over the street */
const joists = (k, w, y, z) => {
  for (let x = -w / 2 + 0.2; x < w / 2; x += 0.45) k.box('wood', OLD, x, y, z, 0.13, 0.17, 0.4);
};

/** A window with a roof of its own standing out of a slope. z is where its front stands. */
function dormer(k, x, y, z, cover, wash, shutters) {
  k.box('plaster', wash, x, y, z - 0.55, 0.86, 0.95, 1.1);
  win(k, x, y + 0.02, z + 0.01, 0, 0.5, 0.56, shutters);
  k.push(x, 0, z - 0.5, WEST);
  gable(k, 'plaster', wash, 1.18, 0.9, y + 0.46, 0.56);
  roof(k, cover, 1.1, 0.9, y + 0.44, 0.6, { over: 0.17 });
  k.pop();
}

/** Slate, with a tall bay over the door */
function bayHouse(k) {
  const wash = '#f8f0dd',
    shutters = '#7fa2ab';
  k.push(0, 0, -0.2);
  brickFloor(k, 4, 3);
  frame(k, 4.2, 3.2, 1.75, 2.3, wash);
  gabledRoof(k, 4.2, 3.2, 4.0, 2.35, { cover: 'slate', wash, over: 0.34 });
  k.pop();
  k.push(0, 0, 1.0, WEST);
  frame(k, 1.6, 1.9, 2.1, 2.3, wash, 1);
  gabledRoof(k, 1.6, 1.9, 4.35, 1.4, { cover: 'slate', wash, over: 0.26 });
  k.pop();
  for (const s of [1, -1]) k.beam(OAK, [s * 0.8, 1.7, 1.35], [s * 0.8, 2.3, 1.75], 0.14);
  door(k, 0, 1.34, 2, 1.05, '#5f8f98');
  win(k, 0, 3.3, 1.82, 0, 0.9, 0.85, shutters);
  peephole(k, 0, 4.95, 1.8, 0, 0.38, 0.55);
  for (const x of [-1.4, 1.4]) {
    win(k, x, 1.35, 1.32, 0, 0.6, 0.75, '');
    win(k, x, 3.2, 1.42, 0, 0.55, 0.72, '');
    windowBox(k, x, 1.56, 0, 2.8);
  }
  windowBox(k, 0, 1.98, 1, 2.86);
  for (const z of [-0.95, 0.5]) {
    win(k, 2.02, 1.35, z, 1, 0.6, 0.72, shutters);
    win(k, 2.12, 3.2, z, 1, 0.6, 0.72, shutters);
  }
  peephole(k, 2.09, 4.75, -0.5, 1);
  chimney(k, -1.25, -0.85, 4.6, 7.0, 'brick', BRICKC);
  climber(k, 1.92, 1.34, 0.6, 2.6, 0);
  doorLight(k, -0.75, 1.7, 1.32);
  farWindows(
    k,
    [-1.2, 0, 1.2].flatMap((x) => [
      [x, 1.35, 1.72],
      [x, 3.2, 1.83],
    ]),
    [
      [2.02, 1.35, 0.3],
      [2.12, 3.2, 0.3],
    ],
    shutters,
  );
}

/** Each floor reaches a little further out over the street, with a loft for the merchant's goods */
function merchantHouse(k) {
  const wash = '#f4d79f',
    shutters = '#93a56f';
  k.push(-0.2, 0, 0, WEST);
  brickFloor(k, 3.3, 3.4);
  frame(k, 3.6, 3.6, 1.7, 2.3, wash, 1);
  gabledRoof(k, 3.8, 3.7, 4.0, 2.9, { cover: 'tile', wash, hip: 0.75, over: 0.3 });
  k.pop();
  k.push(-0.2, 0, 0);
  joists(k, 3.5, 2.26, 1.78);
  door(k, 0.2, 1.66, 2, 1.05, '#c98a5c');
  for (const x of [-1.05, 1.35]) win(k, x, 1.35, 1.67, 0, 0.55, 0.75, '');
  for (const x of [-1.15, 0, 1.15]) {
    win(k, x, 3.2, 1.83, 0, 0.55, 0.74, x ? '' : shutters);
    windowBox(k, x, 2.0, 1, 2.8);
  }
  // the loft door and the beam that goods are hauled up by
  k.box('plain', '#9a6a4b', 0, 4.75, 1.86, 0.7, 0.85, 0.08);
  for (const s of [1, -1]) k.beam(OLD, [-s * 0.3, 4.4, 1.92], [s * 0.3, 5.1, 1.92], 0.05);
  k.beam(OAK, [0, 5.42, 1.4], [0, 5.42, 2.4], 0.13);
  k.rod('straw', '#cbb88c', [0, 5.36, 2.32], [0, 4.5, 2.32], 0.018);
  k.rod('metal', '#6b6f77', [0, 4.5, 2.32], [0, 4.4, 2.32], 0.04);
  for (const z of [-0.9, 0.6]) {
    win(k, 1.72, 1.35, z, 1, 0.6, 0.74, shutters);
    win(k, 1.83, 3.2, z, 1, 0.6, 0.74, shutters);
  }
  chimney(k, 0.85, -0.9, 4.6, 7.1, 'brick', BRICKC);
  dove(k, 0.0, 6.98, -0.4, 1.2);
  dove(k, 0.02, 6.98, -0.75, -1.4, '#b9b7bd');
  doorLight(k, 0.95, 1.75, 1.67);
  k.pop();
  leanTo(k, 'tile', 1.52, -0.4, EAST, 2.2, 0.62, 1.05, 0.45, { material: 'wood', tint: OAK });
  farWindows(
    k,
    [
      [-0.6, 1.35, 1.67],
      [0.9, 1.35, 1.67],
      [-0.7, 3.2, 1.83],
      [0.9, 3.2, 1.83],
    ],
    [
      [1.92, 1.35, 0.2],
      [2.03, 3.2, 0.2],
    ],
    shutters,
  );
}

/** Broad and quiet, with two windows in the roof and roses by the door */
function broadHouse(k) {
  const wash = '#f1cfbd',
    shutters = '#93ab9f';
  brickFloor(k, 4, 3.3);
  frame(k, 4.2, 3.5, 1.7, 2.3, wash, 2);
  joists(k, 4.1, 2.26, 1.72);
  gabledRoof(k, 4.2, 3.5, 3.95, 2.45, { cover: 'slate', wash, hip: 1.05, over: 0.34 });
  for (const x of [-0.95, 0.95]) dormer(k, x, 4.85, 1.5, 'slate', wash, '');
  door(k, 0, 1.68, 2, 1.05, '#7f9a5f');
  for (const x of [-1.35, 1.35]) {
    win(k, x, 1.35, 1.67, 0, 0.62, 0.75, shutters);
    win(k, x, 3.15, 1.77, 0, 0.62, 0.72, shutters);
    windowBox(k, x, 1.94, 2, 2.75);
  }
  win(k, 0, 3.15, 1.77, 0, 0.62, 0.72, shutters);
  for (const z of [-0.85, 0.85]) {
    win(k, 2.02, 1.35, z, 1, 0.62, 0.75, shutters);
    win(k, 2.12, 3.15, z, 1, 0.62, 0.72, shutters);
  }
  chimney(k, -1.3, -0.75, 4.5, 6.9, 'brick', BRICKC);
  chimney(k, 1.4, -0.75, 4.5, 6.6, 'brick', BRICKC);
  climber(k, 0.78, 1.68, 0.5, 2.5, 2);
  climber(k, -0.78, 1.68, 0.4, 2.2, 2);
  farWindows(
    k,
    [-1.2, 0, 1.2].flatMap((x) => [
      [x, 1.35, 1.67],
      [x, 3.15, 1.77],
    ]),
    [
      [2.02, 1.35, 0],
      [2.12, 3.15, 0],
    ],
    shutters,
  );
}

/** A round stair tower stands at its corner */
function towerHouse(k) {
  const wash = '#faf3e4',
    shutters = '#8fb0b8';
  k.push(0.2, 0, -0.2);
  brickFloor(k, 3.6, 3.1);
  frame(k, 3.8, 3.3, 1.75, 2.3, wash);
  gabledRoof(k, 3.8, 3.3, 4.0, 2.35, { cover: 'tile', wash, over: 0.34 });
  k.pop();
  k.add('wall', turned([[0.92, -0.3], [0.88, 1], [0.84, 2.35]], 18), '#d9ceb8', -1.45, 0, 1.15); // prettier-ignore
  k.add('plaster', turned([[0.84, 2.3], [0.86, 4.9]], 18), wash, -1.45, 0, 1.15); // prettier-ignore
  k.add('wood', new THREE.TorusGeometry(0.87, 0.07, 5, 20), OLD, -1.45, 2.34, 1.15, 0, EAST);
  k.add('wood', new THREE.TorusGeometry(0.88, 0.07, 5, 20), OLD, -1.45, 4.85, 1.15, 0, EAST);
  k.push(-1.45, 0, 1.15);
  cone(k, 1.12, 4.85, 2.1, 9, 'tile');
  vane(k, 0, 6.95, 0);
  for (const [y, a] of [
    [1.5, 0.35],
    [3.5, 0.9],
    [4.2, -0.35],
  ]) {
    k.push(0, 0, 0, a);
    peephole(k, 0, y, 0.85, 0, 0.32, 0.6);
    k.pop();
  }
  k.pop();
  door(k, 0.15, 1.38, 2, 1, '#6f9aa6');
  win(k, 1.35, 1.35, 1.37, 0, 0.62, 0.75, shutters);
  for (const x of [0.15, 1.35]) {
    win(k, x, 3.2, 1.47, 0, 0.6, 0.74, shutters);
    windowBox(k, x, 1.64, 3, 2.78);
  }
  dormer(k, 0.85, 4.92, 1.2, 'tile', wash, '');
  for (const z of [-1, 0.5]) {
    win(k, 2.02, 1.35, z, 1, 0.6, 0.75, shutters);
    win(k, 2.12, 3.2, z, 1, 0.6, 0.74, shutters);
  }
  chimney(k, 1.2, -0.95, 4.6, 6.9, 'brick', BRICKC);
  doorLight(k, 0.85, 1.75, 1.38);
  bare(k, 2.13, 2.5, -0.25, 1);
  farWindows(
    k,
    [-1.2, 0.8].flatMap((x) => [
      [x, 1.35, 1.77],
      [x, 3.2, 1.87],
    ]),
    [
      [1.62, 1.35, 1],
      [1.72, 3.2, 1],
    ],
    shutters,
  );
}

const HOUSES = [bayHouse, merchantHouse, broadHouse, towerHouse];

function windowBox(k, x, z, look, y = 0.95) {
  k.box('wood', '#a9835c', x, y - 0.08, z, 0.8, 0.17, 0.2);
  blossom(k, x, y + 0.02, z + 0.02, 0.76, look);
}

export const homePlans = {
  home: (k, variant) => COTTAGES[variant](k),
  house: (k, variant) => HOUSES[variant](k),
};
export const HOME_VARIANTS = { home: COTTAGES.length, house: HOUSES.length };
