import * as THREE from 'three';
import { BUILDINGS } from '../data/buildings.js';
import { state } from '../sim/state.js';
import { lerp } from '../util/math.js';
import { TALL } from './building-plans.js';
import { pegs, raise, scaffold } from './buildings.js';
import { sees } from './camera.js';
import { view } from './view.js';
import { growCrop } from './crops.js';
import { sky } from './daylight.js';
import { shownB } from './land-sync.js';
import { matOf } from './materials.js';
import { buildLayer } from './scene.js';
import { V3, detach } from './three-helpers.js';

export function syncBuilds(dt) {
  for (const [b, v] of shownB)
    if (!state.buildings.includes(b)) {
      detach(v.g);
      v.extra && detach(v.extra);
      shownB.delete(b);
    }
  for (const building of state.buildings) {
    let v = shownB.get(building);
    if (!v) {
      v = { g: raise(building), stage: -1 };
      shownB.set(building, v);
      buildLayer.add(v.g);
    }
    const see = sees(building.cx, building.y + 2, building.cz, 9);
    v.g.visible =
      see &&
      (building.done || building.progress > 0 || building.type === 'chest' || building.type === 'lantern');
    if (v.extra) v.extra.visible = see;
    const stage =
      building.done || building.type === 'chest' || building.type === 'lantern'
        ? 2
        : building.progress > 0
          ? 1
          : 0;
    if (stage !== v.stage) {
      v.stage = stage;
      if (v.extra) {
        detach(v.extra);
        v.extra = null;
      }
      if (stage === 0) v.extra = pegs(building);
      if (stage === 1 && building.type !== 'lamp' && building.type !== 'field' && building.type !== 'farm')
        v.extra = scaffold(building);
      if (v.extra) buildLayer.add(v.extra);
      for (const m of v.g.children)
        if (m.userData.k) {
          if (stage === 1) {
            const c = matOf(m.userData.k).clone();
            c.onBeforeCompile = matOf(m.userData.k).onBeforeCompile;
            c.customProgramCacheKey = matOf(m.userData.k).customProgramCacheKey;
            c.clippingPlanes = [(v.cut = v.cut || new THREE.Plane(new V3(0, -1, 0), 0))];
            c.clipShadows = true;
            c.side = THREE.DoubleSide;
            m.material = c;
          } else m.material = matOf(m.userData.k);
        }
      for (const k of ['flame', 'sails', 'bulb', 'panes']) if (building[k]) building[k].visible = stage === 2;
    }
    if (v.cut) v.cut.constant = building.y + 0.25 + building.progress * (TALL[building.type] + 0.3);
    if (!see) continue;
    const hot =
      building.type === 'forge' || building.type === 'kiln' || building.type === 'bake'
        ? building.busy > 0 || building.crafting
        : 0;
    v.heat = lerp(v.heat || 0, hot ? 1 : 0, Math.min(1, dt * 1.5));
    if (building.flame) {
      building.flame.material.opacity = v.heat * (0.8 + 0.2 * Math.sin(view.time * 13));
      building.flame.material.color.setRGB(1, 0.42 + 0.1 * Math.sin(view.time * 9), 0.12);
    }
    if (building.sails && building.done) building.sails.rotation.z -= dt * (building.busy > 0 ? 1.1 : 0.16);
    if (building.bulb)
      building.bulb.material.color.setRGB(
        ...(building.type === 'lantern'
          ? state.won
            ? [2.4, 1.9, 1.1]
            : [0.16, 0.15, 0.14]
          : [0.35 + sky.night * 2.1, 0.3 + sky.night * 1.3, 0.2 + sky.night * 0.5]),
      );
    if (building.panes) {
      const home = BUILDINGS[building.type].beds
        ? state.folk.some((person) => person.inside === building) || building.type === 'hearth'
        : building.busy > 0;
      building.panes.material.opacity = lerp(
        building.panes.material.opacity,
        sky.night * (home ? 0.95 : 0),
        0.1,
      );
    }
    if (building.type === 'field' || building.type === 'farm') growCrop(building, v);
  }
}
