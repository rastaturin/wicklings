import * as THREE from 'three';
import { hash } from '../util/math.js';
import { landAt0 } from '../world/grid.js';
import { HOLLOW } from '../world/shape.js';
import { crystal } from './good-shapes.js';
import { Kit } from './kit.js';

export const crystals = new THREE.Group();

/** Lets the crystals grow in the hollow of this valley */
export function growCrystals() {
  for (const old of crystals.children.slice()) old.removeFromParent();
  const k = new Kit();
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4,
      d = 2.5 + (i % 5) * 1.15,
      c = HOLLOW.c + Math.cos(a) * d,
      r = HOLLOW.r + Math.sin(a) * d;
    k.push(c, landAt0(c, r) - 0.05, r, i);
    crystal(k, 0.9 + hash(i) * 1.5);
    k.pop();
  }
  crystals.add(k.group());
}
