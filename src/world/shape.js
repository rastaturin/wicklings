import { CLAY, COAL, GRANITE, ORE, SAND, SOIL, STONE } from '../data/materials.js';
import { clamp, lerp, smooth, valueNoise } from '../util/math.js';
import { MAP_DEPTH, MAP_WIDTH } from './map.js';

export const HOLLOW = { c: 146, r: 74, in: 8, out: 12 };
export const MESA = { c: 38, r: 60, rad: 5 };

const SEAMS = [
  [CLAY, 73, 90, 5.5],
  [CLAY, 112, 98, 6],
  [COAL, 47, 77, 5],
  [COAL, 84, 56, 4.5],
  [COAL, 108, 58, 5],
  [ORE, 117, 79, 6],
  [ORE, 136, 51, 6],
  [ORE, 128, 102, 6],
  [STONE, 74, 58, 4.5],
  [STONE, 52, 58, 4],
  [STONE, 103, 84, 4],
];

/** @type {(r: number) => number} */
export const river = (r) => 92 + 5 * Math.sin(r * 0.06 + 1) + 2 * Math.sin(r * 0.17);
/** @type {(r: number) => number} */
const riverWide = (r) => 5.2 + Math.sin(r * 0.11) * 0.7 + smooth(98, 118, r) * 7;

/**
 * @param {number} c
 * @param {number} r
 * @returns {[height: number, material: number]}
 */
export function originalLand(c, r) {
  // the valley as it was found: height, and what lies at the surface
  const wob = valueNoise(c * 0.13, r * 0.13) - 0.5,
    fine = valueNoise(c * 0.37 + 9, r * 0.37) - 0.5,
    west = c < river(r);
  let y,
    m = SOIL,
    rock = 0;
  if (west) {
    y = 5 + (valueNoise(c * 0.055, r * 0.055) - 0.5) * 1.5;
    const a = clamp((24 - c + wob * 12) / 16, 0, 2),
      b = clamp((27 - r + wob * 12) / 16, 0, 2),
      k = Math.max(a, b);
    rock = k;
    y += k * k * 17 + k * fine * 7;
    y = lerp(y, 1 + fine * 0.3, smooth(96, 105, r + wob * 4));
  } else {
    y = 5.4 + (valueNoise(c * 0.06 + 5, r * 0.06) - 0.5) * 2;
    const edge = 40 + wob * 7,
      up = smooth(edge + 0.7, edge - 0.9, r);
    y += up * (9 + (valueNoise(c * 0.07, r * 0.07) - 0.5));
    const k = Math.max(clamp((13 - r + wob * 9) / 12, 0, 1.4), clamp((c - 157 + wob * 10) / 12, 0, 1.3));
    rock = Math.max(k, up > 0.02 && up < 0.98 ? 0.3 : 0);
    y += k * k * 17 + k * fine * 6;
    y = lerp(y, 0.8 + fine * 0.3, smooth(104, 112, r + wob * 4) * (1 - k * 0.5));
  }
  const d = Math.hypot(c - HOLLOW.c, r - HOLLOW.r) + wob * 1.6,
    q = Math.hypot(c - MESA.c, r - MESA.r) + wob * 1.5;
  if (d < HOLLOW.out + 1) {
    const wall =
      smooth(HOLLOW.in - 0.4, HOLLOW.in + 0.8, d) * (1 - smooth(HOLLOW.out - 0.6, HOLLOW.out + 0.8, d));
    y = lerp(y, 4.6, 1 - smooth(HOLLOW.in, HOLLOW.out, d)) + wall * (5.2 + fine * 2.4);
    m = GRANITE;
    rock = 1;
  }
  if (q < MESA.rad + 1.4) {
    const t = 1 - smooth(MESA.rad - 0.4, MESA.rad + 0.9, q);
    y = lerp(y, 10.6 + fine * 0.3, t);
    m = STONE;
    rock = 1;
  }
  y = lerp(Math.min(y, 1.5), y, smooth(2, 13, Math.min(c, r, MAP_WIDTH - c, MAP_DEPTH - r) + wob * 3));
  y = lerp(y, -3, smooth(110, 122, r + wob * 3)); // the hills sink again at the rim, so none stands in front of the view
  const e = Math.abs(c - river(r)),
    hw = riverWide(r);
  if (e < hw + 1.8)
    y =
      e < hw
        ? Math.min(y, -1.8 + smooth(hw - 2, hw, e) * 1)
        : lerp(-0.8, y, smooth(hw, hw + 1.7, e + fine * 0.5));
  if (m === SOIL) {
    if (y < 2.6 && r > 92 && rock < 0.2) m = SAND;
    else if (rock > 0.22) m = (!west && c > 155) || (rock > 0.9 && !(r < 45 && !west)) ? GRANITE : STONE;
    for (const [k, a, b, rad] of SEAMS)
      if (Math.hypot(c - a, r - b) + (valueNoise(c * 0.5, r * 0.5 + k) - 0.5) * 5 < rad && m !== GRANITE)
        m = k;
  }
  return [y, m];
}
