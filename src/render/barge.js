import { BARGE_EVERY, BARGE_STAY } from '../data/balance.js';
import { state } from '../sim/state.js';
import { clamp, ease, lerp } from '../util/math.js';
import { nearRiver } from '../world/grid.js';
import { river } from '../world/shape.js';
import { OAK, OLD, PALE } from './building-parts.js';
import { view } from './camera.js';
import { GOOD_SHAPES } from './good-shapes.js';
import { Kit } from './kit.js';
import { V3 } from './three-helpers.js';

/* ---------- the river barge ---------- */
export const bargeMesh = (() => {
  const k = new Kit();
  const st = [
    [-3.4, 0.5, 1.05],
    [-2.7, 1.05, 0.8],
    [-1, 1.25, 0.66],
    [1, 1.25, 0.66],
    [2.6, 0.95, 0.8],
    [3.6, 0.12, 1.25],
  ];
  for (let i = 0; i < st.length - 1; i++) {
    const [z0, w0, h0] = st[i],
      [z1, w1, h1] = st[i + 1];
    for (const s of [1, -1])
      for (let j = 0; j < 4; j++) {
        const t = j / 4,
          q = 0.55 + t * 0.45,
          y0 = -0.3 + (h0 + 0.3) * (t + 0.12),
          y1 = -0.3 + (h1 + 0.3) * (t + 0.12);
        const a = new V3(s * w0 * q, y0, z0),
          b = new V3(s * w1 * q, y1, z1),
          d = b.clone().sub(a);
        k.box(
          'wood',
          j === 3 ? PALE : OAK,
          (a.x + b.x) / 2,
          (y0 + y1) / 2,
          (z0 + z1) / 2,
          0.09,
          0.32,
          d.length() + 0.05,
          Math.atan2(d.x, d.z),
          -Math.asin(d.y / d.length()),
        );
      }
  }
  k.box('wood', OLD, 0, 0.12, 0, 2, 0.08, 5.6);
  k.beam(OAK, [0, 0, 0.5], [0, 5, 0.5], 0.16);
  k.beam(OAK, [-1.6, 4.4, 0.5], [1.6, 4.4, 0.5], 0.1);
  for (let i = 0; i < 6; i++)
    k.box(
      'plaster',
      i % 2 ? '#c9b48c' : '#d8c6a0',
      0,
      4.15 - i * 0.5,
      0.62 + Math.sin((i / 5) * 3.1) * 0.35,
      2.9,
      0.52,
      0.04,
      0,
      (i - 2.5) * -0.18,
    );
  k.push(0.4, 0.16, -1.4);
  GOOD_SHAPES.brick(k);
  k.pop();
  k.push(-0.4, 0.16, -1.6);
  GOOD_SHAPES.grain(k);
  k.pop();
  k.box('wood', PALE, 0.5, 0.45, -0.6, 0.7, 0.55, 0.6, 0.3);
  k.box('wood', OAK, -0.5, 0.4, -0.7, 0.6, 0.45, 0.6, -0.2);
  k.rod('wood', PALE, [0, 0.9, -3.2], [0.5, 0.3, -4.4], 0.04);
  return k.group();
})();

export function sailBarge() {
  const building = state.buildings.find((building) => building.type === 'dock' && building.done);
  let away = 1;
  if (building) {
    if (state.boat.on > 0) away = 0;
    else if (state.boat.t < 14) away = ease(state.boat.t / 14);
    else if (state.boat.t > BARGE_EVERY - BARGE_STAY - 16 && state.boat.note)
      away = ease(clamp((BARGE_EVERY - BARGE_STAY - state.boat.t) / 16, 0, 1));
  }
  bargeMesh.visible = !!building && away < 1;
  if (!bargeMesh.visible) return;
  const z0 = building.bargeZ || (building.bargeZ = building.cz),
    z = lerp(z0, 118, away),
    side = nearRiver(building.c, building.r - 2),
    x = lerp(river(z), lerp(building.cx + side * 5, river(z0), 0.25), 1 - away);
  bargeMesh.position.set(x, 0.02 + Math.sin(view.time * 1.2) * 0.04, z);
  const k = river(z + 1) - river(z - 1);
  bargeMesh.rotation.set(
    Math.sin(view.time * 0.9) * 0.012,
    Math.atan2(k, 2) + (state.boat.t < 14 || state.boat.on > 0 ? Math.PI : 0),
    Math.sin(view.time * 1.1) * 0.025,
    'YXZ',
  );
}
