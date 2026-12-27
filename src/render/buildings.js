import * as THREE from 'three';
import { hash } from '../util/math.js';
import { nearRiver } from '../world/grid.js';
import { OAK, OLD, PALE } from './building-parts.js';
import { TALL, buildingPlan, variantOf } from './building-plans.js';
import { Kit } from './kit.js';
import { matOf } from './materials.js';
import { rand, visualRandom } from './random.js';

export const sails = (() => {
  const k = new Kit();
  for (let i = 0; i < 4; i++) {
    k.push(0, 0, 0, 0, 0, (i * Math.PI) / 2 + 0.3);
    k.beam(OAK, [0, 0, 0], [0, 3.5, 0], 0.12);
    for (let j = 0; j < 9; j++)
      k.beam(PALE, [-0.1, 0.8 + j * 0.32, 0.03], [0.75, 0.8 + j * 0.32, 0.1], 0.045);
    k.beam(PALE, [0.75, 0.7, 0.1], [0.75, 3.45, 0.1], 0.05);
    k.box('plaster', '#e3d8c0', 0.34, 2.1, 0.02, 0.74, 2.6, 0.02, 0.08);
    k.pop();
  }
  k.rod('wood', OLD, [0, 0, -0.2], [0, 0, 0.25], 0.2, 0.16, 10);
  return k;
})();

const LIVED_IN = ['home', 'house'];

const flameMat = new THREE.MeshBasicMaterial({ color: '#ff9a3c', transparent: true, opacity: 0.95 });

const paneMat = new THREE.MeshBasicMaterial({
  color: '#ffc46a',
  transparent: true,
  opacity: 0,
  depthWrite: false,
});

const paneGeo = new THREE.PlaneGeometry(0.64, 0.66);

/** The drawn thing for one building, g, with whatever moves or glows on it */
export function raise(b) {
  const p = buildingPlan(b.type, variantOf(b)),
    G = new THREE.Group(),
    /** @type {{ g: THREE.Group, flame?: any, sails?: any, bulb?: any, panes?: any }} */
    shown = { g: G };
  for (const k in p.geo) {
    const m = new THREE.Mesh(p.geo[k], matOf(k));
    m.castShadow = k !== 'lit' && b.type !== 'field';
    m.receiveShadow = true;
    m.userData.k = k;
    G.add(m);
  }
  if (p.glowAt.length) {
    const m = new THREE.InstancedMesh(paneGeo, paneMat.clone(), p.glowAt.length);
    p.glowAt.forEach((q, i) => m.setMatrixAt(i, q));
    G.add(m);
    shown.panes = m;
  }
  if (p.sailAt) {
    shown.sails = sails.group();
    shown.sails.position.set(...p.sailAt);
    G.add(shown.sails);
  }
  if (p.fireAt) {
    const [x, y, z, w, h, up] = p.fireAt,
      m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), flameMat.clone());
    m.position.set(x, y, z);
    if (up) m.rotation.x = -Math.PI / 2;
    G.add(m);
    shown.flame = m;
  }
  if (p.lampAt) {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(b.type === 'lantern' ? 0.5 : 0.09, 12, 10),
      new THREE.MeshBasicMaterial({ color: '#5a4a34' }),
    );
    m.position.fromArray(p.lampAt);
    G.add(m);
    shown.bulb = m;
  }
  if (b.type === 'dock') G.scale.x = nearRiver(b.c, b.r - 2) || 1;
  if (b.type === 'pile') G.rotation.y = b.id;
  if (LIVED_IN.includes(b.type)) G.rotation.y = (hash(b.c * 1.9 + b.r * 7.7) - 0.5) * 0.13; // set by eye, not by ruler
  G.position.set(b.cx, b.y, b.cz);
  return shown;
}

// Scaffolding round a building that is still going up
export function scaffold(b) {
  const k = new Kit(),
    w = b.w - 0.4,
    d = b.d - 0.4,
    h = Math.min(4.6, TALL[b.type] * 0.75);
  visualRandom.seed = b.id * 7 + 3;
  for (const x of [-1, 0, 1])
    for (const z of [-1, 1])
      k.rod(
        'wood',
        PALE,
        [(x * w) / 2, -0.2, (z * d) / 2],
        [(x * w) / 2 + rand(-0.06, 0.06), h, (z * d) / 2],
        0.055,
        0.045,
        5,
      );
  for (let y = 1.3; y < h; y += 1.4) {
    for (const z of [-1, 1]) {
      k.rod('wood', PALE, [-w / 2 - 0.3, y, (z * d) / 2], [w / 2 + 0.3, y, (z * d) / 2], 0.045, 0.045, 5);
      k.box('wood', PALE, 0, y + 0.06, z * (d / 2 + 0.1), w, 0.05, 0.45);
    }
    for (const x of [-1, 1])
      k.rod('wood', PALE, [(x * w) / 2, y, -d / 2 - 0.3], [(x * w) / 2, y, d / 2 + 0.3], 0.045, 0.045, 5);
  }
  for (const s of [1, -1])
    k.rod('wood', PALE, [(s * w) / 2, 0, d / 2 + 0.05], [-s * 0.2, h * 0.9, d / 2 + 0.05], 0.04, 0.04, 5);
  const G = k.group();
  G.position.set(b.cx, b.y, b.cz);
  return G;
}

export function pegs(b) {
  const k = new Kit(),
    w = b.w / 2 - 0.2,
    d = b.d / 2 - 0.2;
  for (const x of [-1, 1])
    for (const z of [-1, 1]) k.beam(PALE, [x * w, -0.2, z * d], [x * w, 0.6, z * d], 0.07);
  for (const s of [1, -1]) {
    k.rod('straw', '#cbb88c', [-w, 0.45, s * d], [w, 0.45, s * d], 0.012, 0.012, 4);
    k.rod('straw', '#cbb88c', [s * w, 0.45, -d], [s * w, 0.45, d], 0.012, 0.012, 4);
  }
  const G = k.group();
  G.position.set(b.cx, b.y, b.cz);
  return G;
}
