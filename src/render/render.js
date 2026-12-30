import { campfire } from '../sim/needs.js';
import { everybody } from '../sim/guests.js';
import { state } from '../sim/state.js';
import { landAt } from '../world/grid.js';
import { AIR, rollFog } from './air.js';
import { sailBarge } from './barge.js';
import { bodies } from './bodies.js';
import { syncBuilds } from './building-sync.js';
import { _v, aimEye, sees } from './camera.js';
import { view } from './view.js';
import { camp, flames } from './campfire.js';
import { lightDay } from './daylight.js';
import { syncGhost } from './ghost.js';
import { goodSets } from './good-meshes.js';
import { heaps } from './heaps.js';
import { lightLamps } from './lamps.js';
import { syncLand } from './land-sync.js';
import { takePicture } from './lens.js';
import { drawSmoke } from './particles.js';
import { pose } from './people/pose.js';
import { embody, moveBody } from './people/walk.js';
import { camera, folkLayer } from './scene.js';
import { calm } from './screen.js';
import { dressTrees, thinOut } from './trees.js';

function watched() {
  // in the camera's own terms: people first, then the fronts of buildings
  const L = [],
    add1 = (x, y, z, r, k) => {
      if (!sees(x, y, z, 3)) return;
      _v.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
      L.push({ x: _v.x, y: _v.y, z: _v.z, r, k });
    };
  for (const person of state.folk) add1(person.x, person.y + 0.9, person.z, 0.25, 0.14);
  for (const building of state.buildings)
    if (building.type !== 'field' && building.type !== 'farm')
      add1(building.cx, building.y + 1, building.cz, 0.8, 0.4);
  return L;
}

export function render(dt, tool, ghost) {
  AIR.uTime.value = calm ? 0 : view.time;
  aimEye();
  rollFog();
  syncLand();
  lightDay();
  syncBuilds(dt);
  syncGhost(tool, ghost);
  heaps();
  thinOut(watched(), camera.matrixWorldInverse, dt);
  dressTrees(sees);
  const F = campfire();
  camp.position.set(F.x, landAt(F.x, F.z), F.z);
  flames.forEach((m, i) => {
    const a = i * 2.3;
    m.position.set(Math.cos(a) * 0.08 * (i ? 1 : 0), 0.42 - i * 0.035, Math.sin(a) * 0.08);
    m.scale.set(
      1 + Math.sin(view.time * 9 + i * 2) * 0.15,
      1 + Math.sin(view.time * 11 + i * 1.7) * 0.22 - i * 0.1,
      1,
    );
  });
  drawPeople(dt);
  for (const g in goodSets) goodSets[g].instanceMatrix.needsUpdate = true;
  sailBarge();
  lightLamps();
  drawSmoke();
  takePicture();
}

/** Gives newcomers a body, takes away those of people who are gone, and moves the rest */
function drawPeople(dt) {
  for (const person of everybody()) {
    if (bodies.has(person)) continue;
    const body = embody(person);
    bodies.set(person, body);
    folkLayer.add(body.g);
  }
  const drawn = new Set(everybody().map((person) => bodies.get(person).g));
  for (const group of folkLayer.children.slice()) if (!drawn.has(group)) folkLayer.remove(group);
  for (const person of everybody()) {
    const body = bodies.get(person),
      on = moveBody(person, body, dt) && sees(person.x, person.y, person.z, 3);
    body.g.visible = on;
    if (on) pose(person, body, dt, view.time);
  }
}
