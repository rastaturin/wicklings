import { BUILDINGS } from '../data/buildings.js';
import { GOODS } from '../data/goods.js';
import { RECIPES, recipe } from '../data/recipes.js';
import { emit } from './events.js';
import { canReach, isHome } from './geometry.js';
import { hearth, state } from './state.js';
import { add, available, recordFlow, spendsLastLogs, totalOf } from './stock.js';
import { dropTask } from './tasks.js';

/* ---------- crafting ---------- */
/** @type {(id: string) => Building | undefined} */
export const stationFor = (id) => state.builds.find((b) => b.type === recipe(id).at && b.done);
/** @type {(r: Recipe) => boolean} */
const canPay = (r) => Object.keys(r.in).every((k) => available(hearth(), k) >= r.in[k]);

export function planMissingParts() {
  state.wanted = new Set();
  /** @type {Goods} */
  const need = {};
  /** @type {Goods} */
  const seen = {};
  const ask = (/** @type {string} */ r, /** @type {number} */ n, /** @type {number} */ d) => {
    need[r] = (need[r] || 0) + n;
    const short = need[r] - totalOf(r) - (seen[r] || 0);
    if (short <= 0 || d > 6) return;
    const q = RECIPES.find((q) => q.id === r);
    if (!q) return;
    const k = Math.ceil(short / q.n);
    seen[r] = (seen[r] || 0) + k * q.n;
    if (r !== 'lens') state.wanted.add(r);
    for (const i in q.in) ask(i, q.in[i] * k, d + 1);
  };
  for (const b of state.builds) {
    for (const id of b.queue) for (const i in recipe(id).in) ask(i, recipe(id).in[i], 0);
    if (!b.done && b.type !== 'chest' && isHome(b))
      for (const r in b.need)
        if (r !== 'lens') ask(r, Math.max(0, b.need[r] - (b.stock[r] || 0) - (b.inc[r] || 0)), 0);
  }
}

/**
 * @param {Building} b
 * @returns {Recipe | null}
 */
export function nextRecipe(b) {
  if (b.now) {
    const r = recipe(b.now);
    if (
      !b.crafting &&
      b.type !== 'hearth' &&
      Object.keys(r.in).some((k) => (b.stock[k] || 0) + (b.inc[k] || 0) < r.in[k] && totalOf(k) < r.in[k])
    )
      b.now = null;
    else return r;
  }
  const q = b.queue.findIndex((id) => canPay(recipe(id)));
  if (q >= 0) {
    b.now = b.queue.splice(q, 1)[0];
    return recipe(b.now);
  }
  const short = state.trails.reduce(
    (n, t) => n + Math.max(0, (t.need.ladder || 0) - (t.stock.ladder || 0) - (t.inc.ladder || 0)),
    0,
  ); // trails ask for their own ladders
  if (b.type === 'bench' && short > available(hearth(), 'ladder') && canPay(recipe('ladder'))) {
    b.now = 'ladder';
    return recipe('ladder');
  }
  const w = RECIPES.find((r) => r.at === b.type && state.wanted.has(r.id) && canPay(r));
  if (w) {
    b.now = w.id;
    return w;
  }
  // what is only kept in store must not use up the logs for a woodcutter
  const a = RECIPES.find(
    (r) =>
      r.at === b.type && b.auto[r.id] && totalOf(r.id) < b.auto[r.id] && canPay(r) && !spendsLastLogs(r.in),
  );
  if (a) {
    b.now = a.id;
    return a;
  }
  return null;
}

/**
 * @param {Folk} f
 * @returns {boolean}
 */
export function startCraft(f) {
  for (const b of state.builds)
    if (b.done && !b.crafting && (b.type === 'hearth' || BUILDINGS[b.type].station) && canReach(f, b)) {
      const r = nextRecipe(b);
      if (!r) continue;
      if (!Object.keys(r.in).every((k) => available(b, k) >= r.in[k])) {
        if (b.type === 'hearth') b.now = null;
        continue;
      }
      for (const k in r.in) add(b.rsv, k, r.in[k]);
      b.crafting = true;
      b.who = f;
      b.part = 0;
      let spent = false;
      f.task = {
        refs: [b],
        says: 'Making ' + GOODS[r.id].toLowerCase(),
        craft: b,
        undo() {
          b.crafting = false;
          b.who = null;
          if (!spent) for (const k in r.in) add(b.rsv, k, -r.in[k]);
        },
        steps: [
          { go: b },
          {
            work: r.sec,
            act: b.type === 'kiln' ? 'tend' : 'hammer',
            trade: 'craft',
            tick(k) {
              b.busy = 0.3;
              b.part = k;
            },
          },
          {
            do() {
              spent = true;
              b.crafting = false;
              b.who = null;
              b.now = null;
              for (const k in r.in) {
                add(b.rsv, k, -r.in[k]);
                add(b.stock, k, -r.in[k]);
                recordFlow(k, -r.in[k]);
              }
              add(b.stock, r.id, r.n);
              recordFlow(r.id, r.n);
              emit('sound', 'make');
              if (!b.auto[r.id]) emit('say', `Made ${GOODS[r.id].toLowerCase()}`);
            },
          },
        ],
      };
      return true;
    }
  return false;
}

/**
 * @param {Building} b
 * @param {number | 'now'} [i]
 */
export function cancelCraft(b, i) {
  // an order by its place in the queue, or what is on the bench now
  if (i !== undefined && i !== 'now') {
    b.queue.splice(i, 1);
    return;
  }
  const f = b.who;
  if (f && f.task && f.task.craft === b) dropTask(f);
  b.now = null;
  b.crafting = false;
}

// Everything ordered or under way, for the list on screen
export function craftList() {
  const o = [];
  for (const b of state.builds)
    if (b.done && (b.type === 'hearth' || BUILDINGS[b.type].station)) {
      if (b.now) {
        const r = recipe(b.now),
          no = Object.keys(r.in).filter((k) => (b.stock[k] || 0) < r.in[k]);
        o.push({
          b,
          id: b.now,
          i: 'now',
          part: b.crafting ? b.part || 0 : 0,
          state: b.crafting && b.busy > 0 ? 'work' : 'wait',
          text: b.crafting
            ? b.busy > 0
              ? `${b.who ? b.who.name : 'Someone'} is making it`
              : `${b.who ? b.who.name : 'Someone'} is on the way`
            : no.length
              ? 'Fetching ' + no.map((k) => GOODS[k].toLowerCase()).join(', ')
              : 'Waiting for a free helper',
        });
      }
      b.queue.forEach((id, i) => {
        const r = recipe(id),
          no = Object.keys(r.in).filter((k) => available(hearth(), k) < r.in[k]);
        o.push({
          b,
          id,
          i,
          part: 0,
          state: no.length ? 'short' : 'next',
          text: no.length
            ? `Needs ${no.map((k) => `${r.in[k]} ${GOODS[k].toLowerCase()}${state.wanted.has(k) ? ' (being made)' : ''}`).join(', ')}`
            : 'Next in line',
        });
      });
    }
  return o;
}
