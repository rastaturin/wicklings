import * as THREE from 'three';
import { ADDONS, BUILDABLE, BUILDINGS } from '../data/buildings.js';
import { GOODS } from '../data/goods.js';
import { movingParts } from '../render/addons.js';
import { OAK, PALE } from '../render/building-parts.js';
import { TALL, buildingPlan } from '../render/building-plans.js';
import { sails } from '../render/buildings.js';
import { makeCanvas } from '../render/canvas.js';
import { growCrop } from '../render/crops.js';
import { drawGood } from '../render/good-icons.js';
import { Kit } from '../render/kit.js';
import { matOf } from '../render/materials.js';
import { pose } from '../render/people/pose.js';
import { embody } from '../render/people/walk.js';
import { portrait } from '../render/portrait.js';
import { visualRandom } from '../render/random.js';
import { M4, V3 } from '../render/three-helpers.js';
import { landAt } from '../world/grid.js';

/* ---------- pictures for the panels ---------- */
function picture(w, h, fn) {
  const c = makeCanvas(w, h);
  fn(c.getContext('2d'));
  return c.toDataURL();
}

export const goodPic = {};
export const hatPic = {};
export const toolPic = {};

export const coinPic = picture(84, 84, (g) => {
  g.translate(42, 43);
  drawGood(g, 'coin', 0, 0, 3.4);
});

for (const k in GOODS)
  goodPic[k] = picture(84, 84, (g) => {
    g.translate(42, 43);
    drawGood(g, k, 0, 0, 3.1);
  });

function buildingModel(type) {
  const p = buildingPlan(type),
    G = new THREE.Group();
  for (const k in p.geo) G.add(new THREE.Mesh(p.geo[k], matOf(k)));
  for (const part of movingParts(p.movings)) G.add(part.group);
  if (p.sailAt) {
    const s = sails.group();
    s.position.fromArray(p.sailAt);
    G.add(s);
  }
  return G;
}

for (const k of [...BUILDABLE, 'hearth']) {
  const g = buildingModel(k);
  if (k === 'field' || k === 'farm') {
    const v = { g };
    growCrop({ type: k, crop: 1, grow: 1, done: true, cx: 62, cz: 78, y: landAt(62, 78) }, v);
    for (const m of [v.crop, v.fruit])
      if (m) {
        const M = new M4(),
          P = new V3(),
          Q = new THREE.Quaternion(),
          S = new V3();
        for (let i = 0; i < m.count; i++) {
          m.getMatrixAt(i, M);
          M.decompose(P, Q, S);
          P.y = 0;
          m.setMatrixAt(i, M.compose(P, Q, S));
        }
      }
  }
  const h = TALL[k],
    big = Math.max(BUILDINGS[k].w, BUILDINGS[k].d);
  toolPic[k] = portrait(
    g,
    k === 'lamp' ? 3.4 : k === 'mill' ? 9.6 : h * 0.8 + big * 0.72 + (k === 'field' ? 0.8 : 0),
    k === 'lamp' ? 1.35 : k === 'mill' ? 4.4 : k === 'field' ? 0.1 : h * 0.42,
    186,
    156,
  );
}

for (const type of ADDONS) {
  // a machine stands beside the middle of the plot, so the picture looks for it
  const model = buildingModel(type),
    box = new THREE.Box3().setFromObject(model),
    middle = box.getCenter(new V3()),
    size = box.getSize(new V3());
  model.position.set(-middle.x, 0, -middle.z);
  const holder = new THREE.Group();
  holder.add(model);
  toolPic[type] = portrait(holder, Math.max(size.y, size.x, size.z) * 1.25 + 0.6, middle.y, 186, 156);
}

function portraitOf(look, hat, full) {
  const f = { look, seed: 0.3, x: 0, y: 0, z: 0, turn: 0.62, yaw: 0.62, hat, act: null, task: null };
  const B = embody(f);
  B.x = B.z = 0;
  B.y = -50;
  for (const q of B.feet) {
    q.set = true;
    q.down = true;
    q.pitch = 0;
    q.lift = 0;
    q.x = q.i ? -0.07 : 0.09;
    q.z = q.i ? -0.03 : 0.05;
    q.y = -50;
  }
  pose(f, B, 0, 0);
  const G = new THREE.Group();
  B.g.position.y = 50;
  G.add(B.g);
  return portrait(G, full ? 2.15 : 0.72, full ? 0.92 : 1.5, 138, 138, 0.12, 0.25);
}

['any', 'builder', 'carrier', 'wood', 'mine', 'saw', 'farm', 'field', 'mill', 'bake'].forEach((k, i) => {
  hatPic[k] = portraitOf(i, k === 'any' ? null : k, true);
});

const faces = {};

export const facePic = (f) =>
  faces[f.look + '|' + f.hat] || (faces[f.look + '|' + f.hat] = portraitOf(f.look, f.hat));

toolPic.lantern = portrait(buildingModel('lantern'), 14, 6, 186, 156);

toolPic.trail = (() => {
  const k = new Kit(),
    G = new THREE.Group();
  visualRandom.seed = 3;
  k.box('rockstone', '#b9ad98', -1.5, -0.6, 0, 1.6, 1.2, 2.2);
  k.box('plain', '#6f7f42', -1.5, 0.02, 0, 1.6, 0.1, 2.2);
  k.box('rockstone', '#b9ad98', 2.2, 0.1, 0, 1.4, 2.6, 2.2);
  k.box('plain', '#6f7f42', 2.2, 1.42, 0, 1.4, 0.1, 2.2);
  for (let i = 0; i < 9; i++) k.box('wood', i % 2 ? PALE : OAK, -0.6 + i * 0.25, 0.06, 0, 0.23, 0.08, 1.5);
  for (const s of [1, -1]) {
    for (let i = 0; i < 3; i++) k.beam(OAK, [-0.6 + i * 1, 0, s * 0.7], [-0.6 + i * 1, 0.8, s * 0.7], 0.1);
    k.beam(PALE, [-0.7, 0.72, s * 0.7], [1.5, 0.72, s * 0.7], 0.08);
    k.beam(OAK, [1.35, 0.1, s * 0.3], [1.52, 2, s * 0.3], 0.09);
  }
  for (let i = 0; i < 5; i++)
    k.beam(PALE, [1.38 + i * 0.03, 0.35 + i * 0.3, -0.3], [1.38 + i * 0.03, 0.35 + i * 0.3, 0.3], 0.06);
  G.add(k.group());
  return portrait(G, 5, 0.4, 186, 156);
})();

toolPic.scout = picture(186, 156, (g) => {
  // a spyglass over a bank of fog
  g.save();
  g.translate(92, 66);
  g.rotate(-0.45);
  for (const [x, w, h, colour] of [
    [-62, 40, 22, '#8a5f33'],
    [-24, 42, 30, '#a87641'],
    [16, 46, 40, '#c08a4c'],
  ]) {
    g.fillStyle = String(colour);
    g.fillRect(+x, -h / 2, +w, +h);
    g.fillStyle = '#e8c877';
    g.fillRect(+x + +w - 7, -h / 2 - 2, 8, +h + 4);
  }
  g.restore();
  g.fillStyle = 'rgba(214,224,222,.92)';
  for (const [x, y, r] of [
    [40, 126, 20],
    [70, 118, 26],
    [104, 122, 24],
    [138, 126, 20],
  ]) {
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  }
});

toolPic.craft = picture(186, 156, (g) => {
  g.save();
  g.translate(78, 84);
  drawGood(g, 'pick3', 0, 0, 6.4);
  g.restore();
  g.translate(128, 98);
  drawGood(g, 'axe', 0, 0, 4.6);
});
