// The machines that can be put on a building, and the bell tower. Everything is drawn from the middle of the host's
// plot. What moves is a kit of its own in k.movings: see movePart() below.
import * as THREE from 'three';
import { TAU } from '../util/math.js';
import {
  IRONC,
  OAK,
  OLD,
  PALE,
  STONEC,
  base,
  facets,
  footRing,
  footStones,
  turned,
} from './building-parts.js';
import { Kit } from './kit.js';
import { cone } from './roofs.js';

const COPPER = '#c8743f';
const WATER = '#6fb4c4';
const RED = '#c8553d';

/** A wheel round the z axis with spokes and, for water, paddles */
function bigWheel(r, wide, paint, paddles = 0) {
  const k = new Kit();
  for (const z of [-wide / 2, wide / 2]) {
    k.add('wood', new THREE.TorusGeometry(r, 0.09, 5, 26), paint, 0, 0, z);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 4,
        x = Math.cos(a) * r,
        y = Math.sin(a) * r;
      k.beam(OAK, [-x, -y, z], [x, y, z], 0.11);
    }
  }
  for (let i = 0; i < paddles; i++) {
    const a = (i / paddles) * TAU;
    k.push(Math.cos(a) * r, Math.sin(a) * r, 0, 0, 0, a);
    k.box('wood', PALE, 0, 0, 0, 0.5, 0.07, wide);
    k.pop();
  }
  k.rod('metal', IRONC, [0, 0, -wide / 2 - 0.35], [0, 0, wide / 2 + 0.35], 0.1, 0.1, 9);
  return k;
}

function lathe(k) {
  k.push(-2.55, 0, 0.1, Math.PI / 2);
  for (const x of [-1.1, 1.1]) for (const z of [-0.2, 0.2]) k.beam(OLD, [x, -0.2, z], [x, 0.85, z], 0.13);
  for (const z of [-0.17, 0.17]) k.beam(OAK, [-1.35, 0.85, z], [1.35, 0.85, z], 0.14);
  for (const x of [-0.95, 0.7]) k.box('wood', OLD, x, 1.1, 0, 0.18, 0.5, 0.4);
  k.rod('metal', '#d9b45c', [-0.8, 1.18, 0], [0.6, 1.18, 0], 0.12, 0.16, 12);
  for (const x of [-0.45, -0.1, 0.25])
    k.rod('metal', '#d9b45c', [x, 1.18, 0], [x + 0.1, 1.18, 0], 0.26, 0.26, 12);
  k.pop();
  for (const z of [-1.55, -1.05]) k.beam(OLD, [-2.55, -0.2, z], [-2.55, 1.35, z], 0.15);
  k.movings.push({ kit: bigWheel(1.05, 0.14, RED), at: [-2.55, 1.35, -1.3], move: 'spin', pace: 4 });
}

function bellows(k) {
  // two leather bags in a frame, one breathing in while the other breathes out
  for (const z of [-0.75, 0.75]) {
    k.beam(OAK, [-3.3, -0.2, z], [-3.3, 2.3, z], 0.17);
    k.beam(OAK, [-1.9, -0.2, z], [-1.9, 1.2, z], 0.15);
  }
  k.beam(OAK, [-3.3, 2.3, -0.95], [-3.3, 2.3, 0.95], 0.18);
  k.rod('metal', COPPER, [-2, 0.75, 0], [-1.1, 0.65, 0], 0.2, 0.13, 10);
  for (const s of [-1, 1]) {
    const bag = new Kit();
    for (let i = 0; i < 5; i++)
      bag.add('plain', new THREE.CylinderGeometry(0.44 - i * 0.02, 0.5 - i * 0.02, 0.2, 9), i % 2 ? '#8a3f2c' : '#b25a3c', 0, i * 0.2, 0); // prettier-ignore
    bag.box('wood', PALE, 0, 1.02, 0, 1.25, 0.1, 0.72);
    bag.rod('straw', '#cbb88c', [-0.5, 1.02, 0], [-0.5, 1.7, 0], 0.03);
    k.movings.push({ kit: bag, at: [-2.65, 0.35, s * 0.42], move: 'breathe', pace: 2.6, phase: s });
  }
}

function secondChamber(k) {
  k.push(-2.55, 0, 0.2).scale(0.62);
  k.add('brick', turned([[1.3, -0.4], [1.45, 0.6], [1.35, 1.6], [0.75, 3], [0.5, 4.2], [0.58, 4.5], [0.4, 4.5]]), '#d58a66'); // prettier-ignore
  for (const y of [0.5, 1.7])
    k.add('metal', new THREE.TorusGeometry(1.42, 0.07, 5, 22), IRONC, 0, y, 0, 0, Math.PI / 2);
  k.box('brick', '#8d4632', 0, 0.7, 1.3, 1.2, 1.5, 0.5);
  k.box('lit', '#ff9a4a', 0, 0.55, 1.57, 0.7, 0.9, 0.04);
  footRing(k, 1.5);
  k.pop();
  k.box('brick', '#d58a66', -1.75, 0.6, 0.1, 0.8, 0.9, 0.7);
}

/** Drawn for a river in the east. Where it flows in the west, the whole model is turned over. */
function waterHammer(k) {
  const x = 3.75,
    r = 1.75;
  k.box('wall', STONEC, x - 0.75, 0.6, -0.3, 0.35, 1.9, 1.5);
  k.box('wall', STONEC, x + 0.75, 0.6, -0.3, 0.35, 1.9, 1.5);
  k.movings.push({
    kit: bigWheel(r, 0.95, OAK, 14),
    at: [x, 1.55, -0.3],
    turn: Math.PI / 2,
    move: 'spin',
    pace: 1.5,
  });
  // the trough that brings the water, and what runs off
  for (let i = 0; i < 4; i++) {
    const z = -1.1 - i * 0.95;
    for (const s of [-0.5, 0.5]) k.beam(OLD, [x + s * 1.2, -1.2, z], [x + s * 0.8, 3.35 + i * 0.06, z], 0.13);
  }
  k.beam(PALE, [x - 0.45, 3.65, -0.4], [x - 0.45, 3.85, -4.4], 0.1);
  k.beam(PALE, [x + 0.45, 3.65, -0.4], [x + 0.45, 3.85, -4.4], 0.1);
  k.box('wood', PALE, x, 3.5, -2.4, 0.9, 0.07, 4, 0, 0.05);
  k.box('plain', WATER, x, 3.6, -2.4, 0.8, 0.06, 4, 0, 0.05);
  k.box('plain', '#bfe3ea', x, 2.6, 0.15 - 0.45, 0.7, 1.7, 0.08);
  k.box('plain', WATER, x, 0.04, 1.1, 0.9, 0.08, 2.4);
  // the hammer itself, on the end of a beam in front of the smithy
  k.box('metal', IRONC, 1.95, 0.35, 2.05, 0.7, 0.75, 0.6);
  for (const z of [1.65, 2.45]) k.beam(OLD, [3, -0.2, z], [3, 1.7, z], 0.17);
  const ram = new Kit();
  ram.beam(OAK, [-1.15, 0, 0], [0.7, 0, 0], 0.22);
  ram.box('metal', '#6b6f77', -1.1, -0.15, 0, 0.42, 0.75, 0.42);
  k.movings.push({ kit: ram, at: [3, 1.15, 2.05], move: 'rock', pace: 5, far: 0.22 });
}

function pump(k) {
  const x = 1.9,
    z = -1.2;
  for (const s of [-0.55, 0.55]) {
    k.beam(IRONC, [x - 0.9, -1, z + s], [x, 3.3, z + s], 0.2, 'metal');
    k.beam(IRONC, [x + 0.9, -1, z + s], [x, 3.3, z + s], 0.2, 'metal');
  }
  k.rod('metal', COPPER, [x, 3.3, z - 0.7], [x, 3.3, z + 0.7], 0.13, 0.13, 10);
  k.rod('metal', COPPER, [x - 1.65, -1.8, z], [x - 1.65, 1.5, z], 0.24, 0.24, 12);
  k.rod('metal', COPPER, [x - 1.5, 1.2, z], [x - 0.6, 1.1, z + 0.9], 0.13, 0.13, 9);
  // the water runs away in a trough
  k.box('wood', PALE, 2.6, 0.95, z + 1.1, 3.6, 0.08, 0.6);
  for (const s of [-0.3, 0.3]) k.beam(PALE, [0.8, 1.1, z + 1.1 + s], [4.4, 1.1, z + 1.1 + s], 0.09);
  k.box('plain', WATER, 2.6, 1.05, z + 1.1, 3.55, 0.07, 0.5);
  for (const at of [1.6, 3.6]) k.beam(OLD, [at, -1.2, z + 1.1], [at, 0.95, z + 1.1], 0.13);
  const beam = new Kit();
  beam.beam(RED, [-1.9, 0, 0], [1.9, 0, 0], 0.32);
  beam.rod('metal', IRONC, [-1.65, 0, 0], [-1.65, -2, 0], 0.06);
  beam.box('metal', IRONC, 1.65, -0.45, 0, 0.8, 0.9, 0.7);
  k.movings.push({ kit: beam, at: [x, 3.35, z], move: 'rock', pace: 1.8, far: 0.24 });
}

function railCart(k) {
  const foot = [-1.7, -1.5, -1.3],
    head = [-1.7, 0.35, 3.3];
  for (const s of [-0.38, 0.38])
    k.beam(IRONC, [foot[0] + s, foot[1], foot[2]], [head[0] + s, head[1], head[2]], 0.09, 'metal');
  for (let i = 0; i <= 9; i++) {
    const q = i / 9,
      y = foot[1] + (head[1] - foot[1]) * q - 0.09,
      z = foot[2] + (head[2] - foot[2]) * q;
    k.beam(OAK, [foot[0] - 0.62, y, z], [foot[0] + 0.62, y, z], 0.13);
    if (i % 3 === 0)
      for (const s of [-0.5, 0.5]) k.beam(OLD, [foot[0] + s, y - 2, z], [foot[0] + s, y, z], 0.12);
  }
  const cart = new Kit();
  cart.box('plain', '#3f7f8f', 0, 0.55, 0, 1, 0.6, 1.3);
  cart.box('metal', IRONC, 0, 0.86, 0, 1.1, 0.09, 1.4);
  for (let i = 0; i < 9; i++)
    cart.add('wall', new THREE.IcosahedronGeometry(0.22, 0), i % 3 ? '#b5aea2' : COPPER, ((i % 3) - 1) * 0.28, 0.95, (((i / 3) | 0) - 1) * 0.38); // prettier-ignore
  for (const x of [-0.42, 0.42])
    for (const z of [-0.42, 0.42])
      cart.rod('metal', '#2f3136', [x - 0.05, 0.2, z], [x + 0.05, 0.2, z], 0.2, 0.2, 10);
  k.movings.push({ kit: cart, at: foot, to: head, move: 'slide', pace: 0.5 });
  // the red windlass that pulls it up
  for (const s of [-0.75, 0.75]) k.beam(OLD, [-1.7 + s, -0.1, 3.4], [-1.7 + s, 1.7, 3.4], 0.15);
  k.rod('wood', RED, [-2.5, 1.55, 3.4], [-0.9, 1.55, 3.4], 0.2, 0.2, 10);
}

function belfry(k) {
  base(k, 2.3, 2.3, 0.5);
  footStones(k, 2.3, 2.3, 0.8);
  k.add('wall', facets([[1.12, 0.4], [1.0, 5]]), '#eadfc8'); // prettier-ignore
  k.box('wood', RED, 0, 1.3, 1.12, 0.9, 1.7, 0.12);
  for (const y of [2.9, 4.9]) k.add('wall', facets([[1.14, y], [1.14, y + 0.18], [0.9, y + 0.18]]), STONEC); // prettier-ignore
  k.box('lit', '#33424a', 0, 3.8, 1.06, 0.34, 0.8, 0.06);
  for (const x of [-0.85, 0.85])
    for (const z of [-0.85, 0.85]) k.beam(IRONC, [x, 5, z], [x, 7, z], 0.2, 'metal');
  for (const s of [-0.85, 0.85]) {
    k.beam(IRONC, [-0.95, 6.95, s], [0.95, 6.95, s], 0.2, 'metal');
    k.beam(IRONC, [s, 6.95, -0.95], [s, 6.95, 0.95], 0.2, 'metal');
  }
  cone(k, 1.55, 7, 2.6, 8, 'sky');
  k.rod('metal', '#d9b45c', [0, 9.4, 0], [0, 10.2, 0], 0.05, 0.02);
  const bell = new Kit();
  bell.add('metal', turned([[0.62, -1.05], [0.5, -0.85], [0.36, -0.4], [0.26, -0.14], [0, -0.08]], 14), COPPER); // prettier-ignore
  bell.rod('metal', IRONC, [0, -0.5, 0], [0, -1.2, 0], 0.03, 0.09);
  bell.beam(OAK, [0, 0, -0.8], [0, 0, 0.8], 0.16);
  k.movings.push({ kit: bell, at: [0, 6.75, 0], move: 'rock', pace: 2.4, far: 0.5 });
}

function joiner(k) {
  k.push(-2.6, 0, 0, Math.PI / 2);
  k.box('wood', '#c99c66', 0, 0.85, 0, 2.3, 0.18, 0.75);
  for (const x of [-0.95, 0.95]) for (const z of [-0.28, 0.28]) k.beam(OLD, [x, -0.2, z], [x, 0.8, z], 0.15);
  k.box('wood', OLD, 0.95, 1.1, 0, 0.16, 0.45, 0.6);
  k.rod('metal', IRONC, [0.95, 1.05, 0], [1.6, 1.05, 0], 0.06);
  k.pop();
  // a finished chair, painted blue
  k.push(-2.6, 0, 1.75, 0.5);
  k.box('wood', '#4f87a0', 0, 0.5, 0, 0.55, 0.08, 0.55);
  k.box('wood', '#4f87a0', 0, 0.95, -0.25, 0.55, 0.75, 0.07);
  for (const x of [-0.22, 0.22])
    for (const z of [-0.22, 0.22]) k.beam('#4f87a0', [x, 0, z], [x, 0.5, z], 0.08);
  k.pop();
  const saw = new Kit();
  saw.box('metal', '#c3ccd4', 0, 0, 0, 0.04, 0.3, 1.3);
  saw.box('wood', RED, 0, 0.05, 0.75, 0.1, 0.35, 0.22);
  k.movings.push({
    kit: saw,
    at: [-2.6, 1.15, -0.35],
    to: [-2.6, 1.05, 0.25],
    move: 'slide',
    flat: true,
    pace: 7,
  });
}

function potter(k) {
  k.beam(OLD, [-2.6, -0.2, 0.9], [-2.6, 0.6, 0.9], 0.22);
  const wheel = new Kit();
  wheel.rod('wood', PALE, [0, 0, 0], [0, 0.14, 0], 0.62, 0.62, 18);
  wheel.rod('plain', '#c98360', [0, 0.14, 0], [0, 0.7, 0], 0.24, 0.32, 12);
  wheel.rod('plain', '#a8694a', [0, 0.7, 0], [0, 0.78, 0], 0.32, 0.2, 7);
  k.movings.push({ kit: wheel, at: [-2.6, 0.62, 0.9], move: 'turn', pace: 7 });
  // shelves of tiles and pipes under a small red roof
  for (const z of [-1.7, -0.1]) for (const x of [-3, -2.2]) k.beam(OAK, [x, -0.2, z], [x, 1.95, z], 0.13);
  for (const y of [0.45, 1.15]) {
    k.box('wood', PALE, -2.6, y, -0.9, 0.9, 0.08, 1.7);
    for (let i = 0; i < 5; i++) k.rod('plain', i % 2 ? '#d98a62' : '#c2704a', [-2.6, y + 0.05, -1.5 + i * 0.3], [-2.6, y + 0.45, -1.5 + i * 0.3], 0.12, 0.09, 9); // prettier-ignore
  }
  k.box('plain', '#d2553f', -2.6, 2.1, -0.9, 1.3, 0.1, 2.1, 0, 0, 0.18);
}

function greatOven(k) {
  k.push(3.5, 0, 0.1);
  k.add('wall', turned([[1.05, -0.3], [1.05, 0.7]], 18), STONEC); // prettier-ignore
  k.add('brick', turned([[1, 0.68], [1.02, 1], [0.9, 1.55], [0.5, 2]], 18), '#e0875c'); // prettier-ignore
  k.add('brick', turned([[0.5, 1.9], [0.4, 2.4], [0.36, 5], [0.48, 5.1], [0.48, 5.3], [0.28, 5.3]], 12), '#c86a45'); // prettier-ignore
  k.box('brick', '#8d4632', 0, 0.8, 0.95, 1, 1.2, 0.4);
  k.box('lit', '#ff9a4a', 0, 0.8, 1.17, 0.6, 0.6, 0.04);
  footRing(k, 1.08);
  k.pop();
}

/** Drawn like the hoist it belongs to, for a river in the east */
function treadwheel(k) {
  for (const z of [-0.85, 0.85]) {
    k.beam(OLD, [-3.3, -0.2, z], [-2.5, 2.1, z], 0.18);
    k.beam(OLD, [-1.7, -0.2, z], [-2.5, 2.1, z], 0.18);
  }
  k.movings.push({ kit: bigWheel(1.75, 1.1, RED, 16), at: [-2.5, 1.95, 0], move: 'spin', pace: 1 });
  k.rod('straw', '#e3cf9c', [-2.5, 2.1, 0], [-0.4, 4.4, -0.3], 0.04);
}

export const addonPlans = {
  lathe,
  bellows,
  chamber: secondChamber,
  hammer2: waterHammer,
  pump,
  cart: railCart,
  belfry,
  joiner,
  potter,
  oven: greatOven,
  tread: treadwheel,
};

export const ADDON_TALL = {
  lathe: 2.6,
  bellows: 2.6,
  chamber: 3,
  hammer2: 4.4,
  pump: 4.6,
  cart: 2.2,
  belfry: 10.2,
  joiner: 2,
  potter: 2.4,
  oven: 5.4,
  tread: 4.6,
};

/** The groups for the moving parts of a plan */
export const movingParts = (movings) =>
  movings.map((part) => {
    const group = part.kit.group();
    group.position.set(...part.at);
    group.rotation.y = part.turn || 0;
    return { ...part, group, time: 0 };
  });

/** Moves one part on. How fast goes by how busy the machine is, from 0 to 1. */
export function movePart(part, dt, busy) {
  part.speed = (part.speed ?? 0) + (busy - (part.speed ?? 0)) * Math.min(1, dt * 2);
  part.time += dt * part.speed * part.pace;
  const { group, time, move, far, at, to, phase = 1 } = part;
  if (move === 'spin') group.rotation.z = -time;
  else if (move === 'turn') group.rotation.y = time;
  else if (move === 'rock') group.rotation.z = Math.sin(time) * far;
  else if (move === 'breathe') group.scale.y = 0.8 + 0.3 * Math.sin(time) * phase;
  else if (move === 'slide') {
    const q = 0.5 - 0.5 * Math.cos(time);
    group.position.set(...at.map((from, i) => from + (to[i] - from) * q));
    if (!part.flat) group.rotation.x = -Math.atan2(to[1] - at[1], to[2] - at[2]);
  }
}
