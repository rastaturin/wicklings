import * as THREE from 'three';
import { campfire } from '../sim/needs.js';
import { state } from '../sim/state.js';
import { landAt } from '../world/grid.js';
import { HOLLOW } from '../world/shape.js';
import { bodies } from './bodies.js';
import { buildingPlan, variantOf } from './building-plans.js';
import { sees } from './camera.js';
import { cam, view } from './view.js';
import { sky } from './daylight.js';
import { shownB } from './land-sync.js';
import { scene } from './scene.js';
import { small } from './screen.js';

const lamps = Array.from({ length: small ? 4 : 6 }, () => {
  const l = new THREE.PointLight('#ff9d4a', 0, 11, 1.6);
  scene.add(l);
  return l;
});

export function lightLamps() {
  // the few real lights go to whatever burns nearest the middle of the view
  const L = [],
    F = campfire(),
    flick = 1 + Math.sin(view.time * 11) * 0.08 + Math.sin(view.time * 17.3) * 0.06;
  L.push([F.x, landAt(F.x, F.z) + 0.9, F.z, (4 + sky.night * 22) * flick, '#ff8a3c']);
  for (const building of state.buildings) {
    if (!building.done || !sees(building.cx, building.y, building.cz, 9)) continue;
    const p = buildingPlan(building.type, variantOf(building));
    if (building.type === 'lamp' && sky.night > 0.05)
      L.push([building.cx + 0.5, building.y + 2.2, building.cz, sky.night * 26, '#ffb060']);
    const v = shownB.get(building);
    if (p && p.fireAt && v && v.heat > 0.05)
      L.push([
        building.cx + p.fireAt[0],
        building.y + p.fireAt[1] + 0.3,
        building.cz + p.fireAt[2] + 0.5,
        v.heat * (6 + sky.night * 12) * flick,
        '#ff7a2c',
      ]);
    if (building.type === 'hearth' && sky.night > 0.05)
      L.push([building.cx + 1, building.y + 1.6, building.z + 0.6, sky.night * 9, '#ffb060']);
    if (building.type === 'lantern' && state.won)
      L.push([building.cx, building.y + 9, building.cz + 1, 160, '#ffcf80']);
  }
  if (sky.night > 0.05)
    for (const person of state.folk) {
      const body = bodies.get(person);
      if (!person.inside && body && sees(person.x, person.y, person.z))
        L.push([
          body.x + Math.cos(body.yaw) * 0.3,
          body.y + 1,
          body.z - Math.sin(body.yaw) * 0.3,
          sky.night * 2.6,
          '#ffae5c',
        ]);
    }
  if (sees(HOLLOW.c, 5, HOLLOW.r, 9)) L.push([HOLLOW.c, 6.5, HOLLOW.r, 6 + sky.night * 26, '#62d6c4']);
  L.sort(
    (a, b) =>
      Math.hypot(a[0] - cam.x, a[2] - cam.z) -
      a[3] * 0.2 -
      Math.hypot(b[0] - cam.x, b[2] - cam.z) +
      b[3] * 0.2,
  );
  lamps.forEach((l, i) => {
    const q = L[i];
    if (!q) {
      l.intensity = 0;
      return;
    }
    l.position.set(q[0], q[1], q[2]);
    l.intensity = q[3];
    l.color.set(q[4]);
    l.distance = q[3] > 100 ? 40 : 12;
  });
}
