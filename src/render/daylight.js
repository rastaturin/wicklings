import { clamp } from '../util/math.js';
import { AIR } from './air.js';
import { _w, viewDirection } from './camera.js';
import { cam, view } from './view.js';
import { smokeMat } from './particles.js';
import { renderer } from './renderer.js';
import { skyLight, sun } from './scene.js';
import { color } from './three-helpers.js';
import { waterMat } from './water.js';

/* ---------- light: a fine late morning that never ends ---------- */
const SUN_HEIGHT = 0.95; // radians above the ground, low enough for shadows that show where things stand
const SUN_SIDE = 0.62; // radians round from where the camera looks

sun.color.copy(color('#ffe9c6'));
sun.intensity = 3.3;
skyLight.color.copy(color('#c4d5f0'));
skyLight.groundColor.copy(color('#989476'));
skyLight.intensity = 2.05;
AIR.uHaze.value.copy(color('#ced7d2'));
renderer.toneMappingExposure = 1.3;
smokeMat.uniforms.c.value.set('#cfcac2');
waterMat.uniforms.uSunCol.value.copy(sun.color).multiplyScalar(sun.intensity * 0.5);
waterMat.uniforms.uSky.value.copy(skyLight.color).multiplyScalar(0.52);
waterMat.uniforms.uLight.value = 1.27;

/** Keeps the sun, and the patch of ground it draws shadows on, with the view as it moves and turns */
export function lightDay() {
  const az = Math.PI / 4 + view.turn + SUN_SIDE;
  _w.set(Math.sin(az) * Math.cos(SUN_HEIGHT), Math.sin(SUN_HEIGHT), Math.cos(az) * Math.cos(SUN_HEIGHT));
  const r = clamp(Math.max(cam.h * 0.62, ((cam.h * view.width) / view.height) * 0.56) + 6, 4, 200),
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
  waterMat.uniforms.uSun.value.copy(_w);
  waterMat.uniforms.uView.value.copy(viewDirection());
}
