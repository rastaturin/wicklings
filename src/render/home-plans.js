import * as THREE from 'three';
import { BRICKC, IRONC, OAK, OLD, base, chimney, footRing, turned } from './building-parts.js';
import { blossom, climber } from './greenery.js';
import { door, farWindows, peephole, win } from './openings.js';
import { cat, doorLight, dove, vane } from './ornaments.js';
import { brow, cone, roof, thatchedCone } from './roofs.js';
import { bare, frame, gable, gabledRoof, leanTo } from './walls.js';

/* ---------- homes: no two neighbours build alike ---------- */
// Each stands with its door to the south (+z) and the middle of its plot at 0.

const EAST = Math.PI / 2;
const WEST = -Math.PI / 2;

/** Thatch that comes low over the ends, and two windows looking out from under it */
function browCottage(k, paint) {
  const wash = ['#f8f0dd', '#e9a58c'][paint],
    straw = '#f7da92';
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
function wingCottage(k, paint) {
  const wash = ['#f0bf62', '#fbf4e4'][paint],
    straw = '#d0a470';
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

/** Tall and narrow, its steep gable to the street and a low room at its side */
function gableCottage(k, paint) {
  const wash = ['#e59a7c', '#b9cf9a'][paint],
    straw = '#ecca84',
    shutters = '#fbf4e4';
  k.push(0.4, 0, 0, WEST);
  base(k, 3.1, 2.7, 0.45);
  frame(k, 3.1, 2.7, 2.1, 0.45, wash, 1);
  gabledRoof(k, 3.1, 2.7, 2.5, 3.0, { cover: 'straw', wash, over: 0.34, straw });
  k.pop();
  leanTo(k, 'straw', -0.95, -0.15, WEST, 2.4, 1.0, 1.35, 0.85, { material: 'plaster', tint: wash, straw });
  door(k, 0.05, 1.6, 1.9, 0.95, '#4f87a0');
  win(k, 1.12, 1.45, 1.6, 0, 0.6, 0.72, '');
  win(k, 0.4, 3.25, 1.6, 0, 0.66, 0.8, shutters);
  win(k, 1.78, 1.5, 0.1, 1, 0.75, 0.78, shutters);
  windowBox(k, 0.4, 1.76, 2, 2.76);
  windowBox(k, 1.12, 1.76, 2);
  chimney(k, 0.95, -0.75, 3.2, 5.7);
  doorLight(k, -0.65, 1.6, 1.6);
  cat(k, -1.55, 1.95, 0.5, -0.6);
  farWindows(
    k,
    [
      [-0.95, 1.45, 1.6],
      [0.2, 1.45, 1.6],
    ],
    [],
    shutters,
  );
}

/** Old and long, its thatch sweeping down over a bread oven at one end */
function sweepCottage(k, paint) {
  const wash = ['#9cc3d3', '#f3cf80'][paint],
    straw = '#d8d0ba';
  k.push(-0.35, 0, 0);
  base(k, 3.2, 2.9, 0.45);
  frame(k, 3.2, 2.9, 1.7, 0.45, wash, 2);
  gabledRoof(k, 3.2, 2.9, 2.1, 2.15, { cover: 'straw', wash, hip: 0.95, straw });
  k.pop();
  leanTo(k, 'straw', 1.22, 0, EAST, 2.4, 0.95, 1.25, 0.75, { tint: wash, straw });
  door(k, 0.35, 1.49, 1.85, 0.95, '#d79a6c');
  win(k, -1.05, 1.34, 1.47, 0, 0.75, 0.72, '#fbf4e4');
  k.box('plaster', wash, -0.55, 2.66, 1.05, 0.9, 0.75, 0.95);
  win(k, -0.55, 2.72, 1.54, 0, 0.6, 0.46, '');
  brow(k, -0.55, 2.5, 1.52, 1.25, 0.62, 1.6, straw);
  windowBox(k, -1.05, 1.64, 3);
  chimney(k, 0.75, -0.45, 2.3, 4.8, 'brick', BRICKC);
  climber(k, 0.98, 1.49, 0.45, 2.1, 3);
  bare(k, -1.75, 0.72, 1.45);
  farWindows(k, [[0.35, 1.34, 1.47]], [[1.97, 1.34, 0]], '#fbf4e4');
}

/** As round as a loaf, under a pointed hat of thatch */
function roundCottage(k, paint) {
  const wash = ['#fdf6e6', '#a9cbd6'][paint],
    straw = '#fbdf98',
    r = 1.62;
  k.add('wall', turned([[r + 0.12, -0.3], [r + 0.08, 0.5]], 26), '#d6cbb5'); // prettier-ignore
  k.add('plaster', turned([[r, 0.45], [r + 0.03, 1.2], [r - 0.04, 2.65]], 26), wash); // prettier-ignore
  thatchedCone(k, 2.12, 2.5, 2.9, straw);
  footRing(k, r + 0.12);
  door(k, 0, r - 0.02, 1.9, 0.95, '#d2553f');
  for (const a of [0.85, 1.65, -0.85, 3.1]) {
    k.push(0, 0, 0, a);
    win(k, 0, 1.5, r + 0.02, 0, 0.64, 0.8, '#d2553f');
    windowBox(k, 0, r + 0.14, 1, 1.04);
    k.pop();
  }
  chimney(k, -0.8, -0.6, 2.9, 5.2);
  doorLight(k, 0.68, 1.6, r - 0.18);
}

const PAINTS = 2; // each shape comes in two colours, so that neighbours of one shape can still differ
const COTTAGES = [browCottage, wingCottage, gableCottage, sweepCottage, roundCottage];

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
export function dormer(k, x, y, z, cover, wash, shutters) {
  k.box('plaster', wash, x, y, z - 0.55, 0.86, 0.95, 1.1);
  win(k, x, y + 0.02, z + 0.01, 0, 0.5, 0.56, shutters);
  k.push(x, 0, z - 0.5, WEST);
  gable(k, 'plaster', wash, 1.18, 0.9, y + 0.46, 0.56);
  roof(k, cover, 1.1, 0.9, y + 0.44, 0.6, { over: 0.17 });
  k.pop();
}

/** A front that ends in slabs, w wide on the ground, h high from y, at z */
function stepGable(k, tint, trim, x, y, z, w, h) {
  const n = 5;
  for (let i = 0; i < n; i++) {
    const wide = w * (1 - i / n) + 0.1,
      up = y + ((i + 0.5) * h) / n;
    k.box('brick', tint, x, up, z, wide, h / n + 0.02, 0.36);
    for (const s of [1, -1]) k.box('plain', trim, x + s * (wide / 2 - w / n / 4), up + h / n / 2 + 0.05, z, w / n / 2 + 0.16, 0.12, 0.48); // prettier-ignore
  }
  k.box('plain', trim, x, y + h + 0.3, z, 0.3, 0.5, 0.34);
}

/** Brick to the top, with a gable like a stair */
function stepHouse(k, paint) {
  const brick = ['#dd7d5c', '#f0cf9c'][paint],
    trim = '#fbf4e4',
    shutters = '#4d7d6b';
  base(k, 3.8, 3.5, 0.4);
  k.box('brick', brick, 0, 2.35, 0, 3.8, 4.1, 3.4);
  k.push(0, 0, 0, WEST);
  gable(k, 'brick', brick, 3.3, 3.8, 4.4, 2.6);
  roof(k, 'slate', 3.0, 3.6, 4.4, 2.5, { over: 0.12 });
  k.pop();
  for (const z of [1.56, -1.56]) stepGable(k, brick, trim, 0, 4.35, z, 3.8, 3.0);
  for (const y of [2.42, 4.38]) k.box('plain', trim, 0, y, 0, 3.94, 0.14, 3.58);
  door(k, 0, 1.7, 2, 1.1, shutters);
  for (const x of [-1.25, 1.25]) win(k, x, 1.4, 1.72, 0, 0.6, 0.85, '');
  for (const x of [-1.2, 0, 1.2]) win(k, x, 3.35, 1.72, 0, 0.62, 0.95, '');
  for (const x of [-1.2, 1.2]) windowBox(k, x, 1.9, 0, 2.82);
  win(k, 0, 5.1, 1.76, 0, 0.8, 0.8, shutters);
  peephole(k, 0, 6.4, 1.76, 0, 0.36, 0.55);
  for (const z of [-0.85, 0.75]) {
    win(k, 1.92, 1.4, z, 1, 0.6, 0.8, shutters);
    win(k, 1.92, 3.35, z, 1, 0.6, 0.9, shutters);
  }
  chimney(k, 1.0, -0.6, 5, 7.4, 'brick', BRICKC);
  doorLight(k, -0.78, 1.75, 1.7);
  farWindows(
    k,
    [-1.1, 1.1].flatMap((x) => [
      [x, 1.4, 1.72],
      [x, 3.35, 1.72],
    ]),
    [
      [1.92, 1.4, 0.2],
      [1.92, 3.35, 0.2],
    ],
    shutters,
  );
}

/** Each floor reaches a little further out over the street, with a loft for the merchant's goods */
function merchantHouse(k, paint) {
  const wash = ['#fdf6e6', '#f0c878'][paint],
    shutters = '#5f8f6a';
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

/** The outline of a gable that swings in and out like a bell, w wide and h high */
function bellShape(w, h) {
  const s = new THREE.Shape(),
    side = (x) => (w / 2) * x;
  s.moveTo(side(-1), 0);
  s.lineTo(side(1), 0);
  s.lineTo(side(1), h * 0.1);
  s.quadraticCurveTo(side(0.62), h * 0.16, side(0.56), h * 0.42);
  s.quadraticCurveTo(side(0.52), h * 0.62, side(0.34), h * 0.7);
  s.lineTo(side(0.34), h * 0.8);
  s.absellipse(0, h * 0.8, side(0.34), h * 0.2, 0, Math.PI, false, 0);
  s.lineTo(side(-0.34), h * 0.7);
  s.quadraticCurveTo(side(-0.52), h * 0.62, side(-0.56), h * 0.42);
  s.quadraticCurveTo(side(-0.62), h * 0.16, side(-1), h * 0.1);
  return s;
}

/** Painted yellow, with a front that curls up like a bell */
function bellHouse(k, paint) {
  const wash = ['#f3c257', '#8dbccb'][paint],
    trim = '#fdf8ec',
    shutters = '#4f87a0';
  base(k, 3.9, 3.5, 0.4);
  k.box('plaster', wash, 0, 2.3, 0, 3.8, 4.0, 3.4);
  k.push(0, 0, 0, WEST);
  gable(k, 'plaster', wash, 3.3, 3.8, 4.3, 2.1);
  roof(k, 'crimson', 3.0, 3.6, 4.3, 2.0, { over: 0.14 });
  k.pop();
  for (const z of [1.5, -1.74]) {
    const flat = (w, h, deep) => new THREE.ExtrudeGeometry(bellShape(w, h), { depth: deep, bevelEnabled: false, curveSegments: 10 }); // prettier-ignore
    k.add('plain', flat(4.1, 3.35, 0.2), trim, 0, 4.25, z);
    k.add('plaster', flat(3.7, 3.1, 0.28), wash, 0, 4.25, z - 0.04);
  }
  for (const s of [1, -1])
    for (const t of [1, -1]) k.box('plain', trim, s * 1.86, 2.35, t * 1.66, 0.3, 3.95, 0.24);
  for (const y of [2.35, 4.3]) k.box('plain', trim, 0, y, 0, 3.96, 0.15, 3.58);
  door(k, 0, 1.7, 2, 1.1, '#c8553d');
  for (const x of [-1.15, 1.15]) {
    win(k, x, 1.4, 1.72, 0, 0.6, 0.85, '');
    win(k, x, 3.3, 1.72, 0, 0.62, 0.9, shutters);
  }
  win(k, 0, 5.15, 1.76, 0, 0.7, 0.85, shutters);
  k.box('wall', '#d6cbb5', 0, 2.6, 1.95, 1.3, 0.14, 0.6); // a balcony over the door
  for (let x = -0.6; x <= 0.61; x += 0.2) k.rod('metal', IRONC, [x, 2.65, 2.2], [x, 3.1, 2.2], 0.025);
  k.rod('metal', IRONC, [-0.62, 3.1, 2.2], [0.62, 3.1, 2.2], 0.035);
  win(k, 0, 3.35, 1.72, 0, 0.66, 1.1, '');
  windowBox(k, 0, 2.3, 0, 2.95);
  for (const z of [-0.85, 0.75]) {
    win(k, 1.92, 1.4, z, 1, 0.6, 0.8, shutters);
    win(k, 1.92, 3.3, z, 1, 0.6, 0.85, shutters);
  }
  chimney(k, 1.05, -0.6, 4.8, 7.0, 'brick', BRICKC);
  climber(k, 0.78, 1.7, 0.45, 2.3, 3);
  farWindows(
    k,
    [-1.1, 1.1].flatMap((x) => [
      [x, 1.4, 1.72],
      [x, 3.3, 1.72],
    ]),
    [
      [1.92, 1.4, 0],
      [1.92, 3.3, 0],
    ],
    shutters,
  );
}

/** A round stair tower stands at its corner */
function towerHouse(k, paint) {
  const wash = ['#f2b9a2', '#fbf4e4'][paint],
    shutters = '#5b8296';
  k.push(0.2, 0, -0.2);
  brickFloor(k, 3.6, 3.1);
  frame(k, 3.8, 3.3, 1.75, 2.3, wash);
  gabledRoof(k, 3.8, 3.3, 4.0, 2.35, { cover: 'slate', wash, over: 0.34 });
  k.pop();
  k.add('wall', turned([[0.92, -0.3], [0.88, 1], [0.84, 2.35]], 18), '#d9ceb8', -1.45, 0, 1.15); // prettier-ignore
  k.add('plaster', turned([[0.84, 2.3], [0.86, 4.9]], 18), wash, -1.45, 0, 1.15); // prettier-ignore
  k.add('wood', new THREE.TorusGeometry(0.87, 0.07, 5, 20), OLD, -1.45, 2.34, 1.15, 0, EAST);
  k.add('wood', new THREE.TorusGeometry(0.88, 0.07, 5, 20), OLD, -1.45, 4.85, 1.15, 0, EAST);
  k.push(-1.45, 0, 1.15);
  cone(k, 1.2, 4.85, 2.9, 11, 'slate');
  vane(k, 0, 7.75, 0);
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
  dormer(k, 0.85, 4.92, 1.2, 'slate', wash, '');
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

const HOUSES = [stepHouse, merchantHouse, bellHouse, towerHouse];

function windowBox(k, x, z, look, y = 0.95) {
  k.box('wood', '#a9835c', x, y - 0.08, z, 0.8, 0.17, 0.2);
  blossom(k, x, y + 0.02, z + 0.02, 0.76, look);
}

export const homePlans = {
  home: (k, variant) => COTTAGES[variant % COTTAGES.length](k, Math.floor(variant / COTTAGES.length)),
  house: (k, variant) => HOUSES[variant % HOUSES.length](k, Math.floor(variant / HOUSES.length)),
};
export const HOME_VARIANTS = { home: COTTAGES.length * PAINTS, house: HOUSES.length * PAINTS };
