/** @type {(v: number, a: number, b: number) => number} */
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
/** @type {(a: number, b: number, t: number) => number} */
export const lerp = (a, b, t) => a + (b - a) * t;

/** @type {(n: number) => number} */
export const hash = (n) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

/** @type {(a: number, b: number, v: number) => number} */
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** @type {(x: number, y: number) => number} */
export const valueNoise = (x, y) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    v = y - j,
    s = (/** @type {number} */ t) => t * t * (3 - 2 * t),
    h = (/** @type {number} */ a, /** @type {number} */ b) => hash(a * 1.31 + b * 57.7);
  return lerp(lerp(h(i, j), h(i + 1, j), s(u)), lerp(h(i, j + 1), h(i + 1, j + 1), s(u)), s(v));
};

export const TAU = Math.PI * 2;
/** @type {(u: number) => number} */
export const ease = (u) => u * u * (3 - 2 * u);
/** @type {(a: number) => number} */
export const wrap = (a) => a - Math.round(a / TAU) * TAU;
