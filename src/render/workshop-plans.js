import * as THREE from 'three';
import { TAU } from '../util/math.js';
import {
  IRONC,
  OAK,
  OLD,
  PALE,
  STONEC,
  anvil,
  base,
  facets,
  flags,
  footRing,
  footStones,
  posts,
  stone,
  turned,
} from './building-parts.js';
import { door, farWindows, peephole, win } from './openings.js';
import { awning, landmark, pennant, vane, wheel } from './ornaments.js';
import { rand } from './random.js';
import { cone, roof, surface } from './roofs.js';
import { toolOn } from './tool-shapes.js';
import { frame, gable, gabledRoof, truss } from './walls.js';

/* ---------- workshops: each trade has one big thing that says from far away what is done there ---------- */
// Each stands with its door to the south (+z) and the middle of its plot at 0. People work before the door.

const WEST = -Math.PI / 2;
const EMBER = '#ff9a45';
const CUT = '#ecd0a0'; // wood that has just been sawn

/** Logs lying side by side and on top of one another, their fresh ends to the south and north */
function logStack(k, x, z, long, wide, rows) {
  const r = 0.23;
  for (let row = 0; row < rows; row++)
    for (let i = 0; i < wide - row; i++) {
      const at = x + (i - (wide - row - 1) / 2) * r * 2,
        y = r + row * r * 1.74,
        out = long / 2 + rand(-0.08, 0.08);
      k.rod('wood', '#8a694c', [at, y, z - out], [at, y, z + out], r, r * 0.96, 9);
      k.rod('plain', CUT, [at, y, z - out - 0.015], [at, y, z + out + 0.015], r * 0.8, r * 0.8, 9);
    }
}

/** The axe in the stump, and the roof that comes down to the ground */
function woodcutter(k) {
  const w = 3.3,
    h = 3.7,
    x = -0.55;
  footStones(k, 4.4, 3.4);
  k.push(x, 0, -0.1, WEST);
  gable(k, 'plain', '#2b1f17', 2.9, w, 0.25, h);
  for (const s of [1, -1])
    for (let i = 0; i < 12; i++) {
      const y = 0.3 + i * 0.28,
        half = (w / 2) * (1 - (y - 0.1) / h) + 0.06;
      if (half < 0.15) break;
      k.rod('wood', i % 2 ? '#b98f64' : '#a87f57', [s * 1.42, y, -half], [s * 1.42, y, half], 0.15, 0.15, 8);
    }
  roof(k, 'bark', 2.9, w, 0.25, h, { over: 0.36 });
  k.pop();
  door(k, x, 1.5, 1.8, 0.95, '#d9a860', '');
  peephole(k, x, 2.75, 1.5, 0, 0.42, 0.55);
  for (const s of [1, -1]) {
    // antlers over the door
    k.rod('plain', '#f3ead6', [x + s * 0.05, 3.25, 1.55], [x + s * 0.5, 3.6, 1.75], 0.05, 0.035, 5);
    k.rod('plain', '#f3ead6', [x + s * 0.5, 3.6, 1.75], [x + s * 0.45, 4.0, 1.7], 0.035, 0.012, 5);
    k.rod('plain', '#f3ead6', [x + s * 0.3, 3.45, 1.66], [x + s * 0.22, 3.82, 1.7], 0.03, 0.012, 5);
  }
  logStack(k, 1.75, -0.35, 2.7, 3, 3);
  k.rod('wood', '#8a694c', [1.45, -0.1, 1.55], [1.45, 0.5, 1.55], 0.4, 0.34, 11);
  k.rod('plain', CUT, [1.45, 0.49, 1.55], [1.45, 0.52, 1.55], 0.3, 0.3, 11);
  k.push(1.62, 2.42, 1.48, Math.PI / 4 + 1.57, Math.PI, 0.5).scale(1.9); // the blade is in the wood
  toolOn(k, 'axe', 0, 0, 0, 0, 0, 0);
  k.pop();
}

/** A round blade with teeth, standing across z */
function sawBlade(r) {
  const s = new THREE.Shape(),
    teeth = 22;
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * TAU,
      b = ((i + 0.75) / teeth) * TAU;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * 0.87, Math.sin(a) * r * 0.87);
    s.lineTo(Math.cos(b) * r, Math.sin(b) * r);
  }
  return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false });
}

/** The great blade out in the open, and a shed of fresh boards behind it */
function sawmill(k) {
  footStones(k, 5.6, 3.4, 3);
  flags(k, 0.4, 0.6, 5, 2.2);
  k.push(-1.25, 0, -0.35);
  k.box('wall', STONEC, 0, 0.12, -1.1, 3.1, 0.5, 0.3);
  k.box('wood', '#d9b684', 0, 1.75, -1.1, 3.1, 3, 0.12);
  k.box('wood', '#d9b684', -1.5, 1.4, -0.35, 0.12, 2.5, 1.6);
  for (const x of [-1.5, 1.5]) {
    k.beam(OAK, [x, -0.2, 1.1], [x, 2.05, 1.1], 0.2);
    k.beam(OAK, [x, -0.2, -1.1], [x, 3.3, -1.1], 0.2);
    k.beam(OAK, [x, 2.0, 1.1], [x, 3.25, -1.1], 0.16);
  }
  k.beam(OAK, [-1.6, 2.0, 1.1], [1.6, 2.0, 1.1], 0.18);
  k.push(0, 0, -1.1);
  roof(k, 'fresh', 3.1, 4.4, 2.05, 1.3, { over: 0.3, sides: [1] });
  k.pop();
  k.pop();
  // the log on its bed, half sawn
  for (const x of [0.15, 2.5]) for (const z of [0.1, 0.9]) k.beam(OLD, [x, -0.1, z], [x, 0.62, z], 0.16);
  for (const z of [0.1, 0.9]) k.beam(OAK, [-0.1, 0.66, z], [2.75, 0.66, z], 0.16);
  k.rod('wood', '#8a694c', [-0.5, 1.0, 0.5], [2.75, 1.0, 0.5], 0.33, 0.3, 11);
  k.rod('plain', CUT, [-0.52, 1.0, 0.5], [2.78, 1.0, 0.5], 0.26, 0.26, 11);
  k.add('plain', sawBlade(1.28), '#ffffff', 1.25, 1.28, 0.5);
  k.rod('metal', IRONC, [1.25, 1.28, 0.34], [1.25, 1.28, 0.7], 0.2, 0.2, 10);
  k.add('plain', new THREE.ConeGeometry(0.75, 0.42, 12), '#efd6a0', 1.3, 0.16, 1.05); // sawdust
  for (let i = 0; i < 6; i++)
    for (const x of [1.5, 2.1])
      k.box('wood', CUT, x, 0.12 + i * 0.13, -1.0, 0.5, 0.1, 1.5, rand(-0.05, 0.05));
}

/** A bottle of brick, black at the mouth */
function kiln(k) {
  k.add('brick', turned([[1.72, -0.3], [1.78, 0.6], [1.74, 1.5], [1.5, 2.3], [1.05, 3.2], [0.72, 4]], 20), '#e58f62'); // prettier-ignore
  k.add('brick', turned([[0.72, 4], [0.58, 4.6], [0.55, 5.1], [0.7, 5.22], [0.7, 5.42], [0.42, 5.42], [0.4, 5]], 20), '#6b5148'); // prettier-ignore
  for (const [y, r] of [
    [0.95, 1.79],
    [2.1, 1.6],
    [3.9, 0.78],
  ])
    // prettier-ignore
    k.add('metal', new THREE.TorusGeometry(r, 0.06, 5, 26), IRONC, 0, y, 0, 0, Math.PI / 2);
  k.box('brick', '#d47f56', 0, 0.75, 1.5, 1.7, 1.9, 0.6);
  k.box('wall', '#dccfb8', 0, 1.74, 1.52, 1.95, 0.2, 0.75);
  mouth(k, 0, 0.1, 1.81, 1.05, 1.3);
  k.rod('lit', '#1d1412', [0, 5.2, 0], [0, 5.24, 0], 0.5, 0.5, 16);
  k.fireAt = [0, 0.62, 1.86, 0.85, 0.85];
  k.smokeAt = [0, 5.5, 0];
  footRing(k, 1.8);
  flags(k, 0, 2.35, 2, 0.9);
  for (let i = 0; i < 18; i++)
    k.box('brick', '#e58f62', 1.55 + (i % 3) * 0.02, 0.08 + ((i / 6) | 0) * 0.16, 0.6 + (i % 6) * 0.19, 0.34, 0.15, 0.17); // prettier-ignore
  for (let i = 0; i < 9; i++)
    k.add('plain', new THREE.IcosahedronGeometry(0.13 + rand(0.08), 0), '#33302f', -1.6 + rand(-0.3, 0.3), 0.1 + rand(0.16), 1.45 + rand(-0.25, 0.25)); // prettier-ignore
}

/** The dark mouth of a furnace in the front wall, with embers on its floor */
function mouth(k, x, y, z, w, h) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h - w / 2);
  s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false);
  k.add('lit', new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }), '#2a1510', x, y, z);
  for (let i = 0; i < 7; i++)
    k.add('lit', new THREE.IcosahedronGeometry(w * 0.11, 0), i % 2 ? EMBER : '#e0602c', x + (i / 6 - 0.5) * w * 0.72, y + 0.08 + (i % 3) * 0.07, z + 0.03); // prettier-ignore
}

/** White, round and tall under a blue cap */
function mill(k) {
  const wash = '#fdf8ec';
  k.add('wall', turned([[2.2, -0.3], [2.08, 1.05]]), '#d6cbb5'); // prettier-ignore
  k.add('plaster', turned([[2.05, 1], [1.8, 2.4], [1.6, 3.9], [1.52, 5.2]]), wash); // prettier-ignore
  k.add('wood', new THREE.TorusGeometry(1.6, 0.11, 5, 20), OLD, 0, 5.12, 0, 0, Math.PI / 2);
  cone(k, 2.0, 5.15, 2.5, 9, 'sky');
  vane(k, 0, 7.6, 0);
  k.rod('wood', OLD, [0, 5.3, 1.2], [0, 5.4, 2.35], 0.16, 0.13, 8);
  door(k, 0, 2.05, 1.95, 1, '#4f87a0');
  peephole(k, 0, 3.3, 1.72, 0, 0.46, 0.7);
  for (const [y, a, out] of [
    [1.85, 1.5, 1.93],
    [3.5, 0.95, 1.69],
    [4.4, 1.75, 1.6],
  ]) {
    k.push(0, 0, 0, a);
    win(k, 0, y, out, 0, 0.6, 0.7, y < 2 ? '#4f87a0' : '');
    k.pop();
  }
  k.sailAt = [0, 5.4, 2.3];
  footRing(k, 2.2);
  flags(k, 0, 2.9, 1.4, 1);
  k.rod('wall', '#d6cbb5', [1.8, 0, 2.05], [1.8, 0.22, 2.05], 0.45, 0.45, 16);
}

/** A pretzel over the door, a striped awning over the loaves, and the great oven beside it */
function bakery(k) {
  const wash = '#fbe3a6',
    x = -1.15;
  k.push(x, 0, -0.2, WEST);
  base(k, 3, 3.1, 0.4);
  frame(k, 3, 3.1, 1.95, 0.4, wash, 2);
  gabledRoof(k, 3, 3.1, 2.3, 2.25, { cover: 'apricot', wash, over: 0.34 });
  k.pop();
  door(k, -0.3, 1.32, 1.9, 0.95, '#c8553d');
  win(k, -1.75, 1.45, 1.33, 0, 1.1, 0.8, '');
  awning(k, -1.75, 2.35, 1.3, 1.75, 0.6, ['#d2553f', '#fbf4e4']);
  k.box('wood', PALE, -1.75, 0.8, 1.62, 1.5, 0.1, 0.5);
  for (let i = 0; i < 5; i++)
    k.add('plain', new THREE.SphereGeometry(0.15, 8, 6).scale(0.85, 0.8, 1.2), '#d99a4e', -2.3 + i * 0.28, 0.93, 1.66); // prettier-ignore
  landmark(k, x, 3.35, 1.62, 'pretzel', 2.7, 0.35);
  farWindows(k, [[0.3, 1.5, 1.72], [1.9, 1.5, 1.72]], [[2.72, 1.5, 0.3]], '#d2553f'); // prettier-ignore
  // the oven: a white dome with a fat chimney
  k.push(1.6, 0, -0.1);
  k.add('wall', turned([[1.28, -0.3], [1.25, 0.6]], 20), '#cbbca3'); // prettier-ignore
  k.add('plaster', turned([[1.22, 0.58], [1.24, 0.9], [1.12, 1.45], [0.85, 1.9], [0.5, 2.15]], 22), '#fbf4e4'); // prettier-ignore
  k.add('brick', turned([[0.55, 2.0], [0.46, 2.4], [0.4, 4.1], [0.52, 4.2], [0.52, 4.4], [0.3, 4.4], [0.28, 4.1]], 14), '#e0875c'); // prettier-ignore
  k.rod('lit', '#1d1412', [0, 4.25, 0], [0, 4.28, 0], 0.36, 0.36, 14);
  k.box('brick', '#e0875c', 0, 0.75, 1.08, 1.35, 1.5, 0.5);
  mouth(k, 0, 0.62, 1.34, 0.8, 0.78);
  k.pop();
  footRing(k, 1.2);
  k.fireAt = [1.6, 0.95, 1.31, 0.6, 0.5];
  k.smokeAt = [1.6, 4.5, -0.1];
  flags(k, 1.5, 1.75, 1.8, 0.6);
}

/** Striped canvas stretched over poles, with a bench as long as the tent */
function workbench(k) {
  const w = 3.3,
    d = 2.3,
    h = 0.85,
    eave = 2.05,
    stripes = 10,
    dyes = ['#5f93a6', '#f6ecd6'];
  flags(k, 0, 0.2, 3.6, 2.4);
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      k.beam(OAK, [(x * w) / 2, -0.2, (z * d) / 2], [(x * w) / 2, eave + 0.12, (z * d) / 2], 0.13);
      stone(k, (x * w) / 2 + 0.1, (z * d) / 2 + 0.1, 0.13);
    }
    k.beam(OAK, [(x * w) / 2, -0.2, 0], [(x * w) / 2, eave + h + 0.3, 0], 0.13);
  }
  for (const s of [1, -1])
    for (let i = 0; i < stripes; i++) {
      const at = (u) => (i + u) / stripes - 0.5;
      const strip = surface(
        3,
        8,
        (u, v) => {
          const along = at(u),
            sag = 0.14 * Math.cos(along * Math.PI) * (0.4 + v); // cloth hangs between the poles
          return [along * (w + 0.3), eave + h * (1 - v) ** 1.35 - sag - 0.2 * Math.max(0, v - 0.86) * 5, s * Math.min(v / 0.88, 1) * (d / 2 + 0.2)]; // prettier-ignore
        },
        () => [1, 1, 1],
        w / stripes,
        d / 2,
      );
      k.add('straw', strip, dyes[i % 2]);
    }
  k.box('wood', '#d9b684', 0, 0.86, -0.1, 2.7, 0.16, 0.85);
  for (const x of [-1.15, 1.15]) for (const z of [-0.4, 0.2]) k.beam(OAK, [x, 0, z], [x, 0.8, z], 0.15);
  toolOn(k, 'hammer', -0.7, 0.98, -0.1, 0.7, Math.PI / 2, 0, 1.3);
  toolOn(k, 'axe', 0.5, 0.98, 0.1, -0.9, Math.PI / 2, 0);
  for (let i = 0; i < 4; i++) k.box('wood', OAK, 0, 0.45 + i * 0.24, -1.12, 3.2, 0.22, 0.05);
  // a ladder half made, and a barrel of handles
  for (const s of [1, -1])
    k.beam('#d9b684', [1.75 + s * 0.02, 0, 0.8 + s * 0.22], [1.6, 2.5, -0.2 + s * 0.2], 0.08);
  for (let i = 1; i < 7; i++) {
    const t = i / 7;
    k.beam(
      '#d9b684',
      [1.75 - 0.15 * t, 2.5 * t, 0.58 - t * 0.98],
      [1.75 - 0.15 * t, 2.5 * t, 1.02 - t * 1.02],
      0.06,
    );
  }
  k.push(-1.35, 0, 1.25);
  k.rod('wood', OAK, [0, 0, 0], [0, 0.62, 0], 0.27, 0.27, 12);
  for (const id of ['pick2', 'hammer', 'axe']) toolOn(k, id, rand(-0.1, 0.1), 0.35, rand(-0.1, 0.1), rand(6), rand(-0.2, 0.2), rand(-0.2, 0.2)); // prettier-ignore
  k.pop();
}

/** Black slates, and a chimney as broad as a room with the fire at its foot */
function smithy(k) {
  const x = 0.75;
  k.push(x, 0, -0.15);
  base(k, 3.9, 3, 0.25);
  k.box('wall', '#b3aca0', 0, 1.2, -1.35, 3.9, 2.3, 0.35);
  k.box('wall', '#b3aca0', 1.8, 1.2, -0.6, 0.35, 2.3, 1.7);
  k.beam(OLD, [1.85, -0.2, 1.4], [1.85, 2.35, 1.4], 0.24);
  k.beam(OLD, [-1.95, 2.35, 1.4], [1.95, 2.35, 1.4], 0.22);
  roof(k, 'soot', 3.9, 3, 2.3, 1.75, { over: 0.38 });
  gable(k, 'wood', OLD, 3.9, 3, 2.3, 1.75);
  truss(k, 3.9, 3, 2.3, 1.55);
  k.pop();
  // the stack
  k.push(-1.85, 0, 0);
  k.add('wall', facets([[1.02, -0.3], [1.0, 2.3], [0.66, 3.3], [0.6, 5.6]]), '#b3aca0'); // prettier-ignore
  k.add('wall', facets([[0.61, 5.5], [0.78, 5.7], [0.78, 6.05], [0.64, 6.1], [0.62, 6.5]]), '#5a5654'); // prettier-ignore
  k.box('lit', '#1d1412', 0, 6.4, 0, 1.24, 0.05, 1.24);
  k.box('lit', '#b5482a', 0, 6.41, 0, 0.5, 0.05, 0.5); // a glow from the fire below
  k.box('wall', '#8f887e', 0, 1.62, 1.1, 1.7, 0.3, 0.35);
  mouth(k, 0, 0.5, 1.01, 1.25, 1.1);
  k.box('wall', '#8f887e', 0, 0.28, 1.15, 1.6, 0.5, 0.45);
  landmark(k, 0, 4.55, 0.78, 'horseshoe', 2.6, 0);
  k.pop();
  k.fireAt = [-1.85, 1.0, 1.08, 1.0, 0.8];
  k.smokeAt = [-1.85, 6.7, 0];
  flags(k, 0.6, 1.75, 3.6, 0.9);
  anvil(k, 0.98, 1.75);
  k.rod('wood', OAK, [2.2, 0.02, 1.7], [2.2, 0.6, 1.7], 0.3, 0.33, 12);
  k.rod('plain', '#5f8fa0', [2.2, 0.56, 1.7], [2.2, 0.58, 1.7], 0.29, 0.29, 12);
  wheel(k, 2.95, 0, -0.4, Math.PI / 2, 0.55);
}

/** A crane as old harbours have them: a tall house of tarred boards with a wheel to walk in */
function crane(k) {
  const tar = '#6b5142';
  footStones(k, 3, 3.1, 0);
  for (let i = 0; i < 7; i++) k.box('wood', i % 2 ? PALE : OAK, 0, 0.06, -1.35 + i * 0.45, 2.9, 0.1, 0.42);
  k.push(-0.35, 0, -0.35);
  posts(k, 1.7, 1.7, 2.2, 0.22);
  k.add('wood', facets([[0.98, 2.15], [0.8, 4.3]]), tar); // prettier-ignore
  k.box('wood', OLD, 0, 2.2, 0, 2.05, 0.16, 2.05);
  gable(k, 'wood', tar, 1.75, 1.6, 4.25, 1.15);
  roof(k, 'crimson', 1.75, 1.6, 4.25, 1.15, { over: 0.26 });
  pennant(k, -0.9, 5.2, 0, 1.5, '#d2553f', 1.1);
  k.pop();
  // the jib and what hangs from it
  k.beam(OAK, [0.1, 3.6, -0.1], [3.75, 4.75, 0], 0.24);
  k.beam(OLD, [0.4, 2.5, -0.1], [2.3, 4.25, 0], 0.16);
  k.rod('straw', '#e3cf9c', [3.6, 4.7, 0], [3.6, 1.25, 0], 0.035);
  k.box('wood', '#e0b77a', 3.6, 0.95, 0, 0.6, 0.55, 0.6, 0.3);
  for (const s of [1, -1]) k.rod('straw', '#e3cf9c', [3.6, 1.55, 0], [3.6 + s * 0.28, 1.22, 0], 0.025);
  // the wheel
  k.push(-0.35, 1.3, 0.78);
  for (const z of [0, 0.42]) k.add('wood', new THREE.TorusGeometry(1.05, 0.07, 5, 24), '#c99c66', 0, 0, z);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU,
      at = (z) => [Math.cos(a) * 1.05, Math.sin(a) * 1.05, z];
    k.beam(PALE, at(0), at(0.42), 0.08);
    if (i < 4) k.beam(OAK, [-Math.cos(a * 2) * 1.05, -Math.sin(a * 2) * 1.05, 0.42], [Math.cos(a * 2) * 1.05, Math.sin(a * 2) * 1.05, 0.42], 0.07); // prettier-ignore
  }
  k.rod('wood', OLD, [0, 0, -0.4], [0, 0, 0.55], 0.13, 0.13, 9);
  k.pop();
}

export const workshopPlans = {
  wood: woodcutter,
  saw: sawmill,
  kiln,
  mill,
  bake: bakery,
  bench: workbench,
  forge: smithy,
  dock: crane,
};
