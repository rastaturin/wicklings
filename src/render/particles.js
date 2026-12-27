import * as THREE from 'three';
import { campfire } from '../sim/needs.js';
import { state } from '../sim/state.js';
import { clamp, hash } from '../util/math.js';
import { landAt } from '../world/grid.js';
import { MAP_DEPTH, MAP_WIDTH } from '../world/map.js';
import { buildingPlan, variantOf } from './building-plans.js';
import { sees, zoom } from './camera.js';
import { view } from './view.js';
import { makeCanvas } from './canvas.js';
import { shownB } from './land-sync.js';
import { scene } from './scene.js';
import { _c, color } from './three-helpers.js';

// dust, chips and smoke
const DUST = 260;
const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DUST * 3), 3));
dustGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(DUST * 3), 3));
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ vertexColors: true, size: 4 }));
dust.frustumCulled = false;
scene.add(dust);
const SMOKE = 220;
const smokeGeo = new THREE.BufferGeometry();

const softDot = (() => {
  const c = makeCanvas(64, 64),
    g = c.getContext('2d'),
    q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  q.addColorStop(0, 'rgba(255,255,255,.55)');
  q.addColorStop(0.5, 'rgba(255,255,255,.22)');
  q.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = q;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();

smokeGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SMOKE * 3), 3));
smokeGeo.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(SMOKE * 2), 2));

export const smokeMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: { t: { value: softDot }, z: { value: 20 }, c: { value: color('#cfcac2') } },
  vertexShader:
    'attribute vec2 aS; varying float a; uniform float z; void main(){ a = aS.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = aS.x * z; }',
  fragmentShader:
    'uniform sampler2D t; uniform vec3 c; varying float a; void main(){ gl_FragColor = vec4(c, texture2D(t, gl_PointCoord).a * a); \n#include <colorspace_fragment>\n }',
});

const smoke = new THREE.Points(smokeGeo, smokeMat);
smoke.frustumCulled = false;
smoke.renderOrder = 3;
scene.add(smoke);

export function drawSmoke() {
  const P = smokeGeo.attributes.position,
    S = smokeGeo.attributes.aS;
  let n = 0;
  const from = (x, y, z, k, wide, id) => {
    for (let i = 0; i < k && n < SMOKE; i++, n++) {
      const u = (view.time * 0.16 + i / k + hash(id)) % 1;
      P.setXYZ(
        n,
        x + Math.sin(u * 7 + i + id) * 0.25 * u + u * u * 2.2,
        y + u * 4.2,
        z + Math.cos(u * 5 + i * 2) * 0.2 * u - u * 0.8,
      );
      S.setXY(n, wide * (0.5 + u * 2), Math.sin((Math.min(1, u * 5) * Math.PI) / 2) * (1 - u) * 0.75);
    }
  };
  const F = campfire();
  from(F.x, landAt(F.x, F.z) + 0.8, F.z, 12, 0.5, 1);
  for (const building of state.buildings) {
    const p = buildingPlan(building.type, variantOf(building)),
      v = shownB.get(building);
    if (!building.done || !p || !p.smokeAt || !sees(building.cx, building.y + 3, building.cz, 6)) continue;
    const lit =
      building.type === 'hearth' ||
      (v && v.heat > 0.2) ||
      ((building.type === 'home' || building.type === 'house') &&
        state.folk.some((person) => person.inside === building));
    if (lit)
      from(
        building.cx + p.smokeAt[0],
        building.y + p.smokeAt[1],
        building.cz + p.smokeAt[2],
        16,
        building.type === 'kiln' ? 0.95 : 0.7,
        building.id,
      );
  }
  smokeGeo.setDrawRange(0, n);
  P.needsUpdate = S.needsUpdate = true;
  smokeMat.uniforms.z.value = zoom() * view.pixelRatio;
  const D = dustGeo.attributes.position,
    C = dustGeo.attributes.color;
  state.particles.forEach((p, i) => {
    if (i >= DUST) return;
    const y = Math.max(p.y, landAt(clamp(p.x, 1, MAP_WIDTH - 2), clamp(p.z, 1, MAP_DEPTH - 2)) + 0.03);
    D.setXYZ(i, p.x, p.t > 0.05 ? y : -99, p.z);
    _c.set(p.col);
    C.setXYZ(i, _c.r, _c.g, _c.b);
  });
  dustGeo.setDrawRange(0, Math.min(DUST, state.particles.length));
  D.needsUpdate = C.needsUpdate = true;
  dust.material.size = Math.max(2, 0.11 * zoom() * view.pixelRatio);
}
