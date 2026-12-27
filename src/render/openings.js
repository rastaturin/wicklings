import * as THREE from 'three';
import { IRONC, OAK, OLD, STONEC, TIMBER, flags } from './building-parts.js';
import { rand } from './random.js';

/* ---------- doors and windows ---------- */
const CREAM = '#f3ead6'; // painted window frames, which can be told from far above
const CURTAINS = ['#f4ecdc', '#efd9c4', '#e6e6d8', '#f0dfae'];
const GLASS = '#5f6f78';
const CANDLE = '#d79a55'; // a lamp or a fire inside

/** A flat shape with a round head, w wide and h high, standing on y = 0 */
function arched(w, h, deep) {
  const s = new THREE.Shape(),
    rise = Math.min(w / 2, h * 0.3);
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h - rise);
  s.absellipse(0, h - rise, w / 2, rise, 0, Math.PI, false, 0);
  s.lineTo(-w / 2, 0);
  return new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: false, curveSegments: 8 });
}

/** Stones or bricks round an opening with a round head */
function surround(k, w, h, tint, material = 'wall') {
  const rise = Math.min(w / 2, h * 0.3),
    n = 7;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI;
    k.box(
      material,
      tint,
      -Math.cos(a) * (w / 2 + 0.08),
      h - rise + Math.sin(a) * (rise + 0.08),
      0.03,
      0.2 + rand(0.03),
      0.18,
      0.16,
      0,
      0,
      Math.PI / 2 - a,
    );
  }
  for (const s of [1, -1])
    for (let y = 0.14; y < h - rise; y += 0.28)
      k.box(material, tint, s * (w / 2 + 0.07 + rand(0.05)), y, 0.03, 0.24 + rand(0.06), 0.26, 0.15);
}

/**
 * A plank door in the front wall, with a step and a few flat stones before it
 * @param {string} [paint]
 * @param {string} [stones] the colour of the stones round it, or '' for a frame of timber
 */
export function door(k, x, z, h = 1.95, w = 1, paint = OAK, stones = '#d6cbb5') {
  k.push(x, 0, z);
  k.add('plain', arched(w, h, 0.07), paint, 0, 0.06, 0);
  for (let i = 1; i < 4; i++)
    k.box('plain', '#4a3b30', (i / 4 - 0.5) * w, h * 0.45, 0.07, 0.02, h * 0.82, 0.02);
  for (const y of [0.42, h - 0.55]) k.box('metal', IRONC, -w * 0.12, y, 0.09, w * 0.66, 0.06, 0.03);
  k.add('metal', new THREE.TorusGeometry(0.06, 0.016, 5, 10), '#c9a24a', w * 0.32, h * 0.47, 0.12);
  if (stones) surround(k, w, h, stones);
  else
    for (const s of [1, -1]) {
      k.beam(OLD, [s * (w / 2 + 0.06), 0, 0.04], [s * (w / 2 + 0.06), h + 0.08, 0.04], 0.15);
      k.beam(OLD, [0, h + 0.18, 0.04], [s * (w / 2 + 0.16), h + 0.06, 0.04], 0.17);
    }
  k.pop();
  k.box('wall', STONEC, x, 0.04, z + 0.35, w + 0.5, 0.14, 0.6);
  flags(k, x, z + 1.05, w, 0.8);
}

/**
 * A window with a painted frame, curtains and shutters
 * @param {string} [shutters] their colour, or '' for none
 */
export function win(k, x, y, z, side = 0, w = 0.7, h = 0.72, shutters = '#8fa39a') {
  k.push(x, y, z, side ? Math.PI / 2 : 0);
  const candle = rand() < 0.4,
    curtain = CURTAINS[(rand() * CURTAINS.length) | 0];
  k.box(candle ? 'lit' : 'plain', candle ? CANDLE : GLASS, 0, 0, 0, w, h, 0.05);
  for (const s of [1, -1])
    k.box('plain', curtain, s * w * 0.36, 0.02, 0.03, w * 0.26, h * 0.94, 0.02, 0, 0, s * 0.07);
  k.box('plain', curtain, 0, h * 0.4, 0.035, w, h * 0.18, 0.02);
  k.beam(CREAM, [0, -h / 2, 0.06], [0, h / 2, 0.06], 0.045, 'plain');
  k.beam(CREAM, [-w / 2, -h * 0.05, 0.06], [w / 2, -h * 0.05, 0.06], 0.045, 'plain');
  for (const s of [1, -1]) {
    k.beam(CREAM, [(s * w) / 2, -h / 2 - 0.04, 0.05], [(s * w) / 2, h / 2 + 0.04, 0.05], 0.09, 'plain');
    k.beam(CREAM, [-w / 2 - 0.05, (s * h) / 2, 0.05], [w / 2 + 0.05, (s * h) / 2, 0.05], 0.09, 'plain');
    if (!shutters) continue;
    k.push(s * (w / 2 + 0.07), 0, 0.07, s * -rand(0.08, 0.4));
    k.box('plain', shutters, s * 0.17, 0, 0, 0.32, h + 0.06, 0.045);
    for (const up of [0.28, -0.28]) k.box('plain', OLD, s * 0.17, up * h, 0.025, 0.3, 0.03, 0.02);
    k.pop();
  }
  k.beam(TIMBER, [-w / 2 - 0.1, h / 2 + 0.1, 0.05], [w / 2 + 0.1, h / 2 + 0.1, 0.05], 0.1);
  k.box('plain', '#d6cbb5', 0, -h / 2 - 0.1, 0.1, w + 0.22, 0.09, 0.2);
  k.pop();
}

/** A small window with a pointed or round head and no shutters, for gables and towers */
export function peephole(k, x, y, z, side = 0, w = 0.36, h = 0.55) {
  k.push(x, y - h / 2, z, side ? Math.PI / 2 : 0);
  k.add('plain', arched(w + 0.16, h + 0.14, 0.05), CREAM, 0, -0.07, 0);
  k.add('lit', arched(w, h, 0.02), CANDLE, 0, 0, 0.05);
  k.box('plain', CREAM, 0, h / 2, 0.08, 0.035, h, 0.02);
  k.box('plain', CREAM, 0, h * 0.45, 0.08, w, 0.035, 0.02);
  k.pop();
}

/**
 * Windows in the walls that look to the north and west, for whoever turns the view round
 * @param {import('./kit.js').Kit} k
 * @param {number[][]} north x, y and z of each on the plan turned half round, so that north is the front
 * @param {number[][]} west the same
 * @param {string} shutters
 */
export function farWindows(k, north, west, shutters) {
  k.push(0, 0, 0, Math.PI);
  for (const [x, y, z] of north) win(k, x, y, z, 0, 0.6, 0.7, shutters);
  for (const [x, y, z] of west) win(k, x, y, z, 1, 0.6, 0.7, shutters);
  k.pop();
}
