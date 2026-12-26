import * as THREE from 'three';
import { deck, ground, ladder, landAt, paved, topOf } from '../world/grid.js';
import { MAP_DEPTH, MAP_WIDTH, ix } from '../world/map.js';
import { STEEP } from '../world/paths.js';
import { OAK, OLD, PALE } from './building-parts.js';
import { Kit } from './kit.js';
import { rand, visualRandom } from './random.js';

/* ---------- bridges and ladders, laid from what the map says ---------- */

const isDeck = (c, r) => !Number.isNaN(deck[ix(c, r)]);

export function spans() {
  const kit = new Kit();
  let any = false;
  visualRandom.seed = 11;
  for (let r = 3; r < MAP_DEPTH - 3; r++)
    for (let c = 3; c < MAP_WIDTH - 3; c++) {
      if (isDeck(c, r)) {
        any = true;
        addDeck(kit, c, r);
      }
      if (addLadder(kit, c, r, 1, 0)) any = true;
      if (addLadder(kit, c, r, 0, 1)) any = true;
    }
  return any ? kit.group() : new THREE.Group();
}

/* ---------- bridges ---------- */

/** One metre of bridge: the boards, and rails and posts on the open sides */
function addDeck(kit, c, r) {
  const y = deck[ix(c, r)],
    turned = joins(c, r, 1, 0, y) + joins(c, r, -1, 0, y) < joins(c, r, 0, 1, y) + joins(c, r, 0, -1, y);
  kit.push(c + 0.5, y, r + 0.5, turned ? Math.PI / 2 : 0);
  for (let j = 0; j < 4; j++)
    kit.box(
      'wood',
      rand() > 0.5 ? PALE : OAK,
      -0.375 + j * 0.25,
      -0.05 + rand(0.015),
      rand(-0.05, 0.05),
      0.225,
      0.08,
      1.62,
    );
  for (const s of [1, -1]) kit.beam(OLD, [-0.52, -0.16, s * 0.55], [0.52, -0.16, s * 0.55], 0.14);
  for (const s of [1, -1]) {
    if (turned ? isDeck(c + s, r) : isDeck(c, r + s)) continue;
    addRail(kit, s);
    if ((c + r) % 3 === 0) addPost(kit, s, Math.min(y - 0.5, landAt(c + 0.5, r + 0.5)) - y - 0.5);
  }
  kit.pop();
}

/** How well the bridge goes on in a direction: 2 for more bridge, 1 for land to step onto */
function joins(c, r, dc, dr, y) {
  if (isDeck(c + dc, r + dr)) return 2;
  const i = ix(c + dc, r + dr);
  return Math.abs(ground[i] - y) < STEEP && (paved[i] || ground[i] > y - 0.5) ? 1 : 0;
}

/** @param {number} s which side, 1 or -1 */
function addRail(kit, s) {
  kit.beam(OAK, [0, -0.2, s * 0.78], [0, 0.92, s * 0.78], 0.09);
  kit.beam(PALE, [-0.5, 0.85, s * 0.78], [0.5, 0.85, s * 0.78], 0.07);
  kit.beam(PALE, [-0.5, 0.48, s * 0.78], [0.5, 0.48, s * 0.78], 0.05);
}

/** @param {number} foot how far down it stands, below 0 */
function addPost(kit, s, foot) {
  kit.beam(OLD, [0, -0.1, s * 0.6], [0, foot, s * 0.85], 0.17);
  if (s < 0) return;
  const low = Math.max(foot + 0.4, -2.6);
  kit.beam(OLD, [0, -0.7, -0.65], [0, low, 0.75], 0.1);
  kit.beam(OLD, [0, -0.7, 0.65], [0, low, -0.75], 0.1);
}

/* ---------- ladders ---------- */

/** A ladder between a cell and its neighbour, if there is one. Says whether there is. */
function addLadder(kit, c, r, dc, dr) {
  const i = ix(c, r),
    j = ix(c + dc, r + dr);
  if (!ladder[i] || !ladder[j]) return false;
  const rise = topOf(j) - topOf(i),
    high = Math.abs(rise);
  if (high <= STEEP) return false;
  const up = rise > 0 ? 1 : -1,
    rungs = Math.ceil(high / 0.32),
    lean = 0.5 - up * 0.22; // it leans against the higher cell
  kit.push(
    c + 0.5 + dc * lean,
    Math.min(topOf(i), topOf(j)),
    r + 0.5 + dr * lean,
    Math.atan2(dc * up, dr * up),
  );
  for (const s of [1, -1]) kit.beam(OAK, [s * 0.3, -0.1, -0.12], [s * 0.3, high + 0.9, 0.12], 0.085);
  for (let q = 1; q <= rungs; q++) {
    const y = (q * high) / rungs - 0.1,
      z = -0.12 + (0.24 * q) / rungs;
    kit.rod('wood', PALE, [-0.32, y, z], [0.32, y, z], 0.03, 0.03, 5);
  }
  kit.pop();
  return true;
}
