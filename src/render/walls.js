import * as THREE from 'three';
import { BRICKC, LIMEW, OAK, TIMBER } from './building-parts.js';
import { rand } from './random.js';
import { cutByHip, roof } from './roofs.js';

/* ---------- walls: timber and plaster, gables, lean-tos ---------- */

/**
 * Timbers over plaster, with braces. Each family of carpenters has its own way to brace a wall.
 * @param {number} [style] 0 long braces, 1 crosses, 2 arches at the corners
 */
export function frame(k, w, d, h, y0, wash = LIMEW, style = 0) {
  k.box('plaster', wash, 0, y0 + h / 2, 0, w - 0.12, h, d - 0.12);
  const side = (long, z, ry) => {
    k.push(0, y0, 0, ry);
    panels(k, long, z, h, style);
    k.pop();
  };
  side(w, d / 2, 0);
  side(w, d / 2, Math.PI);
  side(d, w / 2, Math.PI / 2);
  side(d, w / 2, -Math.PI / 2);
  for (const s of [1, -1])
    for (const t of [1, -1])
      k.beam(TIMBER, [(s * w) / 2, y0 - 0.05, (t * d) / 2], [(s * w) / 2, y0 + h, (t * d) / 2], 0.22);
}

/** The timbers of one wall */
function panels(k, w, z, h, style) {
  const n = Math.max(2, Math.round(w / 1.05)),
    at = (i) => -w / 2 + (i * w) / n,
    beam = (a, b, t) => k.beam(TIMBER, [...a, z], [...b, z], t);
  beam([-w / 2, 0.06], [w / 2, 0.06], 0.17);
  beam([-w / 2, h - 0.06], [w / 2, h - 0.06], 0.17);
  for (let i = 1; i < n; i++) beam([at(i), 0], [at(i) + rand(-0.03, 0.03), h], 0.12);
  for (const [i, s] of [
    [0, 1],
    [n - 1, -1],
  ]) {
    const near = s > 0 ? at(i) : at(i + 1),
      far = s > 0 ? at(i + 1) : at(i);
    if (style === 1) {
      beam([near, 0.1], [far, h * 0.48], 0.09);
      beam([far, 0.1], [near, h * 0.48], 0.09);
      beam([near, h * 0.5], [far, h * 0.5], 0.11);
    } else if (style === 2) {
      beam([near, h * 0.45], [near + (far - near) * 0.4, h * 0.8], 0.1);
      beam([near + (far - near) * 0.4, h * 0.8], [far, h - 0.05], 0.1);
    } else beam([near, 0.1], [far, h - 0.1], 0.11);
  }
}

/** Brick that shows where the plaster has fallen, on the front or the east wall */
export function bare(k, x, y, z, side = 0, tint = BRICKC) {
  k.push(x, y, z, side ? Math.PI / 2 : 0);
  for (let row = 0; row < 4; row++) {
    const n = [2, 3, 3, 1][row];
    for (let i = 0; i < n; i++)
      k.box(
        'plain',
        tint,
        (i - n / 2) * 0.23 + rand(0.06),
        row * 0.1,
        0,
        0.2,
        0.08,
        0.03,
        0,
        0,
        rand(-0.04, 0.04),
      );
  }
  k.pop();
}

/** The two ends of a roof with its ridge along x. cut is how much of the top is missing. */
export function gable(k, m, tint, w, d, y, h, cut = 0) {
  const top = y + h * (1 - cut),
    half = (d / 2) * cut,
    t = 0.1;
  for (const s of [1, -1]) {
    const corners = [
      [0, y, (s * d) / 2],
      [0, y, (-s * d) / 2],
      [0, top, -s * half],
      [0, top, s * half],
    ];
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [0, 1, 2, 0, 2, 3].flatMap((i) => corners[i]),
        3,
      ),
    );
    g.setAttribute('normal', new THREE.Float32BufferAttribute(Array(6).fill([s, 0, 0]).flat(), 3));
    k.add(m, g, tint, s * (w / 2 - t), 0, 0);
  }
}

/**
 * A roof with its two gables and the timbers in them
 * @param {import('./kit.js').Kit} k
 * @param {number} w as for roof()
 * @param {number} d
 * @param {number} y
 * @param {number} h
 * @param {{ cover: string, wash?: string, boards?: boolean, over?: number, hip?: number, straw?: string }} look
 */
export function gabledRoof(k, w, d, y, h, look) {
  const { cover, wash = LIMEW, boards = false, over = 0.42, hip = 0, straw } = look;
  const cut = cutByHip(d, h, over, hip),
    x = w / 2 - 0.03,
    half = (up) => (d / 2) * (1 - up / h);
  gable(k, boards ? 'wood' : 'plaster', boards ? OAK : wash, w, d, y, h, cut);
  for (const s of [1, -1]) {
    if (boards) {
      for (let z = -d / 2 + 0.25; z < d / 2; z += 0.25) {
        const up = Math.min(h * (1 - Math.abs(z) / (d / 2)), h * (1 - cut)) - 0.05;
        if (up > 0.1) k.beam(TIMBER, [s * (x - 0.05), y, z], [s * (x - 0.05), y + up, z], 0.035);
      }
      continue;
    }
    const collar = h * 0.46;
    k.beam(TIMBER, [s * x, y, 0], [s * x, y + h * (1 - cut) - 0.05, 0], 0.13);
    k.beam(TIMBER, [s * x, y + collar, -half(collar)], [s * x, y + collar, half(collar)], 0.12);
    for (const t of [1, -1])
      k.beam(TIMBER, [s * x, y + 0.05, t * d * 0.3], [s * x, y + collar, t * d * 0.08], 0.09);
  }
  roof(k, cover, w, d, y, h, { over, hip, ...(straw ? { straw } : {}) });
}

/** The timbers under an open roof, at both ends */
export function truss(k, w, d, y, h) {
  for (const s of [1, -1]) {
    const x = (s * w) / 2;
    k.beam(OAK, [x, y, 0], [x, y + h - 0.12, 0], 0.13);
    k.beam(OAK, [x, y + h * 0.45, -d * 0.27], [x, y + h * 0.45, d * 0.27], 0.12);
    for (const t of [1, -1]) k.beam(TIMBER, [x, y + 0.1, 0], [x, y + h * 0.42, t * d * 0.24], 0.09);
  }
}

/**
 * A low part of the house under a roof of its own, built against a wall
 * @param {number} ry which way it looks: 0 to the front, π/2 to the east
 * @param {number} w how wide, and deep how far it reaches out
 * @param {number} y the top of its outer wall, and h how much higher it meets the house
 */
export function leanTo(
  k,
  cover,
  x,
  z,
  ry,
  w,
  deep,
  y,
  h,
  { material = 'plaster', tint = LIMEW, straw = '' } = {},
) {
  k.push(x, 0, z, ry);
  k.box(material, tint, 0, y / 2 - 0.1, deep / 2, w, y + 0.2, deep);
  for (const s of [1, -1]) k.beam(TIMBER, [(s * w) / 2, -0.1, deep], [(s * w) / 2, y, deep], 0.13);
  k.beam(TIMBER, [-w / 2, y, deep], [w / 2, y, deep], 0.12);
  roof(k, cover, w, deep * 2, y, h, { over: 0.2, sides: [1], ...(straw ? { straw } : {}) });
  k.pop();
}
