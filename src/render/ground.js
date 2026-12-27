import * as THREE from 'three';
import { CLAY, COAL, GRANITE, ORE, SAND, SOIL, STONE } from '../data/materials.js';
import { clamp, hash, smooth, valueNoise } from '../util/math.js';
import { ground, landAt, mat, originalGround, wear } from '../world/grid.js';
import { MAP_DEPTH, MAP_WIDTH, ix } from '../world/map.js';
import { airy } from './air.js';
import { footing } from './footings.js';
import { TEX } from './textures.js';
import { V3 } from './three-helpers.js';

/* ---------- the ground ---------- */
const landMat = airy(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }), {
  vhead: 'attribute vec4 aMix; attribute vec3 aTint; varying vec4 vMix; varying vec3 vTint; varying vec3 vN;',
  vert: 'vMix = aMix; vTint = aTint; vN = normal;',
  head: 'varying vec4 vMix; varying vec3 vTint; varying vec3 vN; uniform sampler2D tGrass, tSoil, tRock, tCliff, tSand, tNoise;',
  frag: `vec2 p = vWorld.xz; vec3 no = texture2D(tNoise, p * .021).rgb, nf = texture2D(tNoise, p * .17).rgb; vec3 tw = pow(abs(normalize(vN)), vec3(3.)); tw /= tw.x + tw.y + tw.z;
    vec3 gr = mix(texture2D(tGrass, p * .17).rgb, texture2D(tGrass, p.yx * .071 + .3).rgb, .45); gr *= mix(vec3(.78, .92, .74), vec3(1.14, 1.08, .92), smoothstep(.3, .7, no.r)); gr = mix(gr, gr * vec3(1.22, 1.08, .76), smoothstep(.5, .75, no.g) * .6); gr *= mix(.9, 1.07, smoothstep(.35, .65, nf.r));
    vec3 so = mix(texture2D(tSoil, p * .23).rgb, texture2D(tSoil, p * .06).rgb, .3) * mix(.85, 1.1, no.g);
    vec3 ro = texture2D(tRock, p * .16).rgb * tw.y + texture2D(tCliff, vec2(vWorld.x * .07, vWorld.y * .13 + no.g * .3)).rgb * tw.z + texture2D(tCliff, vec2(vWorld.z * .07, vWorld.y * .13 + no.g * .3)).rgb * tw.x; ro *= mix(.86, 1.1, no.r); ro = mix(ro, gr * .95, smoothstep(.5, .75, nf.g + no.b * .25) * tw.y * .55);
    vec3 sa = texture2D(tSand, p * .2).rgb * mix(.9, 1.06, no.r);
    vec4 w = vMix; float jit = (nf.b - .5) * .9; vec4 q = clamp(w + jit * w * (1. - w) * 4., 0., 1.); float g = clamp(1. - q.x - q.y - q.z, 0., 1.); float sum = q.x + q.y + q.z + g;
    vec3 c = (gr * g + so * q.x + ro * q.y + sa * q.z) / sum; c *= mix(vec3(1.), vTint, smoothstep(.12, .5, q.w * (.45 + nf.g)));
    c *= mix(1., .66, smoothstep(.5, .05, vWorld.y) * step(vWorld.y, 1.)); c = mix(c, vec3(.05, .1, .1), smoothstep(0., -2., vWorld.y) * .8); diffuseColor.rgb = c;`,
});

landMat.extra = {
  tGrass: { value: TEX.grass },
  tSoil: { value: TEX.soil },
  tRock: { value: TEX.rock },
  tCliff: { value: TEX.cliff },
  tSand: { value: TEX.sand },
  tNoise: { value: TEX.noise },
};

const TINT = {
  [CLAY]: [1.16, 0.82, 0.66],
  [COAL]: [0.42, 0.42, 0.46],
  [ORE]: [1.18, 0.79, 0.56],
  [GRANITE]: [0.78, 0.82, 0.92],
  [STONE]: [1.04, 1, 0.94],
  [SOIL]: [1, 1, 1],
  [SAND]: [1, 1, 1],
};

export const CH = 34;
export const chunks = [];
export const CX = Math.ceil(MAP_WIDTH / CH);
const CZ = Math.ceil(MAP_DEPTH / CH);

function chunkAt(cx, cz) {
  const n = CH * 2 + 1,
    geo = new THREE.BufferGeometry(),
    idx = [];
  for (let j = 0; j < n - 1; j++)
    for (let i = 0; i < n - 1; i++) {
      const a = j * n + i;
      (i + j) % 2
        ? idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1)
        : idx.push(a, a + n, a + n + 1, a, a + n + 1, a + 1);
    }
  for (const [k, s] of /** @type {[string, number][]} */ ([
    ['position', 3],
    ['normal', 3],
    ['aMix', 4],
    ['aTint', 3],
  ]))
    geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * n * s), s));
  geo.setIndex(idx);
  const m = new THREE.Mesh(geo, landMat);
  m.receiveShadow = m.castShadow = true;
  m.userData = { cx, cz, n };
  return m;
}

export function shapeChunk(m) {
  const { cx, cz, n } = m.userData,
    P = m.geometry.attributes.position,
    O = m.geometry.attributes.normal,
    X = m.geometry.attributes.aMix,
    Y = m.geometry.attributes.aTint,
    v = new V3(),
    e = 0.5;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = clamp(cx * CH + i / 2, 0, MAP_WIDTH),
        z = clamp(cz * CH + j / 2, 0, MAP_DEPTH),
        k = j * n + i,
        y = landAt(x, z),
        dx = landAt(x + e, z) - landAt(x - e, z),
        dz = landAt(x, z + e) - landAt(x, z - e),
        s = Math.hypot(dx, dz);
      v.set(-dx, 2 * e, -dz).normalize();
      const rough = smooth(0.75, 1.3, s),
        b = (hash(x * 3.1 + z * 71.7) - 0.5) * rough;
      P.setXYZ(k, x + v.x * b * 0.8, y + b * 0.15, z + v.z * b * 0.8);
      O.setXYZ(k, v.x, v.y, v.z);
      // what shows is blended from the four cells around the point, looked up a little off true so borders wander
      const wx = x + (valueNoise(x * 0.55, z * 0.55) - 0.5) * 1.8,
        wz = z + (valueNoise(x * 0.55 + 40, z * 0.55) - 0.5) * 1.8,
        wob = valueNoise(x * 0.45, z * 0.45);
      let S = 0,
        K = 0,
        D = 0,
        tinted = 0,
        tr = 0,
        tg = 0,
        tb = 0;
      for (let a = 0; a < 4; a++) {
        const own = a < 1,
          h = ix(
            clamp((own ? x : wx + (a - 2) * 0.6) | 0, 0, MAP_WIDTH - 1),
            clamp((own ? z : wz + (a % 2 ? 0.5 : -0.5)) | 0, 0, MAP_DEPTH - 1),
          ),
          t = mat[h],
          hard = t === STONE || t === GRANITE || t === COAL || t === ORE,
          dug = originalGround[h] - ground[h] > 0.3 ? 1 : 0,
          worn = smooth(0.3, 0.95, wear[h]) * (1 - rough);
        let rock = Math.max(rough, hard ? clamp(0.35 + wob * 0.9 + dug, 0, 1) : 0),
          sand = t === SAND ? 1 : smooth(1.1, 0.5, y) * 0.9,
          soil = Math.max(
            worn * (hard ? 0.5 : 0.95),
            footing[h] * (1 - rough) * (hard ? 0.6 : 1.1),
            t === CLAY ? clamp(0.25 + wob + dug, 0, 1) : 0,
            dug && !hard && t !== SAND ? 1 : 0,
          );
        if (rough > 0.2 && y < originalGround[h] - 0.1 && !hard) {
          soil = 1;
          rock *= 0.3;
        }
        if (t === SAND) {
          rock *= 0.5;
          soil = 0;
        }
        const over = Math.max(1, rock + sand + soil);
        K += rock / over / 4;
        S += sand / over / 4;
        D += soil / over / 4;
        tinted += t === SOIL || t === SAND ? 0 : 0.25;
        const T = t === SOIL && rough > 0.3 ? TINT[STONE] : TINT[t];
        tr += T[0] / 4;
        tg += T[1] / 4;
        tb += T[2] / 4;
      }
      X.setXYZW(k, D, K, S, tinted);
      Y.setXYZ(k, tr, tg, tb);
    }
  for (const a of [P, O, X, Y]) a.needsUpdate = true;
  m.geometry.computeBoundingSphere();
}

export const landGroup = new THREE.Group();

for (let z = 0; z < CZ; z++)
  for (let x = 0; x < CX; x++) {
    const m = chunkAt(x, z);
    chunks.push(m);
    landGroup.add(m);
  }
