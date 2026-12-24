import { TAU, clamp, lerp } from '../util/math.js';

// Small flat pictures of goods, for the panels and for the signs that float over the valley.
export const makeCanvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w | 0);
  c.height = Math.max(1, h | 0);
  return c;
};

export function ellipse(g, x, y, rx, ry, f, rot = 0) {
  g.fillStyle = f;
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, TAU);
  g.fill();
}

export function roundRect(g, x, y, w, h, r, f) {
  g.fillStyle = f;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}

export function poly(g, p, f) {
  g.fillStyle = f;
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
}

export function line(g, x0, y0, x1, y1, w, s) {
  g.strokeStyle = s;
  g.lineWidth = w;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x0, y0);
  g.lineTo(x1, y1);
  g.stroke();
}

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const css = (c, a = 1) => `rgba(${c.map((v) => clamp(Math.round(v), 0, 255)).join()},${a})`;

const facet = (g, p, cs) => {
  for (let i = 0; i < p.length; i++) poly(g, [[0, 0], p[i], p[(i + 1) % p.length]], cs[i % cs.length]);
};

export const lump = (g, cs, s = 1) =>
  facet(
    g,
    [
      [-9, 1],
      [-6, -6],
      [1, -8],
      [8, -4],
      [9, 3],
      [3, 7],
      [-5, 7],
    ].map(([x, y]) => [x * s, y * s]),
    cs,
  );
