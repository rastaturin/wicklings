import { openAir } from '../data/buildings.js';
import { state } from '../sim/state.js';
import { landAt } from '../world/grid.js';
import { sees } from './camera.js';
import { goodSets, showGood } from './good-meshes.js';

export function heaps() {
  // what lies about in store, stacked where people can reach it
  for (const g in goodSets) goodSets[g].count = 0;
  for (const building of state.buildings) {
    if (!sees(building.cx, building.y, building.cz, 6)) continue;
    let slot = 0;
    const big = building.type === 'hearth';
    for (const good in building.stock) {
      const n = Math.floor(building.stock[good]);
      if (n <= 0 || (building.type === 'lantern' && building.done)) continue;
      const s = slot++;
      let x, z;
      if (big) {
        if (s > 15) break;
        x = building.cx + 3.6 + (s % 3) * 0.95 - (s > 8 ? 0 : 0);
        z = building.cz + 2.4 - Math.floor(s / 3) * 0.95;
      } else if (building.type === 'pile') {
        x = building.cx + ((s % 2) - 0.5) * 0.6;
        z = building.cz + (s >> 1) * 0.5 - 0.2;
      } else if (openAir[building.type]) {
        x = building.cx + building.w / 2 - 0.7 - (s % 4) * 0.8;
        z = building.z + 0.2 + (s >> 2) * 0.6;
      } else {
        x = building.cx - building.w / 2 + 0.5 + (s % 5) * 0.8;
        z = building.z + 0.1 + (s >> 2) * 0.55;
        if (Math.abs(x - building.cx) < 0.7) x += 1.4;
      }
      const per = big ? 9 : 5,
        long = good === 'log' || good === 'plank' || good === 'ladder',
        show1 = Math.min(per, big ? Math.ceil(n / 3) : n);
      for (let i = 0; i < show1; i++) {
        const row = long ? (i < 3 ? i : i < 5 ? i - 2.5 : i - 5 + 0.5) : i % 3,
          up = long ? (i < 3 ? 0 : i < 5 ? 1 : 2) : (i / 3) | 0,
          h = { log: 0.19, plank: 0.11, ladder: 0.1 }[good] || 0.24,
          px = x + (long ? 0 : (row - 1) * 0.27),
          pz = z + (long ? (row - 1) * 0.22 : (i % 2) * 0.1);
        showGood(good, px, landAt(px, pz) + up * h, pz, long ? 0 : i * 1.7, 0.9);
      }
    }
  }
}
