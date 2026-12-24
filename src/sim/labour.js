import { BUILDINGS, openAir } from '../data/buildings.js';
import { canStand } from '../world/grid.js';
import { isSupplied } from './buildings.js';
import { puff } from './effects.js';
import { emit } from './events.js';
import { canReach } from './geometry.js';
import { hearth, state } from './state.js';
import { add, available } from './stock.js';
import { fetchPick, takeGear, tierOf } from './tools.js';
import { tierNeed, trailLacks, trailTip } from './trails.js';

/**
 * @param {Folk} f
 * @returns {boolean}
 */
export function findLabour(f) {
  for (const b of state.builds)
    if (b.type === 'chest' && !b.done && !b.crew && canReach(f, b)) {
      b.crew = 1;
      f.task = {
        refs: [b],
        says: 'Opening a buried chest!',
        undo() {
          b.crew = 0;
        },
        steps: [
          { go: b },
          { work: 2.5, act: 'hammer' },
          {
            do() {
              const h = hearth().stock;
              add(h, 'iron', 2);
              add(h, 'glass', 2);
              add(h, 'bread', 6);
              state.coins += 20;
              puff(b.x, b.y + 0.6, b.z, 24, '#d9b45a');
              emit('say', 'The buried chest held 2 iron, 2 glass, 6 loaves and 20 coins');
              emit('sound', 'win');
              state.builds = state.builds.filter((x) => x !== b);
            },
          },
        ],
      };
      return true;
    }
  for (const t of state.trails)
    if (t.crew < 2 && !trailLacks(t, f) && canReach(f, trailTip(t))) {
      if (tierNeed(t) > tierOf(f)) {
        t.crew++;
        if (
          fetchPick(f, tierNeed(t), () => {
            t.crew--;
          })
        )
          return true;
        t.crew--;
        continue;
      }
      t.crew++;
      f.task = {
        refs: [t],
        says: 'Making a trail',
        undo() {
          t.crew--;
        },
        steps: [{ trail: t }],
      };
      return true;
    }
  for (const b of state.builds)
    if (!b.done && b.type !== 'chest' && b.crew < 2 && isSupplied(b) && canReach(f, b)) {
      if (f.hammer <= 0 && available(hearth(), 'hammer') > 0 && takeGear(f, 'hammer', 8)) return true;
      b.crew++;
      f.task = {
        refs: [b],
        says: 'Building the ' + BUILDINGS[b.type].name.toLowerCase(),
        undo() {
          b.crew--;
        },
        steps: [{ go: siteOf(b, f) }, { site: b }],
      };
      return true;
    }
  return false;
}

/**
 * @param {Building} b
 * @param {Folk} f
 * @returns {Cell}
 */
function siteOf(b, f) {
  const w = (b.w >> 1) + 1,
    o = [
      { c: b.c - w, r: b.r - 1 },
      { c: b.c + w, r: b.r - 2 },
      { c: b.c + 1, r: b.r },
      { c: b.c - 1, r: b.r },
    ].filter((q) => canStand(q.c, q.r) && canReach(f, q));
  return !openAir[b.type] && o.length ? o[(b.crew + b.id) % o.length] : b;
}
