import * as THREE from 'three';
import { BUILDINGS } from '../data/buildings.js';
import { state } from '../sim/state.js';
import { lerp } from '../util/math.js';
import { TALL } from './building-plans.js';
import { pegs, raise, scaffold } from './buildings.js';
import { sees, view } from './camera.js';
import { growCrop } from './crops.js';
import { sky } from './daylight.js';
import { shownB } from './land-sync.js';
import { matOf } from './materials.js';
import { buildLayer } from './scene.js';
import { V3, detach } from './three-helpers.js';

const frameMats = new Map();

export function syncBuilds(dt) {
  for (const [b, v] of shownB)
    if (!state.builds.includes(b)) {
      detach(v.g);
      v.extra && detach(v.extra);
      shownB.delete(b);
    }
  for (const b of state.builds) {
    let v = shownB.get(b);
    if (!v) {
      v = { g: raise(b), stage: -1 };
      shownB.set(b, v);
      buildLayer.add(v.g);
    }
    const see = sees(b.cx, b.y + 2, b.cz, 9);
    v.g.visible = see && (b.done || b.prog > 0 || b.type === 'chest' || b.type === 'lantern');
    if (v.extra) v.extra.visible = see;
    const stage = b.done || b.type === 'chest' || b.type === 'lantern' ? 2 : b.prog > 0 ? 1 : 0;
    if (stage !== v.stage) {
      v.stage = stage;
      if (v.extra) {
        detach(v.extra);
        v.extra = null;
      }
      if (stage === 0) v.extra = pegs(b);
      if (stage === 1 && b.type !== 'lamp' && b.type !== 'field' && b.type !== 'farm') v.extra = scaffold(b);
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
      for (const k of ['flame', 'sails', 'bulb', 'panes']) if (b[k]) b[k].visible = stage === 2;
    }
    if (v.cut) v.cut.constant = b.y + 0.25 + b.prog * (TALL[b.type] + 0.3);
    if (!see) continue;
    const hot = b.type === 'forge' || b.type === 'kiln' || b.type === 'bake' ? b.busy > 0 || b.crafting : 0;
    v.heat = lerp(v.heat || 0, hot ? 1 : 0, Math.min(1, dt * 1.5));
    if (b.flame) {
      b.flame.material.opacity = v.heat * (0.8 + 0.2 * Math.sin(view.time * 13));
      b.flame.material.color.setRGB(1, 0.42 + 0.1 * Math.sin(view.time * 9), 0.12);
    }
    if (b.sails && b.done) b.sails.rotation.z -= dt * (b.busy > 0 ? 1.1 : 0.16);
    if (b.bulb)
      b.bulb.material.color.setRGB(
        ...(b.type === 'lantern'
          ? state.won
            ? [2.4, 1.9, 1.1]
            : [0.16, 0.15, 0.14]
          : [0.35 + sky.night * 2.1, 0.3 + sky.night * 1.3, 0.2 + sky.night * 0.5]),
      );
    if (b.panes) {
      const home = BUILDINGS[b.type].beds
        ? state.folk.some((f) => f.inside === b) || b.type === 'hearth'
        : b.busy > 0;
      b.panes.material.opacity = lerp(b.panes.material.opacity, sky.night * (home ? 0.95 : 0), 0.1);
    }
    if (b.type === 'field' || b.type === 'farm') growCrop(b, v);
  }
}
