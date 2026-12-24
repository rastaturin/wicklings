import { clamp } from '../util/math.js';
import { deck, landAt } from '../world/grid.js';
import { MAP_DEPTH, MAP_WIDTH, ix } from '../world/map.js';
import { renderer } from './renderer.js';
import { camera } from './scene.js';
import { calm, overlayCanvas, pen } from './screen.js';
import { V3 } from './three-helpers.js';

export const view = {
  width: 0,
  height: 0,
  pixelRatio: 1,
  turn: 0,
  fly: null,
  time: 0,
  quality: 1,
};

export let cam = { x: 60, z: 80, h: 24, turn: 0 };
export const TILT = 0.66;
export const _v = new V3();
export const _w = new V3();

const FAR = 170; // the camera looks down at about 38 degrees

export const viewDirection = () => {
  const a = Math.PI / 4 + view.turn;
  return _w.set(Math.sin(a) * Math.cos(TILT), Math.sin(TILT), Math.cos(a) * Math.cos(TILT));
};

export function resize() {
  view.width = innerWidth;
  view.height = innerHeight;
  view.pixelRatio = Math.min(devicePixelRatio || 1, 2) * view.quality;
  renderer.setPixelRatio(view.pixelRatio);
  renderer.setSize(view.width, view.height, false);
  const d = Math.min(devicePixelRatio || 1, 2);
  overlayCanvas.width = view.width * d;
  overlayCanvas.height = view.height * d;
  pen.setTransform(d, 0, 0, d, 0, 0);
  holdCamera();
}

export function holdCamera() {
  // cam.h is how many metres of view fit the height of the screen
  cam.h = clamp(cam.h, 7, Math.min(62, ((62 * view.height) / view.width) * 1.4));
  const m = 9;
  cam.x = clamp(cam.x, m, MAP_WIDTH - m);
  cam.z = clamp(cam.z, m, MAP_DEPTH - m);
  aimEye();
}

export function aimEye() {
  const a = viewDirection(),
    y = cam.y === undefined ? 5 : cam.y,
    hh = cam.h / 2,
    hw = (hh * view.width) / view.height;
  camera.left = -hw;
  camera.right = hw;
  camera.top = hh;
  camera.bottom = -hh;
  camera.position.set(cam.x + a.x * FAR, y + a.y * FAR, cam.z + a.z * FAR);
  camera.up.set(0, 1, 0);
  camera.lookAt(cam.x, y, cam.z);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

export const zoom = () => view.height / cam.h; // pixels to a metre

export function toScreen(x, y, z) {
  _v.set(x, y, z).project(camera);
  return [((_v.x + 1) * view.width) / 2, ((1 - _v.y) * view.height) / 2, _v.z];
}

export function toLand(sx, sy) {
  // where a point on the screen meets the ground or a bridge
  _v.set((sx / view.width) * 2 - 1, 1 - (sy / view.height) * 2, -1).unproject(camera);
  const o = _v,
    d = viewDirection(),
    dx = -d.x,
    dy = -d.y,
    dz = -d.z;
  let t = Math.max(0, (o.y - 36) / -dy),
    x,
    y,
    z;
  for (let k = 0; k < 900; k++, t += 0.16) {
    x = o.x + dx * t;
    y = o.y + dy * t;
    z = o.z + dz * t;
    if (x > 0 && z > 0 && x < MAP_WIDTH && z < MAP_DEPTH) {
      const i = ix(x | 0, z | 0),
        g = Math.max(-0.05, deck[i] === deck[i] ? deck[i] : landAt(x, z));
      if (y <= g) return { x, y: g, z };
    }
    if (y < -0.1) break;
  }
  const u = (o.y - 4) / -dy;
  return { x: clamp(o.x + dx * u, 0, MAP_WIDTH - 1), y: 4, z: clamp(o.z + dz * u, 0, MAP_DEPTH - 1) };
}

export function pan(dx, dy) {
  const a = Math.PI / 4 + view.turn,
    k = 1 / zoom(),
    v = (dy * k) / Math.sin(TILT);
  dx *= k;
  cam.x -= Math.cos(a) * dx + Math.sin(a) * v;
  cam.z -= -Math.sin(a) * dx + Math.cos(a) * v;
  holdCamera();
}

function goTo(x, z, h) {
  view.fly = { x, z, h: h || cam.h };
  if (calm) {
    Object.assign(cam, view.fly);
    view.fly = null;
    holdCamera();
  }
}

const planes = [new V3(), new V3()];

export function sees(x, y, z, m = 1) {
  _v.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
  return Math.abs(_v.x) < camera.right + m && Math.abs(_v.y) < camera.top + m;
}

// Point the camera at a place, wherever its height puts it on the screen
export function goLook(x, z, h) {
  const y = landAt(x, z),
    a = viewDirection(),
    t = (5 - y) / a.y;
  goTo(x + a.x * t, z + a.z * t, h);
}
