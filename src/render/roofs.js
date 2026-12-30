import * as THREE from 'three';
import { TAU, clamp, lerp, smooth, valueNoise } from '../util/math.js';
import { OAK, OLD, SLATE } from './building-parts.js';
import { rand } from './random.js';
import { color } from './three-helpers.js';

/* ---------- roofs ---------- */
// No roof is quite straight. The ridge has sunk between the gables, and the eaves flare out a little.
const TILES = ['#cf8460', '#d9966c', '#c17558', '#dda981', '#c98d6d', '#b96f58'];
const SLATES = ['#8b9097', '#999a9b', '#7f858e', '#979d95', '#a39d97'];
const SHINGLES = ['#a08b70', '#b09b7f', '#8f7b62', '#a69880'];
const CRIMSON = ['#b8573f', '#c4634a', '#a94e3a', '#bd6a50'];
const APRICOT = ['#efb07c', '#f3bd8c', '#e6a36f', '#f0b888'];
const SOOT = ['#5b5e66', '#666870', '#52555e', '#6b6a6e'];
const SKY = ['#6f95ab', '#7ea3b6', '#64899f', '#86a9b8'];
const BARK = ['#7d5f47', '#8a6a4f', '#705440', '#94745a'];
const FRESH = ['#ecd0a0', '#f3dbb0', '#e2c491', '#efd6a8'];
const MOSS = color('#8a9468');
// The colour of its roof tells from far away what a building is for, so each trade keeps to its own.
// tip is how round the lower end of each tile is, from 0 for a board to 1 for a beaver's tail
const COVERS = {
  tile: { colours: TILES, texture: 'plain', wide: 0.25, long: 0.27, tip: 1, moss: 0.06, ridge: '#b9694e' },
  slate: { colours: SLATES, texture: 'plain', wide: 0.27, long: 0.27, tip: 0.55, moss: 0.08, ridge: SLATE },
  wood: { colours: SHINGLES, texture: 'wood', wide: 0.24, long: 0.38, tip: 0, moss: 0.05, ridge: OAK },
  crimson: {
    colours: CRIMSON,
    texture: 'plain',
    wide: 0.29,
    long: 0.32,
    tip: 1,
    moss: 0.03,
    ridge: '#e0a078',
  },
  apricot: {
    colours: APRICOT,
    texture: 'plain',
    wide: 0.29,
    long: 0.32,
    tip: 1,
    moss: 0.03,
    ridge: '#d98a5c',
  },
  soot: { colours: SOOT, texture: 'plain', wide: 0.36, long: 0.36, tip: 0.4, moss: 0.03, ridge: '#43464d' },
  sky: { colours: SKY, texture: 'plain', wide: 0.29, long: 0.32, tip: 0.8, moss: 0.03, ridge: '#4f7185' },
  bark: { colours: BARK, texture: 'wood', wide: 0.34, long: 0.5, tip: 0, moss: 0.22, ridge: OLD },
  fresh: { colours: FRESH, texture: 'wood', wide: 0.3, long: 1.1, tip: 0, moss: 0, ridge: '#c9a26c' },
};
const HIP_DOWN = 0.4; // how much of the slope a hip takes, from the ridge

/**
 * @typedef {object} RoofLook
 * @property {number} [over] how far it reaches out over the walls
 * @property {number} [hip] how far the ridge stops short of each end, where the roof leans back above the gable
 * @property {string} [straw] the colour of thatch: gold when new, grey when old
 * @property {number[]} [sides] 1 for the slope to the front, -1 for the one to the back
 */

/**
 * A roof with its ridge along x
 * @param {import('./kit.js').Kit} k
 * @param {string} kind straw, tile, slate or wood
 * @param {number} w how long the walls are, and d how deep
 * @param {number} d
 * @param {number} y the top of the walls
 * @param {number} h from there to the ridge
 * @param {RoofLook} [look]
 */
export function roof(k, kind, w, d, y, h, { over = 0.42, hip = 0, straw = '#e0c48c', sides = [1, -1] } = {}) {
  const shape = slope(w, d, y, h, over, hip);
  if (kind === 'straw') thatch(k, shape, straw, sides);
  else tiles(k, shape, COVERS[kind], sides);
  const { len, Y, deep, drop } = shape,
    from = hip ? HIP_DOWN : 0;
  for (const x of [-1, 1])
    for (const s of sides)
      k.beam(
        OLD,
        [x * (len / 2 - 0.1), Y - drop * from - 0.06, s * deep * from],
        [x * (len / 2 - 0.1), Y - drop - 0.02, s * deep],
        Math.min(kind === 'straw' ? 0.1 : 0.14, d * 0.07),
      );
}

/** How much of a gable, from its top, is cut away under a hip */
export const cutByHip = (d, h, over, hip) =>
  hip > over ? (HIP_DOWN * (1 - over / hip) * (d / 2 + over)) / (d / 2) : 0;

function slope(w, d, y, h, over, hip) {
  const deep = d / 2 + over,
    angle = Math.atan2(h, d / 2),
    long = deep / Math.cos(angle),
    len = w + over * 2;
  return {
    len,
    angle,
    long,
    deep,
    hip,
    Y: y + h,
    drop: Math.sin(angle) * long,
    /** half the length of the roof, q from the ridge to the eave */
    reach: (q) => len / 2 - hip * Math.max(0, 1 - q / HIP_DOWN),
    /** how far the roof has sunk, u from one gable to the other and q from the ridge to the eave */
    sag: (u, q = 0) => -0.03 * len * Math.sin(clamp(u, 0, 1) * Math.PI) ** 1.5 * Math.max(0, 1 - q) ** 1.5,
    flare: (q) => 0.2 * q ** 4,
  };
}

/** One tile, lying flat with its lower end to +z */
function tileShape(wide, long, tip) {
  const round = tip * wide * 0.5,
    thick = 0.05,
    steps = tip > 0.8 ? 5 : tip ? 3 : 1,
    edge = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI;
    edge.push([(-Math.cos(a) * wide) / 2, long / 2 - round + Math.sin(a) * round]);
  }
  const P = [],
    N = [];
  const face = (points, normal) => {
    for (const q of points) {
      P.push(...q);
      N.push(...normal);
    }
  };
  const back = -long / 2;
  for (let i = 0; i < steps; i++) {
    const [ax, az] = edge[i],
      [bx, bz] = edge[i + 1];
    face(
      [
        [ax, thick, az],
        [bx, thick, bz],
        [bx, thick, back],
        [ax, thick, az],
        [bx, thick, back],
        [ax, thick, back],
      ],
      [0, 1, 0],
    );
    const long1 = Math.hypot(bx - ax, bz - az);
    face(
      [
        [ax, 0, az],
        [bx, 0, bz],
        [bx, thick, bz],
        [ax, 0, az],
        [bx, thick, bz],
        [ax, thick, az],
      ],
      [(az - bz) / long1, 0, (bx - ax) / long1],
    );
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  return g;
}

/** Rows of tiles, each a little out of line, over boards that keep the rain out between them */
function tiles(k, shape, cover, sides) {
  const { len, angle, long, Y, drop, deep, hip, reach, sag, flare } = shape,
    { colours, texture, wide, moss } = cover,
    rows = Math.max(3, Math.round(long / cover.long)),
    one = tileShape(wide * 0.97, (long / rows) * 1.5, cover.tip),
    seed = rand(50);
  const lay = (x, y, z, ry, pitch, q) => {
    const patch = valueNoise(x * 0.9 + seed, z * 0.9 + y),
      tint = color(colours[(rand() * colours.length) | 0]).multiplyScalar(0.9 + patch * 0.2);
    if (rand() < moss * (0.4 + 3 * patch * q)) tint.lerp(MOSS, rand(0.15, 0.55));
    k.add(texture, one, tint, x, y + rand(0.025), z, ry + rand(-0.04, 0.04), pitch, rand(-0.025, 0.025));
  };
  const row = (half) => {
    const n = Math.max(1, Math.round((2 * half) / wide));
    return Array.from({ length: n }, (_, j) => ((j + 0.5) / n - 0.5) * 2 * half);
  };
  for (let i = 0; i < rows; i++) {
    const q = (i + 0.5) / rows,
      y = Y - drop * q + 0.05 + flare(q),
      shift = (i % 2 ? 0.25 : -0.25) * wide;
    for (const s of sides)
      for (const x of row(reach(q)))
        lay(
          x + shift,
          y + sag(x / len + 0.5, q),
          s * deep * q,
          s > 0 ? 0 : Math.PI,
          angle - 0.1 - 0.35 * q ** 4,
          q,
        );
    if (!hip || q > HIP_DOWN) continue;
    const pitch = Math.atan2(drop * HIP_DOWN, hip);
    for (const e of [1, -1])
      for (const z of row(deep * q)) lay(e * reach(q), y, z, (e * Math.PI) / 2, pitch - 0.1, q);
  }
  for (const s of sides)
    k.add(
      'wood',
      surface(
        8,
        6,
        (u, q) => [
          (u - 0.5) * 2 * (reach(q) - 0.03),
          Y - drop * q + sag(u, q) + flare(q) - 0.02,
          s * deep * q,
        ],
        () => [0.55, 0.52, 0.5],
        len,
        long,
      ),
      OLD,
    );
  ridges(k, shape, cover.ridge, sides);
}

function ridges(k, { len, Y, drop, deep, hip, reach, sag }, tint, sides) {
  const top = reach(0),
    n = Math.max(3, Math.round(top * 3.2));
  // half-round tiles, each laid over the next
  const run = (at, count) => {
    for (let i = 0; i < count; i++) {
      const a = at(i / count),
        b = at((i + 1.15) / count);
      k.rod('plain', tint, a, [b[0], b[1] + 0.02, b[2]], 0.105 + rand(0.01), 0.09, 8);
    }
  };
  if (sides.length > 1)
    run((t) => [(t - 0.5) * 2 * top, Y + 0.06 + sag(((t - 0.5) * 2 * top) / len + 0.5), 0], n);
  if (!hip) return;
  for (const e of [1, -1])
    for (const s of sides)
      run(
        (t) => [e * (top + hip * t), Y + 0.06 - drop * HIP_DOWN * t, s * deep * HIP_DOWN * t],
        Math.max(2, Math.round(hip * 3.5)),
      );
}

/** One thick coat of straw with rounded edges, and a cut ridge laid over it */
function thatch(k, { len, angle, long, Y, hip, reach, sag, flare }, straw, sides) {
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
      (u - 0.5) * (2 * reach(q) - end * 0.06 * (out / THICK)),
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
  // straw lies straight down the slope, also where a hip makes the roof narrower
  const across = (u, q) => 0.5 + ((u - 0.5) * 2 * reach(q)) / len;
  if (hip) for (const u of [0, 1]) hipOfStraw(k, u, point, tone, straw, THICK, hip);
  for (const s of sides) {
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
      (u, t) => tone(s, across(u, Math.min(1, t / 0.84)), Math.min(1, t / 0.84)),
      len,
      long,
    );
    if (hip) lieStraight(coat);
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

function lieStraight(g) {
  const { position, uv } = g.attributes;
  for (let i = 0; i < uv.count; i++) uv.setX(i, position.getX(i));
}

/** The end of a thatched roof where it leans back, rounded like a loaf */
function hipOfStraw(k, u, point, tone, straw, thick, hip) {
  const e = u ? 1 : -1;
  const at = (v, t) => {
    const q = Math.min(1, t / 0.84) * HIP_DOWN,
      under = clamp((t - 0.84) / 0.16, 0, 1),
      a = point(1, u, q, thick),
      b = point(-1, u, q, thick),
      swell = Math.sin(v * Math.PI) ** 0.6;
    return [
      lerp(a[0], b[0], v) + e * (0.2 * swell - under * 0.24),
      lerp(a[1], b[1], v) + 0.1 * swell * (1 - under) - under * thick * 0.9,
      lerp(a[2], b[2], v),
    ];
  };
  const sheet = surface(
    14,
    12,
    at,
    (v, t) => tone(1, u ? 0.9 + v * 0.1 : v * 0.1, t * HIP_DOWN).map((c) => c * (t > 0.86 ? 0.7 : 1)),
    hip * 2,
    hip * 1.6,
  );
  k.add('straw', sheet, straw);
}

/** A brow of thatch raised over a small window. (x, y, z) is the foot of the brow in front, and it runs back by deep. */
export function brow(k, x, y, z, w, h, deep, straw) {
  const arch = (u) => Math.cos((u - 0.5) * Math.PI) ** 0.75,
    tone = (u, v) => {
      const l = 0.86 + 0.22 * valueNoise(u * 26, v * 2 + x) - 0.22 * smooth(0.12, 0, v);
      return [l, l, l];
    };
  const shell = (out, dz) => (u, v) => [
    x + (u - 0.5) * (w + out * 2 - 0.25 * v),
    y + arch(u) * (h + out) * (1 - v * 0.1) + v * 0.12,
    z + dz - v * deep,
  ];
  k.add('straw', surface(18, 8, shell(0.24, 0.14), tone, w, deep), straw);
  const front = shell(0.24, 0.14),
    inner = shell(0, 0.06);
  k.add(
    'straw',
    surface(
      18,
      1,
      (u, v) => (v ? inner(u, 0) : front(u, 0)),
      () => [0.7, 0.66, 0.6],
      w,
      0.3,
    ),
    straw,
  );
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

/** A round cap, for the mill and for towers */
export function cone(k, r, y, h, rows = 9, kind = 'wood') {
  const { colours, texture, wide, tip } = COVERS[kind],
    long = Math.hypot(r, h) / rows,
    one = tileShape(wide * 1.05, long * 1.7, tip);
  for (let i = 0; i < rows; i++) {
    const q = (i + 0.5) / rows,
      R = r * (1 - q) ** 0.86,
      n = Math.max(5, Math.round((TAU * R) / wide));
    for (let j = 0; j < n; j++) {
      const a = ((j + (i % 2) / 2) / n) * TAU;
      k.add(
        texture,
        one,
        colours[(rand() * colours.length) | 0],
        Math.sin(a) * R,
        y + q * h,
        Math.cos(a) * R,
        a,
        Math.atan2(h, r) - 0.08 - (1 - q) * 0.1,
      );
    }
  }
  k.add('wood', new THREE.ConeGeometry(r * 0.94, h, 16), color(OLD), 0, y + h / 2 - 0.1, 0);
}

/** A round roof of thatch with a tuft on top, r wide at the eave */
export function thatchedCone(k, r, y, h, straw) {
  const seed = rand(50);
  // from the tip down over the rounded eave and back in under it
  const profile = [[0.02, 1.02], [0.16, 0.9], [0.42, 0.62], [0.7, 0.32], [0.93, 0.08], [1, -0.03], [0.96, -0.12], [0.8, -0.1]]; // prettier-ignore
  const sheet = surface(
    48,
    14,
    (u, v) => {
      const at = v * (profile.length - 1),
        i = Math.min(profile.length - 2, at | 0),
        [r0, y0] = profile[i],
        [r1, y1] = profile[i + 1],
        a = u * TAU,
        lump = 1 + (valueNoise(Math.sin(a) * 3 + seed, Math.cos(a) * 3 + v * 4) - 0.5) * 0.07,
        out = lerp(r0, r1, at - i) * r * lump;
      return [Math.sin(a) * out, y + lerp(y0, y1, at - i) * h, Math.cos(a) * out];
    },
    (u, v) => {
      const l = 0.8 + 0.28 * valueNoise(u * 60 + seed, v * 2) - 0.3 * smooth(0.72, 0.95, v);
      return [l, l, l * 0.98];
    },
    r * TAU,
    Math.hypot(r, h),
  );
  k.add('straw', sheet, straw);
  for (const [at, wide] of [
    [0.8, 0.3],
    [0.66, 0.45],
  ])
    // prettier-ignore
    k.add('wood', new THREE.TorusGeometry(r * wide * 0.93, 0.035, 5, 28), OAK, 0, y + h * at, 0, 0, Math.PI / 2);
  k.rod('straw', straw, [0, y + h * 0.9, 0], [0, y + h * 1.14, 0], 0.17, 0.26, 10);
}
