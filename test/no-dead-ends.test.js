// The valley waits for the player: whatever they have spent, there is always a way on.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hearth, newGame, plan, play, state, store } from './helpers.js';

for (const planks of [0, 1, 3, 4, 8, 12, 40])
  test(`with no logs and ${planks} planks, a woodcutter can still be built`, () => {
    newGame();
    store({ plank: planks, berry: 30 });
    const b = plan('wood', 46, 86);
    assert.ok(
      play(600, () => b.done),
      `after ten minutes: ${JSON.stringify(b.stock)} at the site, ${JSON.stringify(hearth().stock)} in store`,
    );
  });

test('with no logs, people gather enough for a woodcutter before one is even placed', () => {
  newGame();
  store({ plank: 5, berry: 30 });
  assert.ok(play(600, () => (hearth().stock.log || 0) >= 4));
});

test('with every shelf bare, a first pick can still be made', () => {
  newGame();
  store({});
  plan('wood', 46, 86);
  assert.ok(play(600, () => state.buildings.some((b) => b.type === 'wood' && b.done)));
  const bench = plan('bench', 70, 74);
  assert.ok(play(600, () => bench.done));
  bench.queue.push('pick1');
  assert.ok(play(600, () => hearth().stock.pick1 > 0));
});
