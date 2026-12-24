import { openAir } from '../data/buildings.js';
import { state } from '../sim/state.js';
import { landAt } from '../world/grid.js';
import { sees } from './camera.js';
import { goodSets, showGood } from './good-meshes.js';

export function heaps() {
  // what lies about in store, stacked where people can reach it
  for (const g in goodSets) goodSets[g].count = 0;
  for (const b of state.builds) {
    if (!sees(b.cx, b.y, b.cz, 6)) continue;
    let slot = 0;
    const big = b.type === 'hearth';
    for (const g in b.stock) {
      const n = Math.floor(b.stock[g]);
      if (n <= 0 || (b.type === 'lantern' && b.done)) continue;
      const s = slot++;
      let x, z;
      if (big) {
        if (s > 15) break;
        x = b.cx + 3.6 + (s % 3) * 0.95 - (s > 8 ? 0 : 0);
        z = b.cz + 2.4 - Math.floor(s / 3) * 0.95;
      } else if (b.type === 'pile') {
        x = b.cx + ((s % 2) - 0.5) * 0.6;
        z = b.cz + (s >> 1) * 0.5 - 0.2;
      } else if (openAir[b.type]) {
        x = b.cx + b.w / 2 - 0.7 - (s % 4) * 0.8;
        z = b.z + 0.2 + (s >> 2) * 0.6;
      } else {
        x = b.cx - b.w / 2 + 0.5 + (s % 5) * 0.8;
        z = b.z + 0.1 + (s >> 2) * 0.55;
        if (Math.abs(x - b.cx) < 0.7) x += 1.4;
      }
      const per = big ? 9 : 5,
        long = g === 'log' || g === 'plank' || g === 'ladder',
        show1 = Math.min(per, big ? Math.ceil(n / 3) : n);
      for (let i = 0; i < show1; i++) {
        const row = long ? (i < 3 ? i : i < 5 ? i - 2.5 : i - 5 + 0.5) : i % 3,
          up = long ? (i < 3 ? 0 : i < 5 ? 1 : 2) : (i / 3) | 0,
          h = { log: 0.19, plank: 0.11, ladder: 0.1 }[g] || 0.24,
          px = x + (long ? 0 : (row - 1) * 0.27),
          pz = z + (long ? (row - 1) * 0.22 : (i % 2) * 0.1);
        showGood(g, px, landAt(px, pz) + up * h, pz, long ? 0 : i * 1.7, 0.9);
      }
    }
  }
}
