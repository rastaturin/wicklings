import * as THREE from 'three';
import { airy, softly } from './air.js';
import { TEX } from './textures.js';

/* ---------- a kit for putting solid shapes together ---------- */
// Pieces are gathered by material and merged, so a whole house costs a handful of draw calls.
export const mats = {};

export const matOf = (k) =>
  mats[k] ||
  (mats[k] = airy(
    new THREE.MeshStandardMaterial({
      map: TEX[k],
      vertexColors: true,
      roughness: k === 'metal' ? 0.45 : 0.95,
      side: k === 'straw' ? THREE.DoubleSide : 0,
    }),
  ));

mats.metal = airy(
  new THREE.MeshStandardMaterial({ map: TEX.plain, vertexColors: true, roughness: 0.42, metalness: 0.65 }),
);

mats.gem = airy(
  new THREE.MeshStandardMaterial({
    map: TEX.plain,
    vertexColors: true,
    roughness: 0.22,
    flatShading: true,
    emissive: '#1d6a62',
    emissiveIntensity: 0.55,
  }),
);

// Washing on the line
mats.cloth = airy(
  new THREE.MeshStandardMaterial({
    map: TEX.plain,
    vertexColors: true,
    roughness: 1,
    side: THREE.DoubleSide,
  }),
  { sway: 0.05 },
);

mats.lit = airy(new THREE.MeshBasicMaterial({ vertexColors: true }));

export const GRAIN = {
  wood: 0.55,
  straw: 0.5,
  wall: 0.3,
  plaster: 0.3,
  brick: 0.5,
  plain: 0.8,
  cloth: 0.8,
  metal: 0.8,
  lit: 1,
};

// Bushes, hedges and climbers
mats.leaf = softly(
  airy(
    new THREE.MeshStandardMaterial({
      map: TEX.leaf,
      vertexColors: true,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
      roughness: 1,
    }),
    { sway: 0.008 },
  ),
  'leaf',
);

mats.goods = airy(new THREE.MeshStandardMaterial({ map: TEX.plain, vertexColors: true, roughness: 0.85 }));
mats.gems = airy(new THREE.MeshBasicMaterial({ vertexColors: true }));
mats.skin = airy(new THREE.MeshStandardMaterial({ vertexColors: true, map: TEX.plain, roughness: 0.88 }));
mats.rockstone = airy(new THREE.MeshStandardMaterial({ map: TEX.rock, vertexColors: true, roughness: 0.95 }));
