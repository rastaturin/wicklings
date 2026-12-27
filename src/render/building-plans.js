import * as THREE from 'three';
import { TAU, hash } from '../util/math.js';
import {
  BRICKC,
  IRONC,
  LIMEW,
  OAK,
  OLD,
  PALE,
  STONEC,
  anvil,
  base,
  chimney,
  door,
  fence,
  flags,
  footRing,
  footStones,
  frame,
  gable,
  posts,
  stone,
  win,
} from './building-parts.js';
import { Kit } from './kit.js';
import { rand, visualRandom } from './random.js';
import { cone, roof } from './roofs.js';
import { toolOn } from './tool-shapes.js';
import { blossom, climber } from './greenery.js';

/* Washed walls and painted doors, the way each family likes it. flip puts the door on the other side. */
const COTTAGES = [
  { wash: LIMEW, shutters: '#7d9a94', paint: '#7a94a0', cover: 'straw', straw: '#e2c78f', flip: 1 },
  { wash: '#e8cfa0', shutters: '#8a9a70', paint: '#7d8a5c', cover: 'straw', straw: '#c9b894', flip: -1 },
  { wash: '#e6c3ae', shutters: '#8b9aa6', paint: '#8a5a48', cover: 'tile', straw: '', flip: 1 },
  { wash: '#f1ead9', shutters: '#a8685a', paint: '#a05a4a', cover: 'straw', straw: '#d6bd90', flip: -1 },
  { wash: '#d5dccb', shutters: '#c4a76a', paint: '#6f8a86', cover: 'wood', straw: '', flip: 1 },
];
const HOUSES = [
  { wash: LIMEW, shutters: '#6f8f96', paint: '#5f7f88', cover: 'slate' },
  { wash: '#ecd3a4', shutters: '#7f8f62', paint: '#8a5a48', cover: 'tile' },
  { wash: '#e9cdbb', shutters: '#93a29a', paint: '#6d7f58', cover: 'slate' },
  { wash: '#f1ead9', shutters: '#b0705c', paint: '#a0604c', cover: 'tile' },
];

/** A little gabled window standing out of the front of the brick house's roof */
function dormer(k, wash, shutters) {
  k.box('plaster', wash, 0, 5.05, 1.12, 0.86, 0.9, 0.8);
  win(k, 0, 5.06, 1.54, 0, 0.48, 0.5, shutters);
  for (const s of [1, -1]) {
    k.box('wood', OLD, s * 0.29, 5.66, 1.14, 0.72, 0.09, 1.05, 0, 0, -s * 0.62);
    k.beam(OLD, [s * 0.58, 5.45, 1.66], [0, 5.88, 1.66], 0.09);
  }
}

/* Every plan stands with its door to the south (+z) and the middle of its plot at 0. */
const PLANS = {
  hearth(k) {
    base(k, 6, 3.9, 0.7);
    frame(k, 6, 3.9, 1.75, 0.7);
    gable(k, 'plaster', LIMEW, 6, 3.9, 2.45, 2.45);
    for (const s of [1, -1]) {
      k.beam(OLD, [s * 2.96, 2.45, 0], [s * 2.96, 4.6, 0], 0.14);
      k.beam(OLD, [s * 2.96, 2.5, 1.2], [s * 2.96, 3.7, 0], 0.11);
    }
    roof(k, 'straw', 6, 3.9, 2.35, 2.55, 0.55);
    door(k, 0, 1.98, 2.05, 1.1, '#8a5a44');
    win(k, -1.95, 1.55, 1.97);
    win(k, 1.95, 1.55, 1.97);
    win(k, 3.02, 1.55, 0.85, 1);
    chimney(k, -1.8, -0.75, 2.6, 5.6);
    climber(k, -2.4, 1.98, 1.1, 2.3);
    blossom(k, 1.95, 1.07, 2.14, 0.9);
    k.box('wood', OAK, 2.1, 0.42, 2.45, 1.5, 0.08, 0.4);
    for (const x of [1.5, 2.7]) k.beam(OLD, [x, 0, 2.45], [x, 0.4, 2.45], 0.1);
    k.rod('wood', OAK, [-2.9, 0, 2.5], [-2.9, 0.8, 2.5], 0.32, 0.32, 12);
    k.rod('metal', IRONC, [-2.9, 0.2, 2.5], [-2.9, 0.27, 2.5], 0.335, 0.335, 12);
    k.rod('metal', IRONC, [-2.9, 0.56, 2.5], [-2.9, 0.63, 2.5], 0.335, 0.335, 12);
  },
  wood(k) {
    base(k, 3.6, 2.8, 0.3);
    win(k, 1.95, 1.35, 0, 1, 0.55, 0.55, '#8a9a70');
    for (let i = 0; i < 8; i++) {
      const y = 0.28 + i * 0.25;
      for (const s of [1, -1]) {
        if (s < 0 || i > 6) k.rod('wood', OAK, [-2.05, y, s * 1.4], [2.05, y, s * 1.4], 0.14, 0.13, 7);
        else {
          k.rod('wood', OAK, [-2.05, y, 1.4], [-0.55, y, 1.4], 0.14, 0.13, 7);
          k.rod('wood', OAK, [0.55, y, 1.4], [2.05, y, 1.4], 0.13, 0.14, 7);
        }
        k.rod('wood', OAK, [s * 1.8, y + 0.12, -1.65], [s * 1.8, y + 0.12, 1.65], 0.14, 0.13, 7);
      }
    }
    k.box('plain', '#17110d', 0, 1.1, 0, 3.4, 2, 2.6);
    gable(k, 'wood', OAK, 3.7, 2.8, 2.3, 1.45);
    roof(k, 'wood', 3.6, 2.8, 2.25, 1.6, 0.5, 7);
    door(k, 0, 1.42, 1.85, 0.95);
    k.rod('wood', PALE, [2.05, 0, 2.3], [2.05, 0.42, 2.3], 0.3, 0.28, 10);
    toolOn(k, 'axe', 2.0, 0.4, 2.3, 0.6, 0, -0.5);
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
    roof(k, 'wood', 5.2, 3, 2.3, 1.45, 0.5, 7);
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
    ].map((q) => new THREE.Vector2(...q));
    k.add('wall', new THREE.LatheGeometry(p, 20), '#c9ab90');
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
    const p = [
      [2.1, -0.3],
      [2.05, 1],
      [1.8, 3.2],
      [1.55, 5.2],
    ].map((q) => new THREE.Vector2(...q));
    k.add('wall', new THREE.LatheGeometry(p.slice(0, 2), 16), STONEC);
    k.add('plaster', new THREE.LatheGeometry(p.slice(1), 16), LIMEW);
    k.add('wood', new THREE.TorusGeometry(1.62, 0.1, 5, 18), OLD, 0, 5.15, 0, 0, Math.PI / 2);
    cone(k, 1.95, 5.2, 1.9);
    k.rod('wood', OLD, [0, 5.3, 1.2], [0, 5.4, 2.35], 0.16, 0.13, 8);
    door(k, 0, 2.02, 1.95, 1);
    win(k, 0.02, 3.3, 1.79, 0, 0.6, 0.6);
    win(k, 1.95, 2.3, 0.1, 1, 0.6, 0.6);
    k.sailAt = [0, 5.4, 2.3];
    footRing(k, 2.15);
    flags(k, 0, 2.9, 1.4, 1);
    k.rod('wall', STONEC, [1.8, 0, 2.2], [1.8, 0.22, 2.2], 0.5, 0.5, 14);
  },
  bake(k) {
    base(k, 5, 3, 0.5);
    k.box('plaster', '#ecd9b8', 0, 1.3, 0, 5, 1.9, 3);
    for (const x of [-2.4, 2.4]) k.box('wall', STONEC, x, 1.2, 1.38, 0.34, 2, 0.32);
    gable(k, 'plaster', '#ecd9b8', 5.1, 3, 2.25, 1.65);
    roof(k, 'tile', 5, 3, 2.2, 1.85, 0.4, 9);
    door(k, -1.2, 1.52, 1.95, 1, '#6f8580');
    climber(k, -2.2, 1.52, 0.9, 2.2);
    win(k, 2.52, 1.4, 0, 1);
    k.add('brick', new THREE.SphereGeometry(0.95, 14, 8, 0, TAU, 0, Math.PI / 2), BRICKC, 1.3, 0.55, 1.55);
    k.box('brick', BRICKC, 1.3, 0.25, 1.75, 1.9, 0.7, 1.3);
    k.box('lit', '#120c09', 1.3, 0.82, 2.42, 0.62, 0.5, 0.1);
    k.box('brick', '#8d4632', 1.3, 1.12, 2.4, 0.8, 0.14, 0.16);
    k.fireAt = [1.3, 0.75, 2.49, 0.5, 0.36];
    flags(k, 1.3, 3, 1.8, 0.8);
    chimney(k, 1.5, -0.4, 2.6, 4.75, 'brick', BRICKC);
  },
  home(k, variant) {
    const { wash, shutters, paint, cover, straw, flip } = COTTAGES[variant];
    base(k, 3.9, 2.9, 0.5);
    frame(k, 3.9, 2.9, 1.65, 0.5, wash);
    gable(k, 'plaster', wash, 3.9, 2.9, 2.15, 1.85);
    for (const s of [1, -1]) k.beam(OLD, [s * 1.92, 2.15, 0], [s * 1.92, 3.7, 0], 0.12);
    roof(k, cover, 3.9, 2.9, 2.08, cover === 'straw' ? 1.95 : 1.9, 0.45, 9, straw);
    door(k, -0.4 * flip, 1.48, 1.9, 0.95, paint);
    win(k, 1.1 * flip, 1.35, 1.47, 0, 0.7, 0.72, shutters);
    win(k, 1.97, 1.35, 0, 1, 0.7, 0.72, shutters);
    chimney(k, 1.1 * flip, -0.5, 2.3, 4.55, variant % 2 ? 'brick' : 'wall', variant % 2 ? BRICKC : STONEC);
    k.box('wood', OAK, 1.1 * flip, 0.85, 1.68, 0.9, 0.2, 0.26);
    blossom(k, 1.1 * flip, 0.95, 1.7, 0.85, variant);
  },
  house(k, variant) {
    // brick below, timber and plaster above, and the upper floor reaches out over the street
    const { wash, shutters, paint, cover } = HOUSES[variant];
    base(k, 4.1, 3.5, 0.4);
    k.box('brick', BRICKC, 0, 1.3, 0, 4, 2, 3.4);
    for (const x of [-1.75, -0.75, 0.75, 1.75]) k.box('wood', OLD, x, 2.2, 1.78, 0.16, 0.2, 0.3);
    frame(k, 4.3, 3.7, 1.8, 2.3, wash);
    gable(k, 'plaster', wash, 4.3, 3.7, 4.1, 2.1);
    for (const s of [1, -1]) {
      k.beam(OLD, [s * 2.12, 4.1, 0], [s * 2.12, 5.9, 0], 0.13);
      k.beam(OLD, [s * 2.12, 4.9, -0.95], [s * 2.12, 4.9, 0.95], 0.12);
    }
    roof(k, cover, 4.3, 3.7, 4.05, 2.15, 0.38, 10);
    door(k, 0, 1.72, 2, 1.05, paint);
    for (const x of [-1.35, 1.35]) {
      win(k, x, 1.3, 1.72, 0, 0.6, 0.72, shutters);
      win(k, x, 3.2, 1.87, 0, 0.62, 0.72, shutters);
      blossom(k, x, 2.78, 2.02, 0.7, variant + 1);
    }
    win(k, 0, 3.2, 1.87, 0, 0.62, 0.72, shutters);
    for (const z of [-0.85, 0.85]) {
      win(k, 2.02, 1.3, z, 1, 0.62, 0.72, shutters);
      win(k, 2.17, 3.2, z, 1, 0.62, 0.72, shutters);
    }
    dormer(k, wash, shutters);
    chimney(k, -1.2, -0.5, 4.6, 6.8, 'brick', BRICKC);
    climber(k, 1.9, 1.72, 0.8, 2.9, variant);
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
    roof(k, 'wood', 3.4, 2, 2.1, 1, 0.4, 5);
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
    roof(k, 'slate', 5.2, 3.1, 2.3, 1.7, 0.4, 8);
    k.box('wall', '#8b7f74', -1.1, 0.55, -0.6, 1.6, 1.1, 1.2);
    k.box('wall', '#8b7f74', -1.1, 1.9, -0.85, 1.3, 0.9, 0.8);
    k.fireAt = [-1.1, 1.13, -0.55, 1, 0.7, 1];
    chimney(k, -1.1, -0.85, 2.3, 4.9);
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
      new THREE.LatheGeometry(
        [
          [2.4, -0.4],
          [2.35, 0.9],
          [2, 1],
          [1.6, 4.6],
          [1.45, 7.4],
          [1.9, 7.8],
          [1.95, 8.15],
          [1.1, 8.15],
        ].map((q) => new THREE.Vector2(...q)),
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
  hearth: 5.8,
  wood: 4.2,
  mine: 2.6,
  saw: 4,
  kiln: 3.5,
  farm: 1.2,
  field: 1.3,
  mill: 7.2,
  bake: 4.8,
  home: 5,
  house: 7,
  lamp: 2.8,
  bench: 3.2,
  forge: 5,
  dock: 3.8,
  chest: 0.8,
  pile: 1,
  lantern: 12,
};

const VARIANTS = { home: 5, house: 4 }; // no two cottages side by side have to look the same

/** Which of its looks a building has. It goes by the place, so that it stays the same in a saved game. */
export const variantOf = ({ type, c, r }) =>
  VARIANTS[type] ? Math.floor(hash(c * 0.731 + r * 0.419) * VARIANTS[type]) : 0;

const planGeo = {}; // built once each: geometry by material, and where light and smoke come from

export function buildingPlan(type, variant = 0) {
  const key = type + variant;
  if (planGeo[key]) return planGeo[key];
  visualRandom.seed = 31 + type.length * 17 + type.charCodeAt(0) + variant * 101;
  const k = new Kit();
  PLANS[type](k, variant);
  return (planGeo[key] = {
    geo: k.geo(),
    smokeAt: k.smokeAt,
    fireAt: k.fireAt,
    lampAt: k.lampAt,
    sailAt: k.sailAt,
  });
}
