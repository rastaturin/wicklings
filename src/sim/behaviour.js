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
 * @param {Folk} person
 */
function chooseTask(person) {
  if (state.won && state.age - state.won < 14) {
    person.task = { idle: true, refs: [], says: 'Celebrating', steps: [{ work: 1.5, act: 'cheer' }] };
    return;
  }
  if (meetNeeds(person)) return;
  if (person.job && workAt(person, person.job)) return;
  if (person.role !== 'carrier' && (findLabour(person) || startCraft(person))) return;
  if (person.role !== 'builder' && carrying(person)) return;
  restByFire(person);
}

// Which way somebody turns to work at each building
/** @type {Record<string, number>} */
const FACE = { hearth: 1.57, bench: 1.57, kiln: 1.57, forge: 1.57, saw: 1.57, bake: 1.57, mill: 1.57 };

/**
 * @param {Folk} person
 * @param {number} dt
 */
export function updateFolk(person, dt) {
  person.food = Math.max(0, person.food - dt / DAY);
  if (!person.inside) person.rest = Math.max(0, person.rest - dt / (DAY * 1.15));
  person.moving = 0;
  person.love = Math.max(0, person.love - dt);
  if (!person.next && !canStand(person.c, person.r)) {
    const q = nearestStandable(person.x, person.z, 9) || hearth();
    person.next = { c: q.c, r: q.r };
    person.stepProgress = 0;
  } // something now stands here: step aside
  const task = person.task;
  if (!task) {
    if (person.next) return moveAlong(person, dt);
    person.wait -= dt;
    if (person.wait <= 0) {
      person.wait = 0.3;
      chooseTask(person);
    } else person.act = null;
    return;
  }
  if (task.refs.some((site) => site.gone)) return dropTask(person);
  const step = task.steps[0],
    end = () => {
      task.steps.shift();
      if (!task.steps.length) {
        person.task = null;
        person.wait = 0;
      }
    };
  person.act = null;
  if (!step) {
    person.task = null;
    return;
  }
  if (person.next && !step.go) return moveAlong(person, dt);
  if (step.go) {
    const ok = stepToward(person, dt);
    if (ok) end();
    else if (ok === null) {
      dropTask(person);
      person.wait = 1;
    }
  } else if (step.do) {
    step.do();
    end();
  } else if (step.work) {
    const site = task.refs[0];
    if (step.at) faceToward(person, step.at.x, step.at.z);
    else if (!step.t && site && 'type' in site && FACE[site.type]) person.turn = FACE[site.type];
    else if (!step.t && step.act === 'dig') person.turn = effectRandom() * 6.28;
    step.t = (step.t || 0) + dt * (step.trade ? pace(person) * (1 + rank(person, step.trade) * 0.12) : 1);
    person.act = step.act;
    step.tick && step.tick(clamp(step.t / step.work, 0, 1));
    if (step.t >= step.work) {
      if (step.trade) learn(person, step.trade, 1);
      end();
    }
  } else if (step.site) {
    const building = step.site;
    if (building.done) {
      building.crew--;
      person.task = null;
      return;
    }
    faceToward(person, building.cx, building.cz);
    person.act = 'hammer';
    building.progress +=
      (dt / (building.type === 'lamp' ? 3 : 11)) *
      pace(person) *
      (1 + rank(person, 'building') * 0.12) *
      (person.hammer > 0 ? 1.5 : 1);
    if (effectRandom() < dt * 2)
      puff(
        building.cx + (effectRandom() - 0.5) * building.w,
        building.y + 0.4,
        building.z - 0.6,
        1,
        '#b9a58a',
      );
    if (building.progress >= 1) {
      building.progress = 1;
      building.done = true;
      person.hammer--;
      learn(person, 'building', 3);
      for (const good in building.need) recordFlow(good, -building.need[good]);
      building.stock = {};
      building.reserved = {};
      building.incoming = {};
      puff(building.cx, building.y + 1, building.cz, 20, '#b9a58a', building.w);
      if (building.type === 'mine') deepenQuarry(building);
      if (building.type === 'lantern') {
        state.won = state.age;
        emit('win');
      } else {
        emit('say', BUILDINGS[building.type].name + ' is ready');
        emit('sound', 'done');
      }
    }
  } else if (step.trail) {
    const trail = step.trail,
      quit = () => {
        trail.crew--;
        person.task = null;
      };
    if (trail.i >= trail.cells.length || trailLacks(trail, person) || tierNeed(trail) > tierOf(person))
      return quit();
    const p = trailTip(trail);
    if (distance(person, p) > 1.6) {
      task.steps.unshift({ go: { c: p.c, r: p.r } });
      return;
    }
    const cell = trail.cells[trail.i],
      cut = cellsToCut(cell),
      much = cut.reduce((s, q) => s + q[1], 0),
      hard = tierNeed(trail),
      dig = much > 0.3;
    faceToward(person, cell[0] + 0.5, cell[1] + 0.5);
    person.act = dig ? 'dig' : 'hammer';
    trail.t += dt * pace(person) * (1 + rank(person, dig ? 'mining' : 'building') * 0.12);
    if (
      trail.t >
      (dig
        ? 0.5 + much * (0.1 + hard * 0.06) * (1 - tierOf(person) * 0.15)
        : cell[3] === 'plank'
          ? 0.8
          : cell[3] === 'rung'
            ? 1.2 + cell[4] * 0.5
            : 0.45)
    ) {
      trail.t = 0;
      const from = trailTip(trail);
      if (cell[3] === 'plank') {
        trail.laid++;
        const u = Math.ceil(trail.laid / 1.5);
        if (u > trail.used) {
          recordFlow('plank', trail.used - u);
          trail.used = u;
        }
      }
      if (cell[3] === 'rung') {
        trail.usedL += cell[4];
        recordFlow('ladder', -cell[4]);
      }
      const got = applyCell(cell, from);
      for (const m in got) {
        const M = MATERIALS[+m];
        if (M.gives && M.per) {
          add(trail.dust, m, got[m]);
          while (trail.dust[m] >= M.per) {
            trail.dust[m] -= M.per;
            dropGood(trail.from.c, trail.from.r, M.gives, 1);
          }
        }
      }
      if (hard) wearPick(person, Math.ceil(much));
      learn(person, dig ? 'mining' : 'building', 0.3);
      trail.i++;
      clearTreesNear(cell);
      puff(cell[0] + 0.5, cell[2] + 0.4, cell[1] + 0.5, 4, hard ? '#8f8a84' : dig ? '#7d5f45' : '#c2a06d');
      emit('sound', 'tap');
      if (trail.i >= trail.cells.length) {
        state.trails = state.trails.filter((other) => other !== trail);
        refund(trail);
        emit('say', 'Trail finished');
        emit('sound', 'done');
      }
    }
  }
}
