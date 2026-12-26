// A whole village left to itself for half an hour. Whatever happens, some things have to stay true.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GOODS } from '../src/data/goods.js';
import { give, newGame, plan, play, ready, startTrail, state } from './helpers.js';

function check(when) {
  for (const s of [...state.buildings, ...state.trails])
    for (const part of ['stock', 'reserved', 'incoming'])
      for (const k in s[part]) {
        const what = `${part}.${k} of ${s.type || 'a trail'} is ${s[part][k]} ${when}`;
        assert.ok(k in GOODS, what);
        assert.ok(Number.isInteger(s[part][k]) && s[part][k] >= 0, what);
        if (part === 'reserved')
          assert.ok(s.reserved[k] <= (s.stock[k] || 0), `more promised than there is: ${what}`);
      }
  for (const f of state.folk) {
    for (const k of ['x', 'y', 'z', 'food', 'rest'])
      assert.ok(Number.isFinite(f[k]), `${f.name}.${k} ${when}`);
    assert.ok(f.food >= 0 && f.food <= 1 && f.rest >= 0 && f.rest <= 1, `${f.name} ${when}`);
    assert.ok(!f.job || state.buildings.includes(f.job), `${f.name} works at a place that is gone ${when}`);
  }
  assert.ok(state.coins >= 0);
}

for (const seed of [1, 2, 3])
  test(`half an hour in a busy village, seed ${seed}`, () => {
    newGame(seed);
    give({ plank: 60, stone: 40, clay: 20, brick: 12, iron: 8, coal: 20, bread: 30, ladder: 10, pick1: 2 });
    for (const [type, x, z] of [
      ['wood', 46, 86],
      ['mine', 73, 92],
      ['kiln', 56, 72],
      ['bench', 70, 74],
      ['forge', 72, 84],
      ['field', 50, 97],
      ['mill', 45, 75],
      ['bake', 60, 66],
    ])
      ready(type, x, z);
    const bench = state.buildings.find((b) => b.type === 'bench'),
      forge = state.buildings.find((b) => b.type === 'forge');
    for (let minute = 0; minute < 30; minute++) {
      if (minute === 1) startTrail(85, 80, 104, 79);
      if (minute === 2) plan('home', 64, 92);
      if (minute === 3) forge.queue.push('pick3', 'hammer', 'scythe');
      if (minute === 4) bench.queue.push('axe', 'barrow', 'lens');
      if (minute === 8) plan('saw', 40, 88);
      for (let i = 0; i < 6; i++) {
        play(10);
        check(`after ${minute} min ${i * 10 + 10} s`);
      }
    }
    assert.ok(state.folk.length >= 7, 'the village grew');
    assert.ok(state.buildings.every((b) => b.done || b.type === 'lantern' || b.type === 'chest'));
    assert.ok(
      state.folk.some((f) => f.food > 0.3),
      'and it feeds itself',
    );
  });
