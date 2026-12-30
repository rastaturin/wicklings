import { CLAY, COAL, GRANITE, MATERIALS, ORE, SAND, SOIL, STONE } from '../data/materials.js';
import { clamp, hash, lerp, smooth, valueNoise as noiseAt } from '../util/math.js';
import { MAP_DEPTH, MAP_WIDTH } from './map.js';

// The places of the valley that is on the map now. layOut() moves them, and originalLand() follows.
export const HOLLOW = { c: 146, r: 74, in: 8, out: 12 };
export const MESA = { c: 38, r: 60, rad: 5 };
export const LANTERN = { c: 134, r: 24 };

/** The valley of version 4. Games saved before every valley was different still use it. */
const FIRST_SEAMS = [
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

/** Shapes that differ from valley to valley */
const plan = {
  seams: FIRST_SEAMS,
  river: [92, 5, 1, 2, 0], // middle, long bends and where they begin, short bends and where they begin
  cliff: 40,
  shift: [0, 0], // where in the noise this valley lies
  /** @type {number[][]} round hills: c, r, radius, height */
  hills: [],
  /** @type {number[][]} lakes: c, r, radius */
  lakes: [],
};

/** Good spots for a quarry, by what it would bring up. The nearest to the hearth comes first.
 * @type {Record<string, Spot[]>} */
export const SITES = {};

const HEARTH = { c: 62, r: 78 };

/**
 * Decides where everything in a valley lies
 * @param {number | null} seed null for the valley of version 4
 */
export function layOut(seed) {
  if (seed === null) {
    Object.assign(plan, { seams: FIRST_SEAMS, river: [92, 5, 1, 2, 0], cliff: 40, shift: [0, 0], hills: [], lakes: [] }); // prettier-ignore
    Object.assign(HOLLOW, { c: 146, r: 74 });
    Object.assign(MESA, { c: 38, r: 60 });
    Object.assign(LANTERN, { c: 134, r: 24 });
  } else drawValley(seed);
  for (const good of ['stone', 'clay', 'coal', 'ore']) SITES[good] = [];
  for (const [k, x, z] of plan.seams) SITES[/** @type {string} */ (MATERIALS[k].gives)].push({ x, z });
  SITES.glow = [{ x: HOLLOW.c, z: HOLLOW.r }];
  SITES.sand = [{ x: 62, z: 106 }]; // grid.js looks for a better one
  for (const good in SITES) SITES[good].sort((a, b) => fromHearth(a.x, a.z) - fromHearth(b.x, b.z));
}

/** @type {(c: number, r: number) => number} */
const fromHearth = (c, r) => Math.hypot(c - HEARTH.c, r - HEARTH.r);

/** @param {number} seed */
function drawValley(seed) {
  let n = 0;
  const any = (/** @type {number} */ a, /** @type {number} */ b) =>
    lerp(a, b, hash((seed % 9973) * 0.618 + ++n * 13.37));
  plan.river = [any(89, 99), any(3, 6.5), any(0, 6.28), any(1, 2.6), any(0, 6.28)];
  plan.cliff = any(35, 45);
  plan.shift = [any(0, 400), any(0, 400)];
  /** @type {number[][]} everything that has its place already: c, r, radius */
  const taken = [];
  /** @type {(rad: number, spot: () => number[], ok?: (c: number, r: number) => boolean) => number[]} */
  const place = (rad, spot, ok = () => true) => {
    let best = spot();
    for (let i = 0; i < 80; i++) {
      const [c, r] = (best = spot());
      if (ok(c, r) && taken.every(([a, b, other]) => Math.hypot(a - c, b - r) > rad + other + 2)) break;
    }
    taken.push([best[0], best[1], rad]);
    return best;
  };
  const west = (/** @type {number} */ near, /** @type {number} */ far) => () => {
    const a = any(0, 6.283),
      d = any(near, far);
    return [HEARTH.c + Math.cos(a) * d, HEARTH.r - 2 + Math.sin(a) * d];
  };
  const dryWest = (/** @type {number} */ c, /** @type {number} */ r) =>
    c > 34 && c < river(r) - 13 && r > 45 && r < 94;
  const east = () => {
    const r = any(plan.cliff + 9, 98);
    return [any(river(r) + 14, 152), r];
  };
  taken.push([HEARTH.c, HEARTH.r - 2, 7], [57, 80, 5]);

  const hollow = place(
    HOLLOW.out,
    () => [any(128, 147), any(plan.cliff + 17, 88)],
    (c, r) => c > river(r) + 24,
  );
  Object.assign(HOLLOW, { c: Math.round(hollow[0]), r: Math.round(hollow[1]) });
  /** @type {number[][]} */
  const seams = [];
  const seam = (/** @type {number} */ k, /** @type {number} */ rad, /** @type {number[]} */ at) =>
    seams.push([k, Math.round(at[0]), Math.round(at[1]), rad]);
  seam(CLAY, 5.5, place(5.5, west(15, 25), dryWest));
  seam(STONE, 4.5, place(4.5, west(16, 26), dryWest));
  seam(COAL, 5, place(5, west(16, 28), dryWest));
  seam(STONE, 4, place(4, west(20, 38), dryWest));
  for (const k of [ORE, ORE, COAL, ORE, STONE, CLAY]) seam(k, k === ORE ? 6 : 5, place(6, east));
  plan.seams = seams;
  const mesa = place(MESA.rad + 2, west(23, 40), dryWest);
  Object.assign(MESA, { c: Math.round(mesa[0]), r: Math.round(mesa[1]) });
  plan.hills = [
    [...place(8, west(24, 40), dryWest), 11, any(2, 4)],
    [...place(8, east), 12, any(2.5, 4.5)],
    [...place(8, east), 11, any(2, 4)],
  ];
  plan.lakes = [];
  if (any(0, 1) < 0.7) plan.lakes.push([...place(9, east), any(5, 8)]);
  if (any(0, 1) < 0.35) plan.lakes.push([...place(7, west(24, 36), dryWest), any(4, 6)]);
  Object.assign(LANTERN, { c: Math.round(any(Math.max(116, river(24) + 16), 147)), r: 24 });
}

/** @type {(r: number) => number} */
export const river = (r) => {
  const [middle, long, a, short, b] = plan.river;
  return middle + long * Math.sin(r * 0.06 + a) + short * Math.sin(r * 0.17 + b);
};
/** @type {(r: number) => number} */
const riverWide = (r) => 5.2 + Math.sin(r * 0.11) * 0.7 + smooth(98, 118, r) * 7;

/**
 * @param {number} c
 * @param {number} r
 * @returns {[height: number, material: number]}
 */
export function originalLand(c, r) {
  // the valley as it was found: height, and what lies at the surface
  const [sx, sz] = plan.shift,
    valueNoise = (/** @type {number} */ x, /** @type {number} */ z) => noiseAt(x + sx, z + sz);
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
    const edge = plan.cliff + wob * 7,
      up = smooth(edge + 0.7, edge - 0.9, r);
    y += up * (9 + (valueNoise(c * 0.07, r * 0.07) - 0.5));
    const k = Math.max(clamp((13 - r + wob * 9) / 12, 0, 1.4), clamp((c - 157 + wob * 10) / 12, 0, 1.3));
    rock = Math.max(k, up > 0.02 && up < 0.98 ? 0.3 : 0);
    y += k * k * 17 + k * fine * 6;
    y = lerp(y, 0.8 + fine * 0.3, smooth(104, 112, r + wob * 4) * (1 - k * 0.5));
  }
  for (const [a, b, rad, high] of plan.hills)
    if (y > 2.6) y += high * smooth(rad, 1, Math.hypot(c - a, r - b) + wob * 3);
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
  for (const [a, b, rad] of plan.lakes)
    y = lerp(y, Math.min(y, -1.3), smooth(rad + 1.5, rad - 1.5, Math.hypot(c - a, r - b) + wob * 4));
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
    for (const [k, a, b, rad] of plan.seams)
      if (Math.hypot(c - a, r - b) + (valueNoise(c * 0.5, r * 0.5 + k) - 0.5) * 5 < rad && m !== GRANITE)
        m = k;
  }
  return [y, m];
}
