import * as THREE from 'three';
import { hash, lerp } from '../util/math.js';
import { landAt } from '../world/grid.js';
import { Kit } from './kit.js';
import { mats } from './materials.js';
import { herbMat, tuft } from './plants.js';
import { rand, visualRandom } from './random.js';
import { small } from './screen.js';
import { V3, _c, color, put } from './three-helpers.js';
import { cards, crownMat, rig } from './trees.js';

const wheatGeo = (() => {
  visualRandom.seed = 3;
  const g = tuft(7, 0.95, 0.02, '#b08f45', '#e0bf6c'),
    k = [];
  for (let i = 0; i < 7; i++) k.push(0);
  return g;
})();

const bushGeo = (() => {
  visualRandom.seed = 4;
  const L = [],
    c = [color('#3f5a2c'), color('#6f8f45')];
  for (let i = 0; i < 26; i++) {
    const n = new V3(rand(-1, 1), rand(-0.2, 1), rand(-1, 1)).normalize(),
      [u, w] = rig(
        n
          .clone()
          .add(new V3(0, 0.4, 0))
          .normalize(),
      );
    L.push({
      p: n
        .clone()
        .multiplyScalar(0.3)
        .setY(0.3 + n.y * 0.26),
      u,
      v: w,
      n: n
        .clone()
        .setY(n.y + 0.5)
        .normalize(),
      s: rand(0.4, 0.6),
      c: c[0].clone().lerp(c[1], rand()),
    });
  }
  return cards(L);
})();

const berryGeo = (() => {
  const k = new Kit();
  visualRandom.seed = 6;
  for (let i = 0; i < 16; i++) {
    const n = new V3(rand(-1, 1), rand(-0.1, 1), rand(-1, 1)).normalize();
    k.add(
      'plain',
      new THREE.IcosahedronGeometry(0.045, 0),
      '#9c2742',
      n.x * 0.42,
      0.33 + n.y * 0.36,
      n.z * 0.42,
    );
  }
  return k.one();
})();

export function growCrop(b, v) {
  if (!v.crop) {
    const wheat = b.type === 'field',
      n = wheat ? 26 * 9 : 27;
    v.crop = new THREE.InstancedMesh(wheat ? wheatGeo : bushGeo, wheat ? herbMat : crownMat[0], n);
    v.crop.castShadow = !wheat || !small;
    v.crop.receiveShadow = true;
    v.crop.frustumCulled = false;
    v.g.add(v.crop);
    if (!wheat) {
      v.fruit = new THREE.InstancedMesh(berryGeo, mats.goods, n);
      v.fruit.frustumCulled = false;
      v.g.add(v.fruit);
    }
  }
  const key =
    b.type === 'field'
      ? `${Math.round(b.crop * 40)}|${Math.round((b.cut || 0) * 40)}|${b.done}`
      : `${Math.round((b.grow || 0) * 12)}|${b.done}`;
  if (v.key === key) return;
  v.key = key;
  let n = 0;
  v.crop.visible = b.done;
  if (v.fruit) v.fruit.visible = b.done;
  if (b.type === 'field') {
    const s = b.crop;
    v.crop.material = herbMat;
    if (s > 0)
      for (let r = 0; r < 9; r++)
        for (let i = 0; i < 26; i++) {
          const x = -4.6 + i * 0.37 + hash(i + r * 30) * 0.16;
          if (b.cut && (x + 4.7) / 9.4 < b.cut) continue;
          put(
            v.crop,
            n,
            x,
            landAt(b.cx + x, b.cz - 3 + r * 0.72) - b.y,
            -3 + r * 0.72,
            i * 3 + r,
            0.55 + 0.45 * s,
            (0.12 + 0.95 * s) * (0.85 + hash(i * 7 + r) * 0.3),
          );
          v.crop.setColorAt(n, _c.setRGB(lerp(0.55, 1, s ** 2), lerp(0.95, 1, s), lerp(0.55, 0.95, s ** 2)));
          n++;
        }
  } else
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 9; i++) {
        const x = -2.3 + i * 0.575,
          z = -1.5 + r * 1.35,
          y = landAt(b.cx + x, b.cz + z) - b.y;
        put(v.crop, n, x, y, z, i * 2 + r, 0.95);
        put(v.fruit, n, x, y, z, i * 2 + r, 0.3 + 0.7 * (b.grow > 0.97 || b.grow < 0.02 ? 1 : b.grow));
        n++;
      }
  v.crop.count = n;
  v.crop.instanceMatrix.needsUpdate = true;
  if (v.crop.instanceColor) v.crop.instanceColor.needsUpdate = true;
  if (v.fruit) {
    v.fruit.count = n;
    v.fruit.instanceMatrix.needsUpdate = true;
  }
}
