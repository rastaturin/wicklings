import * as THREE from 'three';
import { state } from '../sim/state.js';
import { TAU, clamp, lerp } from '../util/math.js';
import { landAt } from '../world/grid.js';
import { AIR, airy } from './air.js';
import { Kit } from './kit.js';
import { matOf } from './materials.js';
import { rand, visualRandom } from './random.js';
import { TEX } from './textures.js';
import { V3, _p, color, put } from './three-helpers.js';

/* ---------- trees ---------- */
const BARK = ['#5d4a38', '#6b5a48', '#8b8478', '#54402f', '#4d3a2b'];
const TREE = [];

export function cards(list) {
  // flat sprays, shaded as if they were one round crown
  const n = list.length,
    P = new Float32Array(n * 18),
    O = new Float32Array(n * 18),
    U = new Float32Array(n * 12),
    C = new Float32Array(n * 18),
    v = new V3(),
    q = [
      [-0.5, -0.5],
      [0.5, -0.5],
      [0.5, 0.5],
      [-0.5, -0.5],
      [0.5, 0.5],
      [-0.5, 0.5],
    ];
  list.forEach((c, i) =>
    q.forEach(([a, b], k) => {
      v.copy(c.p)
        .addScaledVector(c.u, a * c.s)
        .addScaledVector(c.v, b * c.s);
      const o = i * 18 + k * 3;
      P[o] = v.x;
      P[o + 1] = v.y;
      P[o + 2] = v.z;
      O[o] = c.n.x;
      O[o + 1] = c.n.y;
      O[o + 2] = c.n.z;
      U[i * 12 + k * 2] = a + 0.5;
      U[i * 12 + k * 2 + 1] = b + 0.5;
      C[o] = c.c.r;
      C[o + 1] = c.c.g;
      C[o + 2] = c.c.b;
    }),
  );
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(O, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  return g;
}

export function rig(n) {
  const u = new V3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).cross(n).normalize();
  return [u, n.clone().cross(u).normalize()];
}

[
  ['#5f7a30', '#8fa04a'],
  ['#4f6f2f', '#7c9643'],
  ['#a8702a', '#cf9a3f'],
  ['#2f4f33', '#4f7048'],
  ['#38573a', '#5d7a4c'],
].forEach(([dark, light], t) => {
  visualRandom.seed = 77 + t * 13;
  const k = new Kit(),
    list = [];
  k.parts = {};
  if (t < 3) {
    // a broad crown on forked limbs
    const h = [2.1, 2.6, 2][t];
    k.rod('wood', BARK[t], [0, -0.3, 0], [0.08, h, 0.04], 0.24, 0.15, 8);
    const blobs = [];
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + rand(0.5),
        d = rand(0.8, 1.35),
        y = h + rand(0.4, 1.5),
        e = [Math.cos(a) * d, y, Math.sin(a) * d];
      k.rod('wood', BARK[t], [0.06, h - rand(0.1, 0.7), 0.03], e, 0.1, 0.04, 5);
      blobs.push([...e, rand(0.85, 1.15)]);
    }
    blobs.push([0.1, h + 2, 0, 1.15], [0, h + 1, 0, 1.2]);
    const mid = new V3(0, h + 0.9, 0);
    for (const [x, y, z, r] of blobs)
      for (let i = 0; i < 15; i++) {
        const n = new V3(rand(-1, 1), rand(-0.65, 1), rand(-1, 1)).normalize(),
          p = new V3(x, y, z).addScaledVector(n, r * rand(0.65, 1.02)),
          o = p.clone().sub(mid).normalize().lerp(n, 0.45).normalize(),
          f = n
            .clone()
            .add(new V3(rand(-0.6, 0.6), rand(-0.2, 0.8), rand(-0.6, 0.6)))
            .normalize(),
          [u, v] = rig(f);
        list.push({
          p,
          u,
          v,
          n: o,
          s: rand(0.95, 1.45),
          c: color(dark).lerp(color(light), clamp(((p.y - h) / 3.2) * 0.8 + rand(0.35), 0, 1)),
        });
      }
  } else {
    // a pine: tiers of drooping boughs
    const h = t === 3 ? 6.6 : 5.6;
    k.rod('wood', BARK[t], [0, -0.3, 0], [0, h * 0.95, 0], 0.2, 0.03, 7);
    for (let y = 0.9; y < h; y += 0.36) {
      const r = (1 - (y - 0.5) / h) * (t === 3 ? 1.55 : 1.75) + 0.16,
        n = Math.max(4, Math.round(r * 6));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + y * 2.1 + rand(0.4),
          out = new V3(Math.cos(a), 0, Math.sin(a)),
          dir = new V3(out.x, -0.42 - rand(0.2), out.z).normalize(),
          s = r * 1.12,
          p = out
            .clone()
            .multiplyScalar(r * 0.5)
            .setY(y + 0.05),
          side = new V3(-out.z, 0, out.x);
        list.push({
          p,
          u: side.multiplyScalar(0.95),
          v: dir.clone().multiplyScalar(-1),
          n: new V3(out.x, 0.75, out.z).normalize(),
          s,
          c: color(dark).lerp(color(light), clamp((y / h) * 0.6 + rand(0.4), 0, 1)),
        });
      }
    }
  }
  TREE.push({ trunk: k.one(), crown: cards(list) });
});

export const crownMat = [TEX.leaf, TEX.needle].map((t) =>
  airy(
    new THREE.MeshStandardMaterial({
      map: t,
      vertexColors: true,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
      roughness: 0.95,
    }),
    {
      sway: 0.012,
      vhead: 'attribute float aFade; varying float vFade;',
      vert: 'vFade = aFade;',
      head: 'varying float vFade;',
      frag: 'if (vFade < .98 && fract(52.9829 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711, .00584)))) > vFade) discard;',
    },
  ),
);

for (const m of crownMat) {
  const was = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    was(s);
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;',
    );
  };
}

const MAXTREE = 420;

export const treeSets = TREE.map((t, i) => [
  new THREE.InstancedMesh(t.trunk, matOf('wood'), MAXTREE),
  new THREE.InstancedMesh(t.crown, crownMat[i < 3 ? 0 : 1], MAXTREE),
]);

for (const [a, b] of treeSets)
  for (const m of [a, b]) {
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    m.count = 0;
  }

for (const p of treeSets)
  p[1].geometry.setAttribute(
    'aFade',
    new THREE.InstancedBufferAttribute(new Float32Array(MAXTREE).fill(1), 1),
  );

export const stumpSet = new THREE.InstancedMesh(
  new Kit()
    .rod('wood', '#5d4a38', [0, -0.2, 0], [0, 0.34, 0], 0.26, 0.22, 9)
    .rod('wood', '#c9a878', [0, 0.33, 0], [0, 0.36, 0], 0.2, 0.2, 9)
    .one(),
  matOf('wood'),
  200,
);

stumpSet.castShadow = stumpSet.receiveShadow = true;
stumpSet.frustumCulled = false;

/** @type {WeakMap<Tree, number>} how solid each tree is drawn, 0 to 1 */
const solidity = new WeakMap();

// Trees standing between the viewer and somebody (or a building) turn thin, so nobody is lost in the woods
export function thinOut(watch, inv, dt) {
  for (const tree of state.trees) {
    if (!watch.length) {
      solidity.set(tree, 1);
      continue;
    }
    _p.set(tree.x, landAt(tree.x, tree.z) + 3 * tree.size, tree.z).applyMatrix4(inv);
    let to = 1;
    const wide = 1.9 * tree.size,
      high = (tree.kind < 3 ? 2.3 : 2.9) * tree.size;
    for (const w of watch) {
      const dx = Math.abs(w.x - _p.x),
        dy = w.y - _p.y;
      if (dx < wide + w.r && Math.abs(dy) < high + w.r && _p.z > w.z + 0.4) {
        to = Math.min(to, w.k);
      }
    }
    solidity.set(tree, lerp(solidity.get(tree) ?? to, to, Math.min(1, dt * 5)));
  }
}

export function dressTrees(see) {
  // only the ones in sight, with felled trunks coming down
  const n = TREE.map(() => 0);
  let s = 0;
  for (const tree of state.trees) {
    const y = landAt(tree.x, tree.z);
    if (!see(tree.x, y, tree.z, 7)) continue;
    const falling = tree.fell !== undefined && state.age - tree.fell < 2.2 && state.age >= tree.fell;
    if ((tree.grown < 1 || falling) && s < 200) put(stumpSet, s++, tree.x, y, tree.z, tree.x * 9, tree.size);
    let k = tree.grown,
      rx = 0,
      ry = tree.x * 7.3 + tree.z;
    if (tree.shake) ry += Math.sin(AIR.uTime.value * 26) * 0.012;
    if (falling) {
      const u = Math.min(1, (state.age - tree.fell) / 1.3);
      k = 1;
      rx = u * u * 1.5;
      ry = tree.away || 0;
    }
    if (k < 0.06 || n[tree.kind] >= MAXTREE) continue;
    const z = tree.size * (0.15 + 0.85 * k);
    for (const m of treeSets[tree.kind]) put(m, n[tree.kind], tree.x, y, tree.z, ry, z, z, rx);
    treeSets[tree.kind][1].geometry.attributes.aFade.array[n[tree.kind]] = solidity.get(tree) ?? 1;
    n[tree.kind]++;
  }
  treeSets.forEach((p, i) =>
    p.forEach((m) => {
      m.count = n[i];
      m.instanceMatrix.needsUpdate = true;
      if (m.geometry.attributes.aFade) m.geometry.attributes.aFade.needsUpdate = true;
    }),
  );
  stumpSet.count = s;
  stumpSet.instanceMatrix.needsUpdate = true;
}
