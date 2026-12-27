import * as THREE from 'three';
import { TAU, clamp, lerp, smooth, valueNoise } from '../util/math.js';
import { OAK, OLD, SLATE } from './building-parts.js';
import { rand } from './random.js';
import { color } from './three-helpers.js';

/* ---------- roofs ---------- */
// No roof is quite straight. The ridge has sunk between the gables, and the eaves flare out a little.
const TILES = ['#c17d5f', '#cb8d6b', '#b47059', '#d29e7a', '#bb8268'];
const SLATES = ['#7f8288', '#8c8b8d', '#74787f', '#8b8f88'];
const SHINGLES = ['#8d7a62', '#9c8a72', '#7d6b55', '#94866f'];
const MOSS = color('#8a9468');
const COVERS = {
  tile: { colours: TILES, texture: 'plaster', wide: 0.36, moss: 0.05 },
  slate: { colours: SLATES, texture: 'plaster', wide: 0.42, moss: 0.07 },
  wood: { colours: SHINGLES, texture: 'wood', wide: 0.4, moss: 0.04 },
};

/**
 * A gable roof with its ridge along x
 * @param {import('./kit.js').Kit} k
 * @param {string} kind straw, tile, slate or wood
 * @param {number} w how long the walls are, and d how deep
 * @param {number} d
 * @param {number} y the top of the walls
 * @param {number} h from there to the ridge
 * @param {number} [over] how far it reaches out over the walls
 * @param {number} [rows] of tiles
 * @param {string} [straw] the colour of thatch: gold when new, grey when old
 */
export function roof(k, kind, w, d, y, h, over = 0.45, rows = 8, straw = '#dcc08a') {
  const shape = slope(w, d, y, h, over);
  if (kind === 'straw') thatch(k, shape, straw);
  else tiles(k, shape, COVERS[kind], rows);
  const { len, Y, deep, drop } = shape;
  for (const x of [-1, 1])
    for (const s of [1, -1])
      k.beam(
        OLD,
        [x * (len / 2 - 0.1), Y - 0.06, 0],
        [x * (len / 2 - 0.1), Y - drop - 0.02, s * deep],
        kind === 'straw' ? 0.1 : 0.14,
      );
  if (kind !== 'straw')
    for (let i = 0; i < 6; i++) {
      const at = (j) => [(j / 6 - 0.5) * len, Y + 0.1 + shape.sag(j / 6), 0];
      k.beam(kind === 'wood' ? OAK : kind === 'slate' ? SLATE : '#a9624a', at(i), at(i + 1), 0.19);
    }
}

function slope(w, d, y, h, over) {
  const deep = d / 2 + over,
    angle = Math.atan2(h, d / 2),
    long = deep / Math.cos(angle),
    len = w + over * 2;
  return {
    len,
    angle,
    long,
    deep,
    Y: y + h,
    drop: Math.sin(angle) * long,
    /** how far the roof has sunk, u from one gable to the other and q from the ridge to the eave */
    sag: (u, q = 0) => -0.034 * len * Math.sin(clamp(u, 0, 1) * Math.PI) ** 1.5 * Math.max(0, 1 - q) ** 1.5,
    flare: (q) => 0.16 * q ** 4,
  };
}

/** Rows of tiles, each a little out of line */
function tiles(k, { len, angle, long, Y, sag, flare }, { colours, texture, wide, moss }, rows) {
  const step = long / rows,
    n = Math.round(len / wide);
  for (const s of [1, -1])
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < n; j++) {
        const q = (i + 0.5) / rows,
          x = ((j + 0.5 - n / 2) * len) / n + (i % 2 ? 0.07 : -0.07),
          along = q * long,
          tint = color(colours[(rand() * colours.length) | 0]);
        if (rand() < moss * (1 + 2 * q)) tint.lerp(MOSS, rand(0.15, 0.5));
        k.box(
          texture,
          tint,
          x,
          Y - Math.sin(angle) * along + 0.07 + rand(0.04) + sag(x / len + 0.5, q) + flare(q),
          s * Math.cos(angle) * along,
          len / n - 0.02,
          0.075,
          step * 1.34 + rand(0.05),
          rand(-0.035, 0.035),
          s * (angle - 0.1 - 0.5 * q ** 4 * 0.4),
          rand(-0.02, 0.02),
        );
      }
}

/** One thick coat of straw with rounded edges, and a cut ridge laid over it */
function thatch(k, { len, angle, long, Y, sag, flare }, straw) {
  const THICK = 0.36,
    seed = rand(50),
    sin = Math.sin(angle),
    cos = Math.cos(angle);
  // a point of the roof: u from gable to gable, q from the ridge to the eave, out from the rafters
  const point = (s, u, q, out) => {
    const turn = smooth(0, 0.16, q),
      up = lerp(1, cos, turn),
      aside = lerp(0, sin, turn),
      end = smooth(0.42, 0.5, Math.abs(u - 0.5)),
      lump = (valueNoise(u * 9 + seed, q * 5 + s * 9) - 0.5) * 0.09,
      o = out * (1 + lump * 1.6) - end * 0.1 * (out / THICK) + (out > 0 ? lump * 0.5 : 0);
    return [
      (u - 0.5) * (len - end * 0.06 * (out / THICK)),
      Y - sin * q * long + up * o + sag(u, q) + flare(q),
      s * (cos * q * long + aside * o),
    ];
  };
  const tone = (s, u, q) => {
    const patch = valueNoise(u * 6 + seed * 3, q * 3 + s * 4),
      streak = valueNoise(u * 46 + seed, q * 2),
      moss = smooth(0.62, 0.85, patch) * (s < 0 ? 0.75 : 0.4) * smooth(0.1, 0.5, q),
      l = 0.82 + 0.2 * streak + 0.16 * patch - 0.14 * smooth(0.75, 1, q);
    return [l * lerp(1, 0.78, moss), l * lerp(1, 0.94, moss), l * lerp(1, 0.72, moss)];
  };
  for (const s of [1, -1]) {
    const coat = surface(
      26,
      18,
      (u, t) => {
        const q = Math.min(1, t / 0.84),
          under = clamp((t - 0.84) / 0.16, 0, 1),
          a = under * Math.PI * 0.5;
        const [x, y, z] = point(s, u, q + Math.sin(a) * 0.05, THICK * Math.cos(a) + 0.001);
        return [x, y, z];
      },
      (u, t) => tone(s, u, Math.min(1, t / 0.84)),
      len,
      long,
    );
    k.add('straw', coat, straw);
    for (const u of [0, 1])
      k.add(
        'straw',
        surface(
          2,
          12,
          (v, q) => point(s, u, q, THICK * v),
          (v, q) => tone(s, u, q).map((c) => c * (0.62 + 0.3 * v)),
          THICK,
          long,
        ),
        straw,
      );
    // the ridge, cut in scallops and pinned with hazel rods
    const low = (u) => 0.21 + 0.045 * Math.abs(Math.sin(u * Math.PI * Math.round(len / 0.75)));
    const cap = surface(
      64,
      5,
      (u, t) => point(s, u, Math.min(1, t * 1.2) * low(u), t > 0.9 ? THICK - 0.02 : THICK + 0.1),
      (u, t) => (t > 0.9 ? [0.6, 0.58, 0.52] : [0.9, 0.87, 0.8]),
      len,
      long * 0.25,
    );
    k.add('straw', cap, straw);
    for (const q of [0.07, 0.16])
      for (let i = 0; i < 8; i++)
        k.beam(OAK, point(s, i / 8, q, THICK + 0.11), point(s, (i + 1) / 8, q, THICK + 0.11), 0.035);
  }
}

/** A sheet of nu by nv squares through at(u, v), with a colour at each point */
export function surface(nu, nv, at, tone, long, wide) {
  const P = [],
    C = [],
    U = [],
    I = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      P.push(...at(i / nu, j / nv));
      C.push(...tone(i / nu, j / nv));
      U.push((i / nu) * long, (j / nv) * wide);
      if (i === nu || j === nv) continue;
      const a = j * (nu + 1) + i,
        b = a + nu + 1;
      I.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  // the straw is drawn on both sides, and the light has to fall on the upper one
  const N = g.attributes.normal;
  let up = 0;
  for (let i = 0; i < N.count; i++) up += N.getY(i);
  if (up < 0) {
    for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]];
    g.setIndex(I);
    g.computeVertexNormals();
  }
  g.userData.laid = true;
  return g;
}

/** A round cap of shingles, for the mill */
export function cone(k, r, y, h, rows = 7) {
  for (let i = 0; i < rows; i++) {
    const q = (i + 0.5) / rows,
      R = r * (1 - q) ** 0.8,
      n = Math.max(5, Math.round((TAU * R) / 0.36));
    for (let j = 0; j < n; j++) {
      const a = ((j + (i % 2) / 2) / n) * TAU;
      k.push(Math.sin(a) * R, y + q * h, Math.cos(a) * R, a, Math.atan2(h, r) - 0.1);
      k.box(
        'wood',
        SHINGLES[(rand() * 4) | 0],
        0,
        0,
        0,
        (TAU * R) / n + 0.05,
        0.07,
        ((h / rows) * 1.9) / 1.2,
      );
      k.pop();
    }
  }
  k.add('wood', new THREE.ConeGeometry(r * 0.9, h, 14), color(OLD), 0, y + h / 2 - 0.12, 0);
}
