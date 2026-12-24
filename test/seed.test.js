// The same seed and the same orders give the same game. Every other test leans on this.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { random } from '../src/sim/random.js';
import { makeSave } from '../src/sim/save.js';
import { give, newGame, play, ready, state } from './helpers.js';

function played(seed) {
  newGame(seed);
  give({ plank: 30, stone: 20, berry: 40, pick1: 2 });
  ready('mine', 73, 92);
  ready('wood', 46, 86);
  play(240);
  return JSON.stringify(makeSave());
}

test('the same seed plays out the same, also after another game', () => {
  const first = played(7);
  assert.notEqual(played(8), first, 'another seed plays out differently');
  assert.equal(played(7), first);
});

test('random numbers run from 0 up to 1 and are spread evenly', () => {
  newGame(1);
  const tenths = Array(10).fill(0);
  for (let i = 0; i < 20000; i++) {
    const v = random();
    assert.ok(v >= 0 && v < 1);
    tenths[Math.floor(v * 10)]++;
  }
  for (const n of tenths) assert.ok(Math.abs(n - 2000) < 200, `${tenths}`);
  assert.ok(Number.isInteger(state.rng));
});
