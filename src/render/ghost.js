import * as THREE from 'three';
import { BUILDINGS } from '../data/buildings.js';
import { nearRiver } from '../world/grid.js';
import { buildingPlan } from './building-plans.js';
import { scene } from './scene.js';
import { detach } from './three-helpers.js';

let ghostMesh = null;
let ghostType = null;
const ghostMat = new THREE.MeshLambertMaterial({ color: '#efe0b4', transparent: true, opacity: 0.72 });

// A see-through model of the building about to be placed
export function syncGhost(tool, ghost) {
  const on = ghost && tool && BUILDINGS[tool];
  if (ghostType !== (on ? tool : null)) {
    if (ghostMesh) detach(ghostMesh);
    ghostMesh = null;
    ghostType = on ? tool : null;
    if (on) {
      ghostMesh = new THREE.Group();
      const p = buildingPlan(tool);
      for (const k in p.geo) {
        const m = new THREE.Mesh(p.geo[k], ghostMat);
        ghostMesh.add(m);
      }
      scene.add(ghostMesh);
    }
  }
  if (!on) return;
  ghostMat.color.set(ghost.error ? '#e0644a' : '#efe0b4');
  ghostMesh.position.set(ghost.x, ghost.y, ghost.r - BUILDINGS[tool].d / 2);
  if (tool === 'dock') ghostMesh.scale.x = nearRiver(ghost.c, ghost.r - 2) || 1;
}
