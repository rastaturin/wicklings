import { clamp } from '../util/math.js';
import { reshaped, terrain } from '../world/grid.js';
import { MAP_DEPTH, MAP_WIDTH } from '../world/map.js';
import { growCrystals } from './crystals.js';
import { fillRiver } from './water.js';
import { spans } from './bridges.js';
import { layFootings } from './footings.js';
import { view } from './view.js';
import { CH, CX, chunks, shapeChunk } from './ground.js';
import { sowHerbs } from './plants.js';
import { scene } from './scene.js';
import { detach } from './three-helpers.js';

/* ---------- keeping the drawing in step with the village ---------- */
let shapedAt = -1;
let spanMesh = null;
let herbAt = -9;
export const shownB = new Map();

let laidAt = -1;

export function syncLand() {
  if (laidAt !== terrain.laid) {
    laidAt = terrain.laid;
    fillRiver();
    growCrystals();
  }
  const relaid = shapedAt === terrain.shaped ? [] : layFootings();
  if (reshaped.length || relaid.length) {
    const hit = new Set();
    for (const i of [...reshaped, ...relaid]) {
      const c = i % MAP_WIDTH,
        r = (i - c) / MAP_WIDTH;
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          const x = Math.floor(clamp(c + a, 0, MAP_WIDTH - 1) / CH),
            z = Math.floor(clamp(r + b, 0, MAP_DEPTH - 1) / CH);
          hit.add(z * CX + x);
        }
    }
    reshaped.length = 0;
    hit.forEach((k) => shapeChunk(chunks[k]));
    herbAt = Math.min(herbAt, view.time - 5);
    if (herbAt < 0) herbAt = -9;
  }
  if (shapedAt !== terrain.shaped) {
    shapedAt = terrain.shaped;
    if (spanMesh) {
      detach(spanMesh);
      spanMesh.children.forEach((m) => m.geometry.dispose());
    }
    spanMesh = spans();
    scene.add(spanMesh);
    herbAt = -9;
  }
  if (view.time - herbAt > 8 && shapedHerb !== terrain.version) {
    herbAt = view.time;
    shapedHerb = terrain.version;
    sowHerbs();
  }
}

let shapedHerb = -1;
