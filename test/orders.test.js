// What the player orders gets made, whatever happens in between, and nothing is used twice.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { removeBuilding } from '../src/sim/buildings.js';
import { cancelCraft } from '../src/sim/crafting.js';
import { loadSave, makeSave } from '../src/sim/save.js';
import { totalOf } from '../src/sim/stock.js';
import { dropTask } from '../src/sim/tasks.js';
import { give, hearth, newGame, plan, play, ready, startTrail, state, store } from './helpers.js';

/** A village that makes nothing by itself. With no stone at all, people would go and gather some. */
function quietGame(goods) {
  newGame();
  hearth().auto = {};
  store({ berry: 40, log: 20, stone: 2, ...goods });
}

const reload = () => loadSave(JSON.parse(JSON.stringify(makeSave())));
const standing = (type) => state.buildings.find((building) => building.type === type && building.done);

for (const seconds of [0.1, 2, 5, 8, 11, 14])
  test(`saving and loading after ${seconds} seconds does not lose an order`, () => {
    quietGame({ plank: 1, stone: 4 }); // with fewer than two left, people would gather more
    ready('bench').queue.push('pick1');
    play(seconds);
    reload();
    play(120);
    assert.equal(totalOf('pick1'), 1);
    assert.equal(totalOf('stone'), 2);
    assert.equal(totalOf('plank'), 0);
  });

test('saving and loading does not lose an order at the hearth', () => {
  quietGame();
  hearth().queue.push('plank');
  assert.ok(play(30, () => hearth().crafting));
  reload();
  play(60);
  assert.equal(totalOf('plank'), 2);
  assert.equal(totalOf('log'), 19);
});

test('two orders for the last iron: one is made, and the other waits for more', () => {
  quietGame({ iron: 1, plank: 4 });
  ready('bench', 70, 74).queue.push('barrow');
  ready('forge', 70, 90).queue.push('hammer');
  play(120);
  assert.equal(totalOf('barrow') + totalOf('hammer'), 1);
  give({ iron: 1, plank: 4 });
  play(120);
  assert.equal(totalOf('barrow'), 1);
  assert.equal(totalOf('hammer'), 1);
});

test('an order goes back in line when its materials go somewhere else', () => {
  quietGame({ iron: 1, plank: 1 });
  const forge = ready('forge', 70, 90);
  forge.queue.push('hammer');
  assert.ok(play(30, () => forge.making === 'hammer'));
  state.folk.forEach(dropTask);
  forge.stock = {};
  store({ berry: 40, stone: 2 });
  play(10);
  assert.equal(forge.making, null);
  assert.deepEqual(forge.queue, ['hammer']);
  give({ iron: 1, plank: 1 });
  play(120);
  assert.equal(totalOf('hammer'), 1);
});

test('two workshops never hold on to half of what the other needs', () => {
  quietGame();
  const forge = ready('forge', 70, 90),
    bench = ready('bench', 70, 74);
  forge.making = 'pick3';
  bench.making = 'barrow';
  forge.ordered = bench.ordered = true;
  forge.stock = { plank: 1 };
  bench.stock = { iron: 1, plank: 1 };
  store({ berry: 40, stone: 2, steel: 2, plank: 1 }); // enough planks for either, but not as they are shared out
  play(300); // time to gather wood and split the rest
  assert.equal(totalOf('pick3'), 1);
  assert.equal(totalOf('barrow'), 1);
});

test('a cancelled order stays cancelled after loading', () => {
  quietGame({ plank: 1 });
  const bench = ready('bench');
  bench.queue.push('pick1');
  assert.ok(play(60, () => bench.crafting === true));
  cancelCraft(bench, 'now');
  reload();
  play(60);
  assert.equal(standing('bench').making, null);
  assert.equal(totalOf('pick1'), 0);
});

test('whatever people drop, no goods stay promised or on their way', () => {
  newGame();
  give({ plank: 60, stone: 40, clay: 20, iron: 8, coal: 20, bread: 30, ladder: 10, pick1: 2, scythe: 1 });
  for (const [type, x, z] of [
    ['wood', 46, 86],
    ['mine', 73, 92],
    ['kiln', 56, 72],
    ['forge', 72, 84],
    ['field', 50, 97],
  ])
    ready(type, x, z);
  startTrail(85, 80, 104, 79);
  const house = plan('house', 64, 95);
  for (let i = 0; i < 60; i++) {
    standing('forge').queue.push('hammer');
    play(7.3);
    if (i === 30) removeBuilding(house);
    state.folk.forEach(dropTask);
    for (const site of [...state.buildings, ...state.trails]) {
      const where = `at ${'type' in site ? site.type : 'a trail'}, round ${i}`;
      for (const good in site.reserved) assert.equal(site.reserved[good], 0, `${good} promised ${where}`);
      for (const good in site.incoming) assert.equal(site.incoming[good], 0, `${good} on its way ${where}`);
      assert.equal(site.crew, 0, `crew ${where}`);
      assert.ok(!site.crafting && !site.farmer, `work ${where}`);
    }
    assert.ok(state.trees.every((tree) => !tree.claim));
  }
});
