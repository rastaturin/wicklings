import * as THREE from 'three';
import { TAU } from '../util/math.js';
import { lumpGeo } from './good-shapes.js';
import { Kit } from './kit.js';
import { scene } from './scene.js';

// the campfire
export const camp = (() => {
  const k = new Kit();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    k.add('wall', lumpGeo, '#8f877b', Math.cos(a) * 0.55, 0.06, Math.sin(a) * 0.55, i);
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    k.rod(
      'wood',
      '#3a2a1e',
      [Math.cos(a) * 0.4, 0.02, Math.sin(a) * 0.4],
      [Math.cos(a) * -0.06, 0.36, Math.sin(a) * -0.06],
      0.06,
      0.05,
      6,
    );
  }
  return k.group();
})();

scene.add(camp);

export const flames = Array.from({ length: 5 }, (_, i) => {
  const m = new THREE.Mesh(
    new THREE.ConeGeometry(0.16 - i * 0.012, 0.75, 7),
    new THREE.MeshBasicMaterial({
      color: ['#ff7a24', '#ff9a34', '#ffb84a', '#ffd877', '#fff0b0'][i],
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    }),
  );
  m.renderOrder = 2;
  camp.add(m);
  return m;
});
