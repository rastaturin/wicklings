import * as THREE from 'three';
import { MAP_DEPTH, MAP_WIDTH } from '../world/map.js';
import { AIR } from './air.js';
import { TILT, view } from './camera.js';
import { renderer } from './renderer.js';
import { scene } from './scene.js';
import { canvas } from './screen.js';

/* ---------- small pictures for the panels, taken with the same light ---------- */
const booth = new THREE.Scene();
const portraitCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
const portraitLight = new THREE.DirectionalLight('#fff0d8', 3.4);
portraitLight.position.set(-3, 6, 7);
booth.add(portraitLight, new THREE.HemisphereLight('#d5e2ee', '#8d7c60', 1.9));

export function portrait(o, h, mid, w = 156, ht = 156, tilt = TILT, turn = Math.PI / 4) {
  // a clear-backed picture of one thing
  const haze = [AIR.uHaze.value.clone(), scene.background];
  renderer.setPixelRatio(1);
  renderer.setSize(w, ht, false);
  renderer.setClearColor(0, 0);
  portraitCamera.top = h / 2;
  portraitCamera.bottom = -h / 2;
  portraitCamera.right = ((h / 2) * w) / ht;
  portraitCamera.left = -portraitCamera.right;
  portraitCamera.position.set(
    MAP_WIDTH / 2 + Math.sin(turn) * Math.cos(tilt) * 40,
    mid + Math.sin(tilt) * 40,
    MAP_DEPTH / 2 + Math.cos(turn) * Math.cos(tilt) * 40,
  );
  portraitCamera.lookAt(MAP_WIDTH / 2, mid, MAP_DEPTH / 2);
  portraitCamera.updateProjectionMatrix();
  const g = new THREE.Group();
  g.position.set(MAP_WIDTH / 2, 0, MAP_DEPTH / 2);
  g.add(o);
  booth.add(g);
  renderer.shadowMap.enabled = false;
  renderer.toneMappingExposure = 1.05;
  renderer.render(booth, portraitCamera);
  const u = canvas.toDataURL();
  booth.remove(g);
  renderer.shadowMap.enabled = true;
  if (view.width) {
    renderer.setPixelRatio(view.pixelRatio);
    renderer.setSize(view.width, view.height, false);
  }
  return u;
}
