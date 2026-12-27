import { nightLevel } from '../sim/daylight.js';
import { state } from '../sim/state.js';
import { clamp, lerp } from '../util/math.js';
import { AIR } from './air.js';
import { _w, viewDirection } from './camera.js';
import { cam, view } from './view.js';
import { smokeMat } from './particles.js';
import { renderer } from './renderer.js';
import { skyLight, sun } from './scene.js';
import { color } from './three-helpers.js';
import { waterMat } from './water.js';

export const sky = {
  night: 0,
};

/* ---------- light through the day: time, sun colour and strength, sky, ground light, haze ---------- */
// time, sun colour, sun strength, sky colour, ground colour, sky strength, haze
/** @type {any[][]} */
const HOURS = [
  [0, '#93aee8', 1.6, '#5b74b0', '#3b4052', 2.1, '#1c2738'],
  [0.14, '#93aee8', 1.6, '#5d76b0', '#3b4052', 2.1, '#263349'],
  [0.22, '#ffbd96', 2.1, '#b5b4d6', '#7f6f6c', 1.6, '#cdb0a2'],
  [0.32, '#ffe0b4', 3, '#c3d2ee', '#968f74', 1.9, '#d2d8cd'],
  [0.5, '#fff0d8', 3.2, '#c8daf2', '#9d967a', 2, '#ccd8d8'],
  [0.66, '#ffdda8', 3.1, '#c4d0e8', '#968a6c', 1.85, '#d6d6c6'],
  [0.76, '#ffb27c', 2.6, '#b9aed2', '#85706a', 1.75, '#d3a88a'],
  [0.84, '#b08cc0', 1, '#6468a0', '#3b3644', 1.3, '#4c4a62'],
  [1, '#93aee8', 1.6, '#5b74b0', '#3b4052', 2.1, '#1c2738'],
].map((h) => h.map((v) => (typeof v === 'string' ? color(v) : v)));

export function lightDay() {
  let i = 0;
  while (i < HOURS.length - 2 && HOURS[i + 1][0] < state.clock) i++;
  const a = HOURS[i],
    b = HOURS[i + 1],
    u = (state.clock - a[0]) / (b[0] - a[0]),
    C = (k, o) => o.copy(a[k]).lerp(b[k], u);
  C(1, sun.color);
  sun.intensity = lerp(a[2], b[2], u);
  C(3, skyLight.color);
  C(4, skyLight.groundColor);
  skyLight.intensity = lerp(a[5], b[5], u);
  C(6, AIR.uHaze.value);
  sky.night = nightLevel();
  AIR.uNight.value = sky.night;
  // the sun swings from the left to the right of the view, so there are always long soft shadows across the ground
  const day = clamp((state.clock - 0.17) / 0.62, 0, 1),
    up = sky.night > 0.5 ? 0.95 : 0.42 + Math.sin(day * Math.PI) * 0.62,
    az = Math.PI / 4 + view.turn + (sky.night > 0.5 ? 0.9 : lerp(1.45, -1.25, day));
  _w.set(Math.sin(az) * Math.cos(up), Math.sin(up), Math.cos(az) * Math.cos(up));
  const r = Math.max(cam.h * 0.62, ((cam.h * view.width) / view.height) * 0.56) + 6,
    tx = ((2 * r) / sun.shadow.mapSize.x) * 4,
    cx = Math.round(cam.x / tx) * tx,
    cz = Math.round(cam.z / tx) * tx;
  sun.target.position.set(cx, 4, cz);
  sun.position.set(cx + _w.x * 90, 4 + _w.y * 90, cz + _w.z * 90);
  sun.target.updateMatrixWorld();
  const s = sun.shadow.camera,
    R0 = Math.ceil(r / 4) * 4;
  if (s.right !== R0) {
    s.left = s.bottom = -R0;
    s.right = s.top = R0;
    s.near = 20;
    s.far = 190;
    s.updateProjectionMatrix();
  }
  const U = waterMat.uniforms;
  U.uSun.value.copy(_w);
  U.uSunCol.value.copy(sun.color).multiplyScalar(sun.intensity * 0.5);
  U.uSky.value.copy(skyLight.color).multiplyScalar(0.28 + 0.24 * (1 - sky.night));
  U.uView.value.copy(viewDirection());
  U.uLight.value = 0.32 + 0.95 * (1 - sky.night);
  renderer.toneMappingExposure = 1.24 + sky.night * 0.06;
  smokeMat.uniforms.c.value.set('#cfcac2').multiplyScalar(1 - sky.night * 0.72);
}
