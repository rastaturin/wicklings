// What is under a finger or the pointer
import { BUILDINGS } from '../data/buildings.js';
import { bodies } from '../render/bodies.js';
import { TALL } from '../render/building-plans.js';
import { _v, toScreen, viewDirection, zoom } from '../render/camera.js';
import { view } from '../render/view.js';
import { camera } from '../render/scene.js';
import { isSeen } from '../world/fog.js';
import { signsInFog } from '../sim/signs-in-fog.js';
import { topOf } from '../world/grid.js';
import { ix } from '../world/map.js';
import { state } from '../sim/state.js';

/** The nearest person on the screen, with some room for a finger */
export function personAt(x, y) {
  let best = null,
    nearest = Math.max(20, zoom() * 0.75);
  for (const person of state.folk) {
    const body = bodies.get(person);
    if (!body) continue;
    const [px, py] = toScreen(body.x, body.y + 0.9, body.z),
      far = Math.hypot(px - x, (py - y) * 0.7);
    if (far >= nearest) continue;
    nearest = far;
    best = person;
  }
  return best;
}

/** The first building that the line of sight goes through */
export function buildingAt(x, y) {
  const eye = _v
      .set((x / view.width) * 2 - 1, 1 - (y / view.height) * 2, -1)
      .unproject(camera)
      .clone(),
    ray = viewDirection().clone().multiplyScalar(-1);
  let best = null,
    nearest = 1e9;
  for (const building of state.buildings) {
    if (!isSeen(building.c, building.r)) continue;
    if (BUILDINGS[building.type].fits) continue; // a tap on a machine means its host
    const far = distanceToBox(eye, ray, boxOf(building));
    if (far >= nearest) continue;
    nearest = far;
    best = building;
  }
  return best;
}

/**
 * Two opposite corners. A building that is only planned is low.
 * @returns {[low: number[], high: number[]]}
 */
function boxOf(building) {
  const { cx, cz, y, w, d } = building,
    high = building.done || building.type === 'lantern' ? TALL[building.type] * 0.85 : 1.2;
  return [
    [cx - w / 2, y - 0.4, cz - d / 2],
    [cx + w / 2, y + high, cz + d / 2 + 0.6],
  ];
}

/** How far along a ray a box begins, or Infinity when it misses */
function distanceToBox(eye, ray, [low, high]) {
  let enter = -1e9,
    leave = 1e9;
  ['x', 'y', 'z'].forEach((axis, i) => {
    const a = (low[i] - eye[axis]) / ray[axis],
      b = (high[i] - eye[axis]) / ray[axis];
    enter = Math.max(enter, Math.min(a, b));
    leave = Math.min(leave, Math.max(a, b));
  });
  return enter < leave ? enter : Infinity;
}

/** The guest, or the sign over them */
export function guestAt(x, y) {
  const { guest } = state,
    body = guest && bodies.get(guest);
  if (!body || state.world.guest?.leaving) return null;
  const [px, py] = toScreen(body.x, body.y + 1.6, body.z);
  return Math.hypot(px - x, (py - y) * 0.6) < Math.max(24, zoom() * 0.8) ? guest : null;
}

/** The sign in the fog under a finger */
export function signUnder(x, y) {
  return (
    signsInFog().find((sign) => {
      const [px, py] = toScreen(...signSpot(sign));
      return Math.abs(px - x) < 24 && Math.abs(py - 23 - y) < 26;
    }) || null
  );
}

/** Where a sign in the fog points
 * @returns {[number, number, number]} */
export const signSpot = ({ x, z }) => [x, topOf(ix(Math.floor(x), Math.floor(z))) + 0.5, z];
