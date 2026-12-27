import * as THREE from 'three';
import { TAU, clamp, hash, lerp } from '../util/math.js';
import { makeCanvas, mix } from './canvas.js';
import { rand } from './random.js';

/* ---------- textures: small height fields, lit pixel by pixel, that repeat without a seam ---------- */
const TEXTURE_SIZE = 256;

function noiseTile(per, s0, py = per) {
  const g = Float32Array.from({ length: per * py }, (_, i) => hash(i * 1.17 + s0 * 91.7)),
    o = new Float32Array(TEXTURE_SIZE * TEXTURE_SIZE),
    s = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < TEXTURE_SIZE; y++)
    for (let x = 0; x < TEXTURE_SIZE; x++) {
      const X = (x / TEXTURE_SIZE) * per,
        Y = (y / TEXTURE_SIZE) * py,
        i = X | 0,
        j = Y | 0,
        u = s(X - i),
        v = s(Y - j),
        i1 = (i + 1) % per,
        j1 = (j + 1) % py;
      o[y * TEXTURE_SIZE + x] = lerp(
        lerp(g[j * per + i], g[j * per + i1], u),
        lerp(g[j1 * per + i], g[j1 * per + i1], u),
        v,
      );
    }
  return o;
}

function fbm(s0, base = 4, oct = 5, sy = 1) {
  const o = new Float32Array(TEXTURE_SIZE * TEXTURE_SIZE);
  let a = 0.5;
  for (let k = 0; k < oct; k++) {
    const t = noiseTile(base << k, s0 + k, Math.max(1, Math.round((base << k) * sy)));
    for (let i = 0; i < o.length; i++) o[i] += t[i] * a;
    a *= 0.52;
  }
  return o;
}

function cracks(per, s0, squash = 1) {
  // distance to the nearest crack, and an id for each stone
  const e = new Float32Array(TEXTURE_SIZE * TEXTURE_SIZE),
    id = new Float32Array(TEXTURE_SIZE * TEXTURE_SIZE),
    py = Math.round(per * squash);
  for (let y = 0; y < TEXTURE_SIZE; y++)
    for (let x = 0; x < TEXTURE_SIZE; x++) {
      const X = (x / TEXTURE_SIZE) * per + 1 + Math.sin((y / TEXTURE_SIZE) * TAU * 3 + s0) * 0.16,
        Y = (y / TEXTURE_SIZE) * py + 1 + Math.sin((x / TEXTURE_SIZE) * TAU * 2 + s0) * 0.18,
        i = X | 0,
        j = Y | 0;
      let a = 9,
        b = 9,
        w = 0;
      for (let q = -1; q < 2; q++)
        for (let p = -1; p < 2; p++) {
          const m = (i + p + per * 2) % per,
            n = (j + q + py * 2) % py,
            h = m + n * 61 + s0,
            dx = i + p + 0.15 + hash(h) * 0.7 - X,
            dy = j + q + 0.15 + hash(h + 0.5) * 0.7 - Y,
            d = Math.sqrt(dx * dx + dy * dy);
          if (d < a) {
            b = a;
            a = d;
            w = hash(h + 0.77);
          } else if (d < b) b = d;
        }
      e[y * TEXTURE_SIZE + x] = b - a;
      id[y * TEXTURE_SIZE + x] = w;
    }
  return [e, id];
}

function paint(h, colour, k) {
  const c = makeCanvas(TEXTURE_SIZE, TEXTURE_SIZE),
    g = c.getContext('2d'),
    im = g.createImageData(TEXTURE_SIZE, TEXTURE_SIZE);
  for (let y = 0; y < TEXTURE_SIZE; y++)
    for (let x = 0; x < TEXTURE_SIZE; x++) {
      const i = y * TEXTURE_SIZE + x,
        l = clamp(
          1 +
            (h[i] -
              h[y * TEXTURE_SIZE + ((x + TEXTURE_SIZE - 1) % TEXTURE_SIZE)] +
              (h[i] - h[((y + TEXTURE_SIZE - 1) % TEXTURE_SIZE) * TEXTURE_SIZE + x])) *
              k,
          0.45,
          1.6,
        ),
        q = colour(i, h[i], x, y);
      im.data[i * 4] = q[0] * l;
      im.data[i * 4 + 1] = q[1] * l;
      im.data[i * 4 + 2] = q[2] * l;
      im.data[i * 4 + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  return c;
}

function asTex(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export const TEX = {};

{
  const a = fbm(1),
    b = fbm(20),
    f = fbm(40, 16, 4),
    v = fbm(60, 32, 3),
    [e, id] = cracks(5, 3, 1.3),
    [e2, id2] = cracks(18, 9),
    wood = fbm(80, 24, 4, 0.085),
    straw = fbm(90, 48, 3, 0.06);
  TEX.grass = asTex(
    paint(
      v.map((q, i) => q * 0.7 + f[i] * 0.4),
      (i) =>
        mix(
          mix([104, 122, 62], [142, 154, 84], v[i] * 0.55 + f[i] * 0.6 - 0.1),
          [162, 152, 96],
          clamp((b[i] - 0.52) * 2.2, 0, 0.55),
        ),
      1.5,
    ),
  );
  TEX.soil = asTex(
    paint(
      a.map((q, i) => q * 0.4 + f[i] * 0.4 + (id2[i] > 0.9 ? Math.min(e2[i], 0.3) * 0.6 : 0)),
      (i) =>
        id2[i] > 0.9 && e2[i] > 0.12
          ? mix([150, 136, 116], [178, 163, 140], id[i])
          : mix([136, 107, 77], [168, 138, 102], b[i] * 0.7 + f[i] * 0.3),
      2.6,
    ),
  );
  TEX.rock = asTex(
    paint(
      a.map((q, i) => Math.min(e[i], 0.1) * 0.7 + q * 0.8 + f[i] * 0.4),
      (i) =>
        mix(
          mix([138, 131, 119], [180, 171, 155], id[i] * 0.4 + b[i] * 0.6),
          [104, 98, 84],
          e[i] < 0.03 ? 0.4 : 0,
        ),
      2.6,
    ),
  );
  // Banks of stone lie in layers, one a little further out than the next
  const layers = fbm(120, 3, 5, 2.4),
    ledge = layers.map((q, i) => (((i / TEXTURE_SIZE) | 0) / TEXTURE_SIZE) * 7 + q * 2.2 + a[i] * 0.5),
    step = ledge.map((q) => q - Math.floor(q));
  TEX.cliff = asTex(
    paint(
      step.map((q, i) => Math.min(q, 0.2) * 0.9 + f[i] * 0.35 + (e[i] < 0.03 ? -0.03 : 0)),
      (i) =>
        mix(
          mix([138, 128, 112], [184, 172, 150], hash(Math.floor(ledge[i]) % 7) * 0.5 + b[i] * 0.5),
          [104, 94, 86],
          step[i] < 0.07 ? 0.5 : 0,
        ),
      1.8,
    ),
  );
  TEX.sand = asTex(
    paint(
      f.map((q, i) => q * 0.25 + a[i] * 0.3),
      (i) => mix([206, 186, 146], [228, 211, 174], f[i]),
      2.2,
    ),
  );
  const grey = (c) => mix([c, c, c], [c, c * 0.97, c * 0.92], 1);
  TEX.noise = asTex(
    paint(a, (i) => [a[i] * 255, b[i] * 255, f[i] * 255], 0),
    false,
  );
  TEX.wood = asTex(paint(wood, (i) => grey(150 + wood[i] * 95), 3));
  TEX.straw = asTex(paint(straw, (i) => grey(168 + straw[i] * 88), 2.4));
  TEX.wall = asTex(
    paint(
      a.map((q, i) => Math.min(e2[i], 0.2) * 1.6 + f[i] * 0.3),
      (i) => (e2[i] < 0.07 ? grey(118) : grey(165 + id2[i] * 70 + (f[i] - 0.5) * 40)),
      2.4,
    ),
  );
  TEX.plaster = asTex(
    paint(
      f.map((q, i) => q * 0.5 + a[i] * 0.5),
      (i) => grey(236 + (b[i] - 0.5) * 44),
      1.2,
    ),
  );
  const mortar = (x, y) => {
    const r = Math.floor(y / 16),
      X = (x + (r % 2) * 16) % 32;
    return y % 16 < 2 || X < 2 ? 0 : 1;
  };
  TEX.brick = asTex(
    paint(
      f.map((q, i) => mortar(i % TEXTURE_SIZE, (i / TEXTURE_SIZE) | 0) * 0.3 + q * 0.2),
      (i, h, x, y) => {
        const r = Math.floor(y / 16),
          k = Math.floor(((x + (r % 2) * 16) % TEXTURE_SIZE) / 32);
        return mortar(x, y)
          ? mix([178, 178, 178], [240, 236, 232], hash(r * 17 + k) * 0.8 + f[i] * 0.2)
          : [206, 198, 186];
      },
      1.4,
    ),
  );
  TEX.plain = asTex(paint(v, (i) => grey(226 + (v[i] - 0.5) * 46), 0.8));
}

// A spray of leaves or needles on a clear card
function leafCard(n, draw) {
  const c = makeCanvas(128, 128),
    g = c.getContext('2d');
  g.translate(64, 64);
  for (let i = 0; i < n; i++) {
    g.save();
    draw(g, i / n);
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

TEX.leaf = leafCard(120, (g, k) => {
  const a = rand(TAU),
    d = Math.sqrt(rand()) * 52;
  g.translate(Math.cos(a) * d, Math.sin(a) * d);
  g.rotate(rand(TAU));
  const l = 168 + k * 70 + rand(17);
  g.fillStyle = `rgb(${l},${l},${l})`;
  g.beginPath();
  g.ellipse(0, 0, 7.5, 4, 0, 0, TAU);
  g.fill();
  g.strokeStyle = `rgba(90,90,90,.25)`;
  g.beginPath();
  g.moveTo(-7, 0);
  g.lineTo(7, 0);
  g.stroke();
});

TEX.needle = leafCard(150, (g, k) => {
  const y = -58 + k * 116,
    w = 16 + k * 1.02 * 42,
    s = rand() > 0.5 ? 1 : -1,
    l = 150 + rand(100);
  g.translate(0, y);
  g.strokeStyle = `rgb(${l},${l},${l})`;
  g.lineWidth = 3.2;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(s * w * rand(0.55, 1), rand(4, 15));
  g.stroke();
  if (k < 0.01) {
    g.strokeStyle = '#777';
    g.lineWidth = 4;
    g.moveTo(0, 0);
    g.lineTo(0, 116);
    g.stroke();
  }
});
