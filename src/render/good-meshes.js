import * as THREE from 'three';
import { GOODS } from '../data/goods.js';
import { GOOD_SHAPES } from './good-shapes.js';
import { Kit } from './kit.js';
import { mats } from './materials.js';
import { ball } from './people/body.js';
import { visualRandom } from './random.js';
import { put } from './three-helpers.js';

export const goodGeo = {};
export const goodSets = {};

for (const g in GOODS) {
  visualRandom.seed = 9;
  const k = new Kit();
  GOOD_SHAPES[g](k);
  goodGeo[g] = k.one();
  const m = new THREE.InstancedMesh(goodGeo[g], g === 'glow' ? mats.gems : mats.goods, 160);
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  m.count = 0;
  goodSets[g] = m;
}

{
  const k = new Kit();
  k.add('plain', ball(0.075, 9, 6), '#b9793a');
  goodGeo.loaf = k.one();
}

export function showGood(g, x, y, z, ry, s = 1, rx = 0) {
  const m = goodSets[g];
  if (m && m.count < 160) put(m, m.count++, x, y, z, ry, s, s, 0, rx);
}
