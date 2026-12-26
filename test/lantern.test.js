import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BUILDINGS } from '../src/data/buildings.js';
import { on } from '../src/sim/events.js';
import { GOALS } from '../src/sim/goals.js';
import { give, newGame, play, startTrail, state } from './helpers.js';

test('bringing the lantern everything it needs lights it and wins the game', () => {
  newGame();
  let wins = 0;
  on('win', () => wins++);
  const last = GOALS[GOALS.length - 1],
    lantern = state.buildings.find((b) => b.type === 'lantern');
  assert.ok(!last.ok());
  give({ plank: 60, ladder: 40, bread: 60, pick3: 4 });
  startTrail(85, 80, 104, 79);
  assert.ok(
    play(400, () => !state.trails.length),
    'over the river',
  );
  startTrail(122, 48, 122, 30);
  assert.ok(
    play(600, () => !state.trails.length),
    'up the cliff',
  );
  give({ ...BUILDINGS.lantern.cost, lens: 0 });
  play(400);
  assert.ok(!lantern.done, 'not without the lens');
  give({ lens: 1 });
  assert.ok(
    play(900, () => lantern.done),
    JSON.stringify(lantern.stock),
  );
  assert.ok(state.won && last.ok());
  play(30);
  assert.equal(wins, 1);
});
