import * as THREE from 'three';
import { IRONC, OAK, OLD, PALE, STONEC, footRing, stone, turned } from './building-parts.js';
import { bush, weeds } from './greenery.js';
import { crystal } from './good-shapes.js';
import { rand } from './random.js';

/* ---------- what lies hidden in the valley: old, broken and overgrown ---------- */
const GILT = '#b98f45';
const MOSS = '#8f9474';

const scatter = (k, n, w, d, size = 0.2) => {
  for (let i = 0; i < n; i++) stone(k, rand(w) - w / 2, rand(d) - d / 2, size * (0.5 + rand()));
};

/** A wheel with teeth, lying on the ground or leaning */
function gearWheel(k, x, y, z, r, lean) {
  k.push(x, y, z, 0.4, lean);
  k.add('wood', new THREE.TorusGeometry(r, 0.09, 6, 18), OLD);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    k.box('wood', OAK, Math.cos(a) * (r + 0.13), Math.sin(a) * (r + 0.13), 0, 0.14, 0.14, 0.14, 0, 0, a);
  }
  for (const a of [0.3, 1.87]) k.box('wood', OLD, 0, 0, 0, r * 2, 0.12, 0.1, 0, 0, a);
  k.pop();
}

export const findPlans = {
  gate(k) {
    for (const s of [1, -1]) {
      for (let i = 0; i < 6; i++)
        k.box('wall', i % 2 ? STONEC : '#b3a994', s * 1.75, 0.2 + i * 0.52, 0, 1.05 - (i % 2) * 0.08, 0.54, 0.95, rand(0.06) - 0.03); // prettier-ignore
      k.box('wall', '#a89e8a', s * 1.75, 3.3, 0, 1.25, 0.22, 1.15);
      k.box('lit', '#ffb450', s * 1.2, 2.3, 0.35, 0.2, 0.3, 0.2);
    }
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (0.06 + (i / 8) * 0.88);
      k.box('wall', i === 4 ? '#d8cdb6' : STONEC, Math.cos(a) * 1.5, 2.75 + Math.sin(a) * 1.05, 0, 0.62, 0.5, 0.8, 0, 0, a + Math.PI / 2); // prettier-ignore
    }
    k.beam(OLD, [2.75, -0.2, 0.7], [2.75, 2, 0.7], 0.13);
    k.box('wood', PALE, 3, 1.7, 0.72, 1, 0.24, 0.07, 0.3);
    k.box('wood', OAK, 2.5, 1.36, 0.72, 0.9, 0.24, 0.07, -0.4);
    for (let i = 0; i < 16; i++) stone(k, rand(2) - 1, rand(3) - 1.2, 0.2 + rand(0.12), '#a79d8b', 0.02);
    weeds(k, [
      [-2.5, 0.6],
      [2.2, -0.8],
      [-1.2, 0.8],
    ]);
  },
  road(k) {
    for (let i = 0; i < 26; i++)
      stone(
        k,
        -2.2 + (i % 9) * 0.55,
        -0.9 + Math.floor(i / 9) * 0.5,
        0.26,
        i % 3 ? '#a79d8b' : '#bdb29d',
        0.03,
      );
    for (let i = 0; i < 5; i++)
      k.box('wood', i % 2 ? PALE : OAK, 1.5, 0.1 + i * 0.13, 0.85, 1.9, 0.11, 0.5, i * 0.03);
    for (let i = 0; i < 9; i++)
      stone(k, -1.7 + rand(0.8), 0.9 + rand(0.5), 0.3, '#b3a994', 0.15 + rand(0.35));
    k.beam(OAK, [-0.3, 0, 0.9], [0, 1.6, 0.9], 0.1);
    k.beam(OAK, [0.4, 0, 0.9], [0, 1.6, 0.9], 0.1);
  },
  ruin(k) {
    k.add('wall', turned([[1.9, -0.4], [1.75, 1.2], [1.6, 3], [1.35, 3.1], [1.5, 1], [1.6, -0.4]], 18), MOSS); // prettier-ignore
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7;
      k.box('wall', STONEC, Math.cos(a) * 1.45, 3.1 + rand(0.7), Math.sin(a) * 1.45, 0.6, 0.6, 0.45, -a);
    }
    footRing(k, 1.95);
    for (const [x, z, turn] of [
      [-1.2, 2, 0.5],
      [1.6, 1.7, -0.7],
    ]) {
      k.push(x, 0.12, z, turn);
      k.box('wood', OLD, 0, 0, 0, 3, 0.12, 0.12);
      for (let i = 0; i < 6; i++) k.box('wood', PALE, -0.9 + i * 0.42, 0.02, 0.28, 0.06, 0.05, 0.6);
      k.pop();
    }
    gearWheel(k, -1.7, 0.7, 0.9, 0.62, -0.5);
    k.add('wall', new THREE.CylinderGeometry(0.75, 0.75, 0.3, 20), '#b5ab98', 1.9, 0.2, -0.4, 0, 0.25);
    k.beam(OAK, [-0.9, 2.2, 0.3], [0.9, 4.6, -0.3], 0.16);
    bush(k, -2, -1.5, 0.45);
    bush(k, 2, -1.7, 0.35);
    weeds(k, [
      [0.5, 2.1],
      [-0.4, 2.3],
      [2.2, 0.8],
      [-2.2, -0.4],
    ]);
  },
  camp(k) {
    for (const s of [1, -1]) {
      k.push(-0.7, 0, -0.3, 0.2);
      k.box('cloth', s > 0 ? '#c0563f' : '#ab4936', s * 0.62, 0.82, 0, 0.05, 2.1, 2.3, 0, 0, s * 0.65);
      k.pop();
    }
    for (const z of [-1.4, 0.85]) {
      k.beam(OLD, [-1.95, 0, z], [-0.55, 1.95, z], 0.08);
      k.beam(OLD, [0.55, 0, z], [-0.85, 1.95, z], 0.08);
    }
    k.beam(OLD, [-0.7, 1.72, -1.5], [-0.7, 1.72, 0.95], 0.07);
    for (let i = 0; i < 8; i++)
      stone(k, 1.2 + Math.cos(i * 0.785) * 0.42, 0.75 + Math.sin(i * 0.785) * 0.42, 0.13);
    for (const a of [0, 1.05, 2.1]) k.box('wood', OLD, 1.2, 0.12, 0.75, 0.75, 0.1, 0.1, a);
    k.box('lit', '#ff9a3c', 1.2, 0.24, 0.75, 0.16, 0.24, 0.16, 0.6);
    k.box('wood', OAK, 1.4, 0.2, -0.7, 0.75, 0.42, 0.5, 0.3);
    k.rod('wood', PALE, [0.7, 0.16, 1.4], [1.7, 0.16, 1.35], 0.17);
  },
  wreck(k) {
    k.push(0, 0.35, 0, 0.35, 0.05, 0.22);
    for (let i = 0; i < 9; i++) {
      const x = -2.1 + i * 0.52,
        wide = 1.05 * Math.sqrt(1 - (x / 2.7) ** 2);
      for (const s of [1, -1]) {
        k.beam(OLD, [x, -0.3, 0], [x, 0.15, s * wide], 0.12);
        k.beam(OLD, [x, 0.15, s * wide], [x, 0.95 - rand(0.35), s * wide * 1.12], 0.11);
      }
      if (i < 8 && i !== 4)
        for (const s of [1, -1])
          for (const y of [0.1, 0.38, 0.66])
            if (rand() > 0.22)
              k.box('wood', y > 0.5 ? PALE : OAK, x + 0.26, y, s * wide * 1.08, 0.6, 0.24, 0.07);
    }
    k.box('wood', OAK, 0, -0.28, 0, 4.9, 0.2, 0.22);
    k.beam(OLD, [-0.4, 0, 0], [-1.7, 3.1, 0.5], 0.14);
    k.box('cloth', '#d8cbab', -1.2, 1.7, 0.7, 0.05, 1, 0.9, 0.7, 0.2);
    k.box('wood', '#7b5b3c', 0.8, 0.12, 0, 0.7, 0.5, 0.6, 0.2);
    k.pop();
    weeds(k, [
      [-1.8, 1.4],
      [1.7, -1.5],
      [2.1, 1.2],
      [-2.1, -1.2],
    ]);
    scatter(k, 7, 4.6, 3.4);
  },
  stones(k) {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2,
        high = 1.3 + rand(0.7) + (i === 3 ? 1.1 : 0);
      if (i === 6) {
        k.box('rockstone', '#b8b4aa', Math.cos(a) * 1.9, 0.18, Math.sin(a) * 1.9, 1.6, 0.4, 0.6, a);
        continue;
      }
      k.box('rockstone', '#bdb8ac', Math.cos(a) * 1.95, high / 2 - 0.15, Math.sin(a) * 1.95, 0.66, high, 0.42, -a + 1.57, rand(0.14), rand(0.14)); // prettier-ignore
    }
    for (let i = 0; i < 4; i++) {
      k.push(rand(1.6) - 0.8, 0, rand(1.6) - 0.8, i);
      crystal(k, 0.35 + rand(0.3));
      k.pop();
    }
    weeds(k, [
      [1, 1],
      [-1, 0.8],
      [0.4, -1.2],
      [-1.4, -0.6],
    ]);
  },
  orchard(k) {
    for (const [x, z, r] of [
      [-2.2, -1.6, 0.6],
      [-0.6, -1.8, 0.5],
      [1.2, -1.5, 0.65],
      [2.3, -0.3, 0.5],
      [-1.9, 0.4, 0.55],
      [0.2, 0.2, 0.6],
      [1.5, 1.4, 0.45],
      [-0.7, 1.6, 0.5],
    ]) {
      // prettier-ignore
      bush(k, x, z, r);
      for (let i = 0; i < 9; i++) {
        const a = rand(6.28),
          up = rand(1.2);
        k.add('plain', new THREE.SphereGeometry(0.075, 6, 5), '#c2352f', x + Math.cos(a) * r * 0.9, r * (0.45 + up * 0.6), z + Math.sin(a) * r * 0.9); // prettier-ignore
      }
    }
    for (const [x, z] of [
      [-1.3, -0.8],
      [2, 0.7],
    ]) {
      k.rod('wood', OLD, [x, -0.1, z], [x + 0.2, 1.7, z], 0.24, 0.15);
      k.rod('wood', OLD, [x + 0.15, 1.3, z], [x + 0.9, 2.3, z + 0.3], 0.12, 0.05);
      k.rod('wood', OLD, [x + 0.15, 1.4, z], [x - 0.6, 2.4, z - 0.2], 0.12, 0.05);
      k.push(x + 0.1, 1.9, z).scale(1.7);
      bush(k, 0, 0, 0.6);
      k.pop();
    }
    for (const x of [-2.8, -1.4, 0, 1.6]) k.beam(PALE, [x, -0.2, 2.2], [x + rand(0.2), 0.75, 2.2], 0.1);
    k.beam(PALE, [-2.8, 0.55, 2.2], [0.1, 0.4, 2.2], 0.07);
  },
  shaft(k) {
    for (let i = 0; i < 34; i++) {
      const a = Math.PI + rand(Math.PI),
        far = 1.5 + rand(1.3);
      stone(k, Math.cos(a) * far, Math.sin(a) * far * 0.9 - 0.1, 0.55 + rand(0.5), i % 4 ? '#8f8578' : '#a8643f', 0.2 + (2.9 - far) * 0.75); // prettier-ignore
    }
    k.box('lit', '#14100c', 0, 0.85, -0.5, 1.5, 1.8, 0.2);
    for (const s of [1, -1]) k.beam(OAK, [s * 0.95, -0.3, -0.1], [s * 0.8, 1.95, -0.1], 0.26);
    k.beam(OAK, [-1.2, 1.75, -0.1], [1.25, 2.1, -0.1], 0.28);
    k.beam(OLD, [-0.7, 0, 0.3], [0.5, 1.5, -0.2], 0.16);
    for (const s of [1, -1]) k.box('metal', IRONC, s * 0.35, 0.05, 1.2, 0.07, 0.08, 2.8);
    for (let i = 0; i < 5; i++) k.box('wood', OLD, 0, 0, 0.1 + i * 0.55, 1.1, 0.08, 0.16);
    k.push(1.7, 0.42, 1.5, 0.8, 0, 0.7);
    k.box('wood', OAK, 0, 0, 0, 1.1, 0.65, 0.75);
    k.box('metal', IRONC, 0, 0.3, 0, 1.16, 0.08, 0.81);
    k.pop();
    for (let i = 0; i < 7; i++) stone(k, 1.6 + rand(1.2), 1.9 + rand(0.7), 0.16 + rand(0.1), '#b0603a');
    weeds(k, [
      [-1.6, 1.4],
      [-2.2, 0.6],
      [2.7, 0.3],
    ]);
  },
  bell(k) {
    k.push(0, 0.05, 0, 0.5, 0.32, 0.28);
    k.add('metal', turned([[1.12, -0.5], [1.05, -0.2], [0.8, 0.25], [0.68, 0.9], [0.5, 1.3], [0.12, 1.45]], 22), GILT); // prettier-ignore
    k.add('metal', new THREE.TorusGeometry(1.02, 0.07, 6, 24), '#9a7434', 0, -0.05, 0, 0, Math.PI / 2);
    k.add('metal', new THREE.TorusGeometry(0.72, 0.04, 6, 24), '#9a7434', 0, 0.62, 0, 0, Math.PI / 2);
    k.add('metal', new THREE.TorusGeometry(0.2, 0.07, 6, 12), '#8a6a30', 0, 1.6, 0);
    k.pop();
    footRing(k, 1.15);
    k.beam(OLD, [-1.4, 0.1, -0.9], [1.2, 0.2, -1.2], 0.2);
    weeds(k, [
      [1.2, 0.8],
      [-1.1, 1],
      [-1.3, -0.3],
    ]);
  },
};

export const FIND_TALL = {
  gate: 4.2,
  road: 1.7,
  ruin: 4.4,
  camp: 2.2,
  wreck: 2.6,
  stones: 2.8,
  orchard: 2.6,
  shaft: 3,
  bell: 1.9,
};
