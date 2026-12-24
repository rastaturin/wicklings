import * as THREE from 'three';
import { campfire } from '../sim/needs.js';
import { state } from '../sim/state.js';
import { landAt } from '../world/grid.js';
import { HOLLOW } from '../world/shape.js';
import { planGeo } from './building-plans.js';
import { cam, sees, view } from './camera.js';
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
  for (const b of state.builds) {
    if (!b.done || !sees(b.cx, b.y, b.cz, 9)) continue;
    const p = planGeo[b.type];
    if (b.type === 'lamp' && sky.night > 0.05)
      L.push([b.cx + 0.5, b.y + 2.2, b.cz, sky.night * 26, '#ffb060']);
    const v = shownB.get(b);
    if (p && p.fireAt && v && v.heat > 0.05)
      L.push([
        b.cx + p.fireAt[0],
        b.y + p.fireAt[1] + 0.3,
        b.cz + p.fireAt[2] + 0.5,
        v.heat * (6 + sky.night * 12) * flick,
        '#ff7a2c',
      ]);
    if (b.type === 'hearth' && sky.night > 0.05)
      L.push([b.cx + 1, b.y + 1.6, b.z + 0.6, sky.night * 9, '#ffb060']);
    if (b.type === 'lantern' && state.won) L.push([b.cx, b.y + 9, b.cz + 1, 160, '#ffcf80']);
  }
  if (sky.night > 0.05)
    for (const f of state.folk)
      if (!f.inside && f.body && sees(f.x, f.y, f.z))
        L.push([
          f.body.x + Math.cos(f.body.yaw) * 0.3,
          f.body.y + 1,
          f.body.z - Math.sin(f.body.yaw) * 0.3,
          sky.night * 2.6,
          '#ffae5c',
        ]);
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
