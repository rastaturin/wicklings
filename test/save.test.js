// Players have games in progress. Those have to keep loading, whatever changes in the code.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { importOldSave } from '../src/sim/old-save.js';
import { loadSave, makeSave } from '../src/sim/save.js';
import { ground } from '../src/world/grid.js';
import { give, hearth, newGame, plan, play, ready, startTrail, state } from './helpers.js';

const clone = (o) => JSON.parse(JSON.stringify(o));

function busyVillage(seed) {
  newGame(seed);
  give({ plank: 40, stone: 30, berry: 40, clay: 10 });
  ready('bench', 70, 74).queue.push('pick1', 'axe');
  ready('mine', 73, 92);
  plan('wood', 46, 86);
  plan('farm', 55, 92);
  startTrail(85, 80, 104, 79);
  play(100);
}

test('a saved game comes back as it was', () => {
  busyVillage(3);
  const before = clone(makeSave()),
    land = ground.slice();
  assert.ok(Number.isInteger(before.rng), 'the random sequence is saved too');
  loadSave(clone(before));
  const after = clone(makeSave());
  // what people had in their hands is put in the store, and work in hand is started again
  const { carried, builds, folk, land: _, ...rest } = before,
    { carried: c2, builds: b2, folk: f2, land: _2, ...rest2 } = after;
  assert.deepEqual(rest2, rest);
  // heights are kept to the centimetre
  assert.ok(land.every((y, i) => Math.abs(y - ground[i]) < 0.011));
  assert.deepEqual(f2, folk);
  assert.deepEqual(c2, {});
  assert.equal(b2.length, builds.length);
  for (const k in { ...builds[0].stock, ...carried })
    assert.equal(b2[0].stock[k] || 0, (builds[0].stock[k] || 0) + (carried[k] || 0), k);
});

test('a loaded game plays on', () => {
  busyVillage(3);
  const save = clone(makeSave());
  newGame(9);
  loadSave(save);
  play(300);
  assert.ok(
    !state.trails.length &&
      state.buildings.every((b) => b.done || b.type === 'lantern' || b.type === 'chest'),
  );
});

test('a game saved at night, with tired people, loads and plays on', () => {
  busyVillage(3);
  const save = clone(makeSave());
  save.clock = 0.98;
  for (const person of save.folk) Object.assign(person, { rest: 0.02 });
  loadSave(clone(save));
  play(30);
  assert.ok(state.folk.every((f) => !/bed|sleep/i.test(f.task?.says || '')));
  assert.equal(makeSave().clock, 0.5, 'older versions of the game still find a time of day');
});

test('a real game saved by version 4.0, which had no seed, still loads and plays', () => {
  const old = JSON.parse(readFileSync(new URL('./fixtures/save-v4.json', import.meta.url), 'utf8'));
  assert.equal(old.rng, undefined);
  loadSave(clone(old));
  assert.equal(state.folk.length, old.folk.length);
  assert.equal(state.buildings.length, old.builds.length);
  assert.equal(state.age, old.age);
  for (const k in old.builds[0].stock)
    assert.equal(hearth().stock[k], old.builds[0].stock[k] + (old.carried[k] || 0), k);
  play(120);
  assert.ok(Number.isInteger(state.rng));
});

test('people, skills, goods and coins move over from the old side-on valley', () => {
  importOldSave({
    v: 3,
    coins: 17,
    carried: { log: 2 },
    builds: [
      { type: 'hearth', done: true, stock: { log: 5, pie: 3, bread: 1 } },
      { type: 'kiln', done: true, stock: { brick: 4 } },
      { type: 'lantern', done: false, stock: { glow: 2 } },
    ],
    folk: [{ name: 'Edda', skill: { mining: 20 } }, { name: 'Hob' }],
  });
  const { stock } = hearth();
  assert.equal(state.coins, 17);
  assert.deepEqual(
    state.folk.map((f) => f.name),
    ['Edda', 'Hob'],
  );
  assert.equal(state.folk[0].skill.mining, 20);
  assert.equal(stock.log, 14 + 5 + 2);
  assert.equal(stock.bread, 4, 'pies are bread now');
  assert.equal(stock.brick, 4);
  assert.equal(stock.glow, 2);
  play(60);
});
