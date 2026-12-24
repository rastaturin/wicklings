import * as THREE from 'three';
import { deck, ground, ladder, landAt, paved, topOf } from '../world/grid.js';
import { MAP_DEPTH, MAP_WIDTH, ix } from '../world/map.js';
import { STEEP } from '../world/paths.js';
import { OAK, OLD, PALE } from './building-parts.js';
import { Kit } from './kit.js';
import { rand, visualRandom } from './random.js';

/* ---------- bridges and ladders, laid from what the map says ---------- */
export function spans() {
  const k = new Kit();
  let any = false;
  visualRandom.seed = 11;
  for (let r = 3; r < MAP_DEPTH - 3; r++)
    for (let c = 3; c < MAP_WIDTH - 3; c++) {
      const i = ix(c, r);
      if (deck[i] === deck[i]) {
        any = true;
        const y = deck[i],
          on = (a, b) => {
            const j = ix(c + a, r + b);
            return (
              deck[j] === deck[j] || (Math.abs(ground[j] - y) < STEEP && (paved[j] || ground[j] > y - 0.5))
            );
          },
          D = (a, b) => {
            const j = ix(c + a, r + b);
            return deck[j] === deck[j];
          },
          ew = (D(1, 0) ? 2 : on(1, 0) ? 1 : 0) + (D(-1, 0) ? 2 : on(-1, 0) ? 1 : 0),
          ns = (D(0, 1) ? 2 : on(0, 1) ? 1 : 0) + (D(0, -1) ? 2 : on(0, -1) ? 1 : 0),
          turn = ew < ns ? 1 : 0,
          dy = turn ? 0 : 0;
        k.push(c + 0.5, y, r + 0.5, turn ? Math.PI / 2 : 0);
        for (let j = 0; j < 4; j++)
          k.box(
            'wood',
            rand() > 0.5 ? PALE : OAK,
            -0.375 + j * 0.25,
            -0.05 + rand(0.015),
            rand(-0.05, 0.05),
            0.225,
            0.08,
            1.62,
          );
        for (const s of [1, -1]) k.beam(OLD, [-0.52, -0.16, s * 0.55], [0.52, -0.16, s * 0.55], 0.14);
        for (const s of [1, -1]) {
          const [a, b] = turn ? [s, 0] : [0, s];
          if (D(a, b)) continue;
          k.beam(OAK, [0, -0.2, s * 0.78], [0, 0.92, s * 0.78], 0.09);
          k.beam(PALE, [-0.5, 0.85, s * 0.78], [0.5, 0.85, s * 0.78], 0.07);
          k.beam(PALE, [-0.5, 0.48, s * 0.78], [0.5, 0.48, s * 0.78], 0.05);
          if ((c + r) % 3 === 0) {
            const g = Math.min(y - 0.5, landAt(c + 0.5, r + 0.5)) - y - 0.5;
            k.beam(OLD, [0, -0.1, s * 0.6], [0, g, s * 0.85], 0.17);
            if (s > 0) {
              k.beam(OLD, [0, -0.7, -0.65], [0, Math.max(g + 0.4, -2.6), 0.75], 0.1);
              k.beam(OLD, [0, -0.7, 0.65], [0, Math.max(g + 0.4, -2.6), -0.75], 0.1);
            }
          }
        }
        k.pop();
      }
      if (ladder[i])
        for (const [a, b] of [
          [1, 0],
          [0, 1],
        ]) {
          const j = ix(c + a, r + b),
            d = topOf(j) - topOf(i);
          if (!ladder[j] || Math.abs(d) <= STEEP) continue;
          any = true;
          const up = d > 0 ? 1 : -1,
            y0 = Math.min(topOf(i), topOf(j)),
            h = Math.abs(d),
            n = Math.ceil(h / 0.32);
          k.push(
            c + 0.5 + a * (0.5 - up * 0.22),
            y0,
            r + 0.5 + b * (0.5 - up * 0.22),
            Math.atan2(a * up, b * up),
          );
          for (const s of [1, -1]) k.beam(OAK, [s * 0.3, -0.1, -0.12], [s * 0.3, h + 0.9, 0.12], 0.085);
          for (let q = 1; q <= n; q++)
            k.rod(
              'wood',
              PALE,
              [-0.32, (q * h) / n - 0.1, -0.12 + (0.24 * q) / n],
              [0.32, (q * h) / n - 0.1, -0.12 + (0.24 * q) / n],
              0.03,
              0.03,
              5,
            );
          k.pop();
        }
    }
  return any ? k.group() : new THREE.Group();
}
