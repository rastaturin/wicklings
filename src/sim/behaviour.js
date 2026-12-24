import { DAY } from '../data/balance.js';
import { BUILDINGS } from '../data/buildings.js';
import { MATERIALS } from '../data/materials.js';
import { clamp } from '../util/math.js';
import { canStand } from '../world/grid.js';
import { nearestStandable } from '../world/paths.js';
import { applyCell, cellsToCut } from '../world/trail-plan.js';
import { dropGood } from './buildings.js';
import { startCraft } from './crafting.js';
import { effectRandom, puff } from './effects.js';
import { emit } from './events.js';
import { learn, pace, rank } from './folk.js';
import { distance } from './geometry.js';
import { carrying } from './hauling.js';
import { findLabour } from './labour.js';
import { faceToward, moveAlong, stepToward } from './movement.js';
import { meetNeeds, restByFire } from './needs.js';
import { deepenQuarry } from './quarry.js';
import { hearth, state } from './state.js';
import { add, recordFlow } from './stock.js';
import { dropTask } from './tasks.js';
import { tierOf, wearPick } from './tools.js';
import { clearTreesNear, refund, tierNeed, trailLacks, trailTip } from './trails.js';
import { workAt } from './work.js';

/**
 * @param {Folk} f
 */
function chooseTask(f) {
  if (state.won && state.age - state.won < 14) {
    f.task = { idle: true, refs: [], says: 'Celebrating', steps: [{ work: 1.5, act: 'cheer' }] };
    return;
  }
  if (meetNeeds(f)) return;
  if (f.job && workAt(f, f.job)) return;
  if (f.role !== 'carrier' && (findLabour(f) || startCraft(f))) return;
  if (f.role !== 'builder' && carrying(f)) return;
  restByFire(f);
}

// Which way somebody turns to work at each building
/** @type {Record<string, number>} */
const FACE = { hearth: 1.57, bench: 1.57, kiln: 1.57, forge: 1.57, saw: 1.57, bake: 1.57, mill: 1.57 };

/**
 * @param {Folk} f
 * @param {number} dt
 */
export function updateFolk(f, dt) {
  f.food = Math.max(0, f.food - dt / DAY);
  if (!f.inside) f.rest = Math.max(0, f.rest - dt / (DAY * 1.15));
  f.moving = 0;
  f.love = Math.max(0, f.love - dt);
  if (!f.next && !canStand(f.c, f.r)) {
    const q = nearestStandable(f.x, f.z, 9) || hearth();
    f.next = { c: q.c, r: q.r };
    f.p = 0;
  } // something now stands here: step aside
  const t = f.task;
  if (!t) {
    if (f.next) return moveAlong(f, dt);
    f.wait -= dt;
    if (f.wait <= 0) {
      f.wait = 0.3;
      chooseTask(f);
    } else f.act = null;
    return;
  }
  if (t.refs.some((b) => b.gone)) return dropTask(f);
  const st = t.steps[0],
    end = () => {
      t.steps.shift();
      if (!t.steps.length) {
        f.task = null;
        f.wait = 0;
      }
    };
  f.act = null;
  if (!st) {
    f.task = null;
    return;
  }
  if (f.next && !st.go) return moveAlong(f, dt);
  if (st.go) {
    const ok = stepToward(f, dt);
    if (ok) end();
    else if (ok === null) {
      dropTask(f);
      f.wait = 1;
    }
  } else if (st.do) {
    st.do();
    end();
  } else if (st.work) {
    const b = t.refs[0];
    if (st.at) faceToward(f, st.at.x, st.at.z);
    else if (!st.t && b && 'type' in b && FACE[b.type]) f.turn = FACE[b.type];
    else if (!st.t && st.act === 'dig') f.turn = effectRandom() * 6.28;
    st.t = (st.t || 0) + dt * (st.trade ? pace(f) * (1 + rank(f, st.trade) * 0.12) : 1);
    f.act = st.act;
    st.tick && st.tick(clamp(st.t / st.work, 0, 1));
    if (st.t >= st.work) {
      if (st.trade) learn(f, st.trade, 1);
      end();
    }
  } else if (st.site) {
    const b = st.site;
    if (b.done) {
      b.crew--;
      f.task = null;
      return;
    }
    faceToward(f, b.cx, b.cz);
    f.act = 'hammer';
    b.prog +=
      (dt / (b.type === 'lamp' ? 3 : 11)) *
      pace(f) *
      (1 + rank(f, 'building') * 0.12) *
      (f.hammer > 0 ? 1.5 : 1);
    if (effectRandom() < dt * 2)
      puff(b.cx + (effectRandom() - 0.5) * b.w, b.y + 0.4, b.z - 0.6, 1, '#b9a58a');
    if (b.prog >= 1) {
      b.prog = 1;
      b.done = true;
      f.hammer--;
      learn(f, 'building', 3);
      for (const r in b.need) recordFlow(r, -b.need[r]);
      b.stock = {};
      b.rsv = {};
      b.inc = {};
      puff(b.cx, b.y + 1, b.cz, 20, '#b9a58a', b.w);
      if (b.type === 'mine') deepenQuarry(b);
      if (b.type === 'lantern') {
        state.won = state.age;
        emit('win');
      } else {
        emit('say', BUILDINGS[b.type].name + ' is ready');
        emit('sound', 'done');
      }
    }
  } else if (st.trail) {
    const T = st.trail,
      quit = () => {
        T.crew--;
        f.task = null;
      };
    if (T.i >= T.cells.length || trailLacks(T, f) || tierNeed(T) > tierOf(f)) return quit();
    const p = trailTip(T);
    if (distance(f, p) > 1.6) {
      t.steps.unshift({ go: { c: p.c, r: p.r } });
      return;
    }
    const cell = T.cells[T.i],
      cut = cellsToCut(cell),
      much = cut.reduce((s, q) => s + q[1], 0),
      hard = tierNeed(T),
      dig = much > 0.3;
    faceToward(f, cell[0] + 0.5, cell[1] + 0.5);
    f.act = dig ? 'dig' : 'hammer';
    T.t += dt * pace(f) * (1 + rank(f, dig ? 'mining' : 'building') * 0.12);
    if (
      T.t >
      (dig
        ? 0.5 + much * (0.1 + hard * 0.06) * (1 - tierOf(f) * 0.15)
        : cell[3] === 'plank'
          ? 0.8
          : cell[3] === 'rung'
            ? 1.2 + cell[4] * 0.5
            : 0.45)
    ) {
      T.t = 0;
      const from = trailTip(T);
      if (cell[3] === 'plank') {
        T.laid++;
        const u = Math.ceil(T.laid / 1.5);
        if (u > T.used) {
          recordFlow('plank', T.used - u);
          T.used = u;
        }
      }
      if (cell[3] === 'rung') {
        T.usedL += cell[4];
        recordFlow('ladder', -cell[4]);
      }
      const got = applyCell(cell, from);
      for (const m in got) {
        const M = MATERIALS[+m];
        if (M.gives && M.per) {
          add(T.dust, m, got[m]);
          while (T.dust[m] >= M.per) {
            T.dust[m] -= M.per;
            dropGood(T.from.c, T.from.r, M.gives, 1);
          }
        }
      }
      if (hard) wearPick(f, Math.ceil(much));
      learn(f, dig ? 'mining' : 'building', 0.3);
      T.i++;
      clearTreesNear(cell);
      puff(cell[0] + 0.5, cell[2] + 0.4, cell[1] + 0.5, 4, hard ? '#8f8a84' : dig ? '#7d5f45' : '#c2a06d');
      emit('sound', 'tap');
      if (T.i >= T.cells.length) {
        state.trails = state.trails.filter((x) => x !== T);
        refund(T);
        emit('say', 'Trail finished');
        emit('sound', 'done');
      }
    }
  }
}
