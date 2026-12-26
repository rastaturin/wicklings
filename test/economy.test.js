import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BUILDINGS } from '../src/data/buildings.js';
import { PRICE } from '../src/data/goods.js';
import { RECIPES, recipeFor } from '../src/data/recipes.js';
import { buyAt, sellAt } from '../src/sim/barge.js';
import { cancelCraft } from '../src/sim/crafting.js';
import { removeBuilding } from '../src/sim/buildings.js';
import { totalOf } from '../src/sim/stock.js';
import { give, hearth, newGame, plan, play, ready, state, store } from './helpers.js';

/** A village that makes nothing by itself, so that everything can be counted */
function quietGame(goods) {
  newGame();
  hearth().auto = {};
  store({ berry: 40, log: 20, stone: 2, ...goods }); // with no stone at all, people would go and gather some
}

for (const r of RECIPES)
  test(`${r.id}: takes exactly what the recipe says and makes ${r.makes}`, () => {
    quietGame();
    const at = r.at === 'hearth' ? hearth() : ready(r.at);
    const before = { ...hearth().stock };
    give(r.in);
    at.queue.push(r.id);
    assert.ok(
      play(120, () => (at.stock[r.id] || 0) + totalOf(r.id) >= r.makes + (before[r.id] || 0)),
      'not made within two minutes',
    );
    play(30); // time to carry it home
    assert.equal(hearth().stock[r.id], (before[r.id] || 0) + r.makes);
    for (const k in r.in) if (k !== r.id) assert.equal(totalOf(k), before[k] || 0, `${k} left over`);
  });

test('an order starts the kiln and the smithy on the parts that are missing', () => {
  quietGame({ ore: 10, coal: 30, plank: 20 });
  const forge = ready('forge', 70, 90);
  ready('kiln', 50, 90);
  forge.queue.push('pick3');
  assert.ok(play(600, () => (hearth().stock.pick3 || 0) > 0));
});

test('a cancelled order gives back what it had set aside', () => {
  quietGame({ plank: 1 });
  const bench = ready('bench');
  bench.queue.push('pick1');
  assert.ok(play(60, () => bench.crafting === true));
  cancelCraft(bench, 'now');
  play(30);
  assert.equal(totalOf('stone'), 2);
  assert.equal(totalOf('plank'), 1);
  assert.equal(totalOf('pick1'), 0);
  assert.equal(bench.making, null);
});

test('"always keep" makes up to that number and then stops', () => {
  quietGame();
  hearth().auto = { plank: 6 };
  assert.ok(play(120, () => hearth().stock.plank >= 6));
  const logs = totalOf('log');
  play(60);
  assert.equal(hearth().stock.plank, 6);
  assert.equal(totalOf('log'), logs);
});

test('a building uses up its price, and taking it down gives half back', () => {
  quietGame({ plank: 10 });
  const b = plan('farm', 55, 92),
    { plank } = BUILDINGS.farm.cost;
  assert.ok(play(180, () => b.done));
  assert.equal(totalOf('plank'), 10 - plank);
  removeBuilding(b);
  assert.equal(totalOf('plank'), 10 - plank + Math.floor(plank / 2));
});

test('taking down a building that is not finished gives everything back', () => {
  quietGame({ plank: 40, stone: 2 });
  const b = plan('house', 60, 95); // there is no brick for it, so it stays unfinished
  assert.ok(play(120, () => b.stock.plank === BUILDINGS.house.cost.plank));
  removeBuilding(b);
  play(30);
  assert.equal(totalOf('plank'), 40);
});

test('a sawmill gets more planks from a log than splitting by hand', () => {
  assert.ok(BUILDINGS.saw.makes > recipeFor('plank').makes);
});

/* ---------- the river barge ---------- */

/** Everything is on the hoist and the barge is about to call */
function atTheHoist(orders, goods = {}, coins = 0) {
  quietGame();
  const dock = ready('dock', 86, 84);
  dock.orders = { ...orders };
  dock.stock = { ...goods };
  state.coins = coins;
  state.boat.t = 0.01;
  return dock;
}

test('buying always costs more than selling', () => {
  newGame();
  for (const m of [0.35, 0.7, 1, 1.8])
    for (const r in PRICE) {
      state.market[r] = m;
      assert.ok(buyAt(r) > sellAt(r), `${r} at ${m}`);
    }
});

test('the barge sells what was ordered, pays for it, and the price drops', () => {
  const dock = atTheHoist({ plank: -5 }, { plank: 8 });
  play(0.1);
  assert.equal(dock.stock.plank, 3, 'only what was ordered is sold');
  assert.ok(state.coins > 0);
  assert.equal(dock.orders.plank, undefined);
});

test('selling a lot brings the price down', () => {
  const few = atTheHoist({ plank: -1 }, { plank: 20 });
  play(0.1);
  const dear = state.market.plank;
  assert.equal(few.stock.plank, 19);
  atTheHoist({ plank: -20 }, { plank: 20 }); // the same seed, so the same day at the market
  play(0.1);
  assert.ok(state.market.plank < dear);
});

test('the barge never sells on credit', () => {
  const dock = atTheHoist({ glass: 5 }, {}, 12);
  play(0.1);
  assert.ok(state.coins >= 0);
  const bought = dock.stock.glass || 0;
  assert.ok(bought < 5);
  assert.equal(dock.orders.glass, 5 - bought, 'the rest stays ordered');
});
