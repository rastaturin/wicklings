import * as THREE from 'three';
import { COAL, GRANITE, ORE, SOIL, STONE } from '../data/materials.js';
import { plot } from '../sim/plot.js';
import { state } from '../sim/state.js';
import { TAU, hash, valueNoise } from '../util/math.js';
import { deck, landAt, mat, wear } from '../world/grid.js';
import { CELL_COUNT, MAP_DEPTH, MAP_WIDTH, ix } from '../world/map.js';
import { river } from '../world/shape.js';
import { airy, softly } from './air.js';
import { footing } from './footings.js';
import { Kit } from './kit.js';
import { mats } from './materials.js';
import { rand, visualRandom } from './random.js';
import { small } from './screen.js';
import { _c, color, put } from './three-helpers.js';

/* ---------- grass, flowers, reeds and stones ---------- */
export function tuft(n, h, w, tint, tips, bloom) {
  const P = [],
    O = [],
    C = [],
    c0 = color(tint),
    c1 = color(tips);
  for (let i = 0; i < n; i++) {
    const a = rand(TAU),
      d = rand(0.22),
      x = Math.cos(a) * d,
      z = Math.sin(a) * d,
      H2 = h * rand(0.6, 1.1),
      b = rand(TAU),
      dx = Math.cos(b) * w,
      dz = Math.sin(b) * w,
      lx = Math.cos(a) * H2 * rand(0.15, 0.55),
      lz = Math.sin(a) * H2 * rand(0.15, 0.55);
    P.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + lx, H2, z + lz);
    for (let k = 0; k < 3; k++) O.push(lx * 0.5, 1, lz * 0.5);
    C.push(c0.r, c0.g, c0.b, c0.r, c0.g, c0.b, c1.r, c1.g, c1.b);
    if (bloom && i % 2) {
      const q = color(bloom),
        s = 0.055;
      for (const [A, B] of [
        [
          [-s, 0],
          [s, 0],
        ],
        [
          [0, -s],
          [0, s],
        ],
      ]) {
        P.push(
          x + lx + A[0],
          H2 + 0.02,
          z + lz + A[1],
          x + lx + B[0],
          H2 + 0.02,
          z + lz + B[1],
          x + lx + (B[1] || 0.001) * 1.4,
          H2 + 0.07,
          z + lz - (B[0] || 0.001) * 1.4,
        );
        for (let k = 0; k < 3; k++) {
          O.push(0, 1, 0);
          C.push(q.r, q.g, q.b);
        }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [k, v] of /** @type {[string, number[]][]} */ ([
    ['position', P],
    ['normal', O],
    ['color', C],
  ]))
    g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3));
  return g;
}

visualRandom.seed = 5;

export const herbMat = softly(
  airy(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 }), {
    sway: 0.09,
  }),
  'herb',
);

export const HERBS = /** @type {[THREE.BufferGeometry, number][]} */ ([
  [tuft(9, 0.3, 0.024, '#7c9048', '#b4c078'), small ? 6000 : 15000],
  [tuft(8, 0.5, 0.022, '#8d9350', '#d6c88c'), small ? 1500 : 3600],
  [tuft(8, 0.34, 0.018, '#6d8040', '#9fae64', '#f4eee0'), 900],
  [tuft(8, 0.36, 0.018, '#6d8040', '#9fae64', '#e6c14e'), 900],
  [tuft(8, 0.42, 0.018, '#6d8040', '#9fae64', '#a58ac4'), 700],
  [tuft(10, 1.05, 0.026, '#6d7a40', '#b8b478'), 520],
  [tuft(8, 0.4, 0.018, '#6d8040', '#9fae64', '#de8478'), 700],
]).map(([g, n]) => {
  const m = new THREE.InstancedMesh(g, herbMat, n);
  m.receiveShadow = true;
  m.frustumCulled = false;
  return m;
});

const boulder = (() => {
  const g = new THREE.IcosahedronGeometry(0.5, 1),
    P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const h =
      0.72 +
      hash(Math.round(P.getX(i) * 90) + Math.round(P.getY(i) * 90) * 7 + Math.round(P.getZ(i) * 90) * 31) *
        0.5;
    P.setXYZ(i, P.getX(i) * h * 1.2, P.getY(i) * h * 0.8, P.getZ(i) * h);
  }
  g.computeVertexNormals();
  const k = new Kit();
  k.add('rockstone', g, '#fff');
  return k.one();
})();

export const rockSet = new THREE.InstancedMesh(boulder, mats.rockstone, 420);
rockSet.castShadow = rockSet.receiveShadow = true;
rockSet.frustumCulled = false;

const GARDENED = ['hearth', 'home', 'house', 'bake', 'mill']; // flowers spread around these

export function sowHerbs() {
  // where the ground is green and nobody walks
  const n = HERBS.map(() => 0),
    full = (i) => n[i] >= HERBS[i].instanceMatrix.count;
  const taken = new Uint8Array(CELL_COUNT);
  for (const building of state.buildings)
    if (building.type !== 'pile') for (const [i] of plot(building.type, building.c, building.r)) taken[i] = 1;
  const homes = state.buildings.filter(({ type, done }) => done && GARDENED.includes(type)),
    tended = (x, z) => homes.some((home) => Math.hypot(home.cx - x, home.cz - z) < 5.5);
  for (let k = 0; k < (small ? 26000 : 62000); k++) {
    const x = 4 + hash(k * 1.37) * (MAP_WIDTH - 8),
      z = 4 + hash(k * 2.91 + 5) * (MAP_DEPTH - 8),
      i = ix(x | 0, z | 0),
      y = landAt(x, z),
      wet = y < 0.55 && y > -0.35 && Math.abs(x - river(z)) < 15 && z < 108;
    let t = -1;
    const u = hash(k * 7.7),
      patch = valueNoise(x * 0.16, z * 0.16);
    if (wet) t = u > 0.45 ? 5 : -1;
    else if (
      taken[i] ||
      wear[i] > 0.4 ||
      (footing[i] > 0.4 && u > 0.12) ||
      y < 2.2 ||
      (mat[i] !== SOIL && u < 0.8) ||
      deck[i] === deck[i]
    )
      continue;
    else {
      const s =
        Math.abs(landAt(x + 0.5, z) - landAt(x - 0.5, z)) + Math.abs(landAt(x, z + 0.5) - landAt(x, z - 0.5));
      if (s > 0.9) continue;
      t =
        u < 0.7
          ? 0
          : u < 0.85 && !tended(x, z)
            ? 1
            : patch > 0.62
              ? 2
              : patch < 0.34
                ? 3
                : patch > 0.5 && patch < 0.55
                  ? 4
                  : tended(x, z)
                    ? 2 + [0, 1, 2, 4][(u * 977) & 3]
                    : 0;
    }
    if (t < 0 || full(t)) continue;
    put(HERBS[t], n[t]++, x, y - 0.02, z, u * 40, 0.7 + hash(k * 3.3) * 0.7);
  }
  HERBS.forEach((m, i) => {
    m.count = n[i];
    m.instanceMatrix.needsUpdate = true;
  });
  let c = 0;
  for (let k = 0; k < 2600 && c < 420; k++) {
    const x = 5 + hash(k * 4.1 + 2) * (MAP_WIDTH - 10),
      z = 5 + hash(k * 5.7 + 9) * (MAP_DEPTH - 10),
      i = ix(x | 0, z | 0),
      y = landAt(x, z);
    if (taken[i] || wear[i] > 0.2 || y < -0.6 || deck[i] === deck[i]) continue;
    const m = mat[i],
      bank = y < 1 && Math.abs(x - river(z)) < 14,
      likely = m === STONE || m === ORE || m === COAL ? 0.8 : m === GRANITE ? 0.5 : bank ? 0.7 : 0.05;
    if (hash(k * 9.1) > likely) continue;
    const s = 0.3 + hash(k * 6.1) ** 3 * 1.7;
    put(rockSet, c, x, y + s * 0.1, z, k, s, s * 0.8);
    rockSet.setColorAt(
      c,
      _c.fromArray(
        m === COAL
          ? [0.35, 0.35, 0.38]
          : m === ORE
            ? [1.15, 0.75, 0.55]
            : m === GRANITE
              ? [0.68, 0.72, 0.82]
              : [1, 0.97, 0.9],
      ),
    );
    c++;
  }
  rockSet.count = c;
  rockSet.instanceMatrix.needsUpdate = true;
  if (rockSet.instanceColor) rockSet.instanceColor.needsUpdate = true;
}
