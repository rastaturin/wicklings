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
  [0, '#9db6ea', 2, '#5d75a8', '#363b45', 2.3, '#1c2738'],
  [0.14, '#9db6ea', 2, '#5f77a8', '#383b45', 2.3, '#263349'],
  [0.22, '#ffb27a', 1.7, '#9aa5bd', '#5b4e44', 1.1, '#c2a996'],
  [0.32, '#ffe2b8', 3, '#c0d2e2', '#7d6d52', 1.45, '#bfcac6'],
  [0.5, '#fff3dc', 3.5, '#c6dcee', '#87775a', 1.6, '#bdccd0'],
  [0.66, '#ffe0ae', 3.1, '#c3d0dc', '#7d6b4e', 1.45, '#c4cac0'],
  [0.76, '#ff9f5e', 2, '#a99fae', '#5f4b3f', 1.1, '#c9a48a'],
  [0.84, '#a48fc0', 1.2, '#5f6592', '#37333c', 1.4, '#4c4a62'],
  [1, '#9db6ea', 2, '#5d75a8', '#363b45', 2.3, '#1c2738'],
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
  U.uSky.value.copy(skyLight.color).multiplyScalar(0.35 + 0.3 * (1 - sky.night));
  U.uView.value.copy(viewDirection());
  U.uLight.value = 0.32 + 0.95 * (1 - sky.night);
  renderer.toneMappingExposure = 1.02 + sky.night * 0.25;
  smokeMat.uniforms.c.value.set('#cfcac2').multiplyScalar(1 - sky.night * 0.72);
}
