import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAY } from '../src/data/balance.js';
import { BUILDINGS } from '../src/data/buildings.js';
import { addFolk, learn, pace, rank } from '../src/sim/folk.js';
import { assign, closeWorkplace, crewOf, jobName, openWorkplace } from '../src/sim/jobs.js';
import { bedCount, campfire } from '../src/sim/needs.js';
import { totalOf } from '../src/sim/stock.js';
import { give, hearth, newGame, play, ready, state, store } from './helpers.js';

const fromFire = (f) => Math.hypot(f.x - campfire().x, f.z - campfire().z);

test('a new game starts with five people at the fire, and nobody marches off', () => {
  newGame();
  hearth().auto = {};
  assert.equal(state.folk.length, 5);
  for (let i = 0; i < 60; i++) {
    play(1);
    for (const f of state.folk) assert.ok(fromFire(f) < 14, `${f.name} is ${fromFire(f)} m from the fire`);
  }
});

test('nobody dies, even with nothing to eat for five days', () => {
  newGame();
  store({ log: 4 });
  play(DAY * 5);
  assert.equal(state.folk.length, 5);
  assert.ok(state.folk.every((f) => f.food >= 0));
});

test('hungry people work slower, but still work', () => {
  newGame();
  const f = state.folk[0];
  f.food = f.rest = 1;
  f.dim = false;
  const fed = pace(f);
  f.food = 0;
  assert.ok(pace(f) < fed && pace(f) > 0);
});

test('people eat when they are hungry', () => {
  newGame();
  store({ log: 4, bread: 10 });
  const f = state.folk[0];
  f.food = 0.1;
  assert.ok(play(60, () => f.food > 0.9));
  assert.ok(hearth().stock.bread < 10);
});

test('people sleep when they are tired', () => {
  newGame();
  const f = state.folk[0];
  f.rest = 0.1;
  assert.ok(
    play(60, () => f.inside !== null),
    'goes to bed',
  );
  assert.ok(
    play(60, () => f.inside === null && f.rest > 0.5),
    'gets up rested',
  );
});

test('newcomers need both a free bed and food in store', () => {
  newGame();
  store({ bread: 60, log: 8 });
  play(90);
  assert.equal(state.folk.length, bedCount(), 'no free bed');

  newGame();
  ready('home', 66, 90);
  store({ log: 8 });
  play(90);
  assert.equal(state.folk.length, 5, 'no food');

  give({ bread: 60 });
  play(90);
  assert.equal(state.folk.length, 7, 'both');
  assert.equal(new Set(state.folk.map((f) => f.name)).size, 7, 'everybody has a name of their own');
});

test('a job the player chose stays until the player changes it', () => {
  newGame();
  store({ bread: 60, plank: 20, log: 10 });
  const wood = ready('wood', 46, 86),
    f = state.folk[2];
  assign(f, wood);
  assert.equal(jobName(f), 'Woodcutter');
  play(DAY);
  assert.equal(f.job, wood);
  assign(f, 'carrier');
  assert.equal(jobName(f), 'Carrier');
  assert.equal(f.job, null);
});

test('a free helper takes an empty workplace, and brings in goods', () => {
  newGame();
  store({ bread: 30 });
  const wood = ready('wood', 46, 86);
  assert.ok(play(30, () => crewOf(wood).length === 1));
  assert.ok(play(180, () => (hearth().stock.log || 0) >= 2));
});

test('a workplace has room for two; a third takes the place of another', () => {
  newGame();
  const wood = ready('wood', 46, 86),
    [a, b, c] = state.folk;
  for (const f of [a, b, c]) assign(f, wood);
  assert.equal(crewOf(wood).length, 2);
  assert.equal(c.job, wood);
});

test('a closed workplace has nobody', () => {
  newGame();
  const wood = ready('wood', 46, 86);
  assign(state.folk[0], wood);
  wood.want = 0;
  play(5);
  assert.equal(crewOf(wood).length, 0);
});

test('practice makes a master, and never less skilled', () => {
  newGame();
  const f = addFolk(60, 82);
  let last = rank(f, 'mining');
  assert.equal(last, 0);
  for (let i = 0; i < 200; i++) {
    learn(f, 'mining', 1);
    assert.ok(rank(f, 'mining') >= last);
    last = rank(f, 'mining');
  }
  assert.equal(last, 4);
});

test('a workplace that the player closes stays closed, also when the player chose its worker', () => {
  newGame();
  store({ bread: 60, log: 10 });
  const wood = ready('wood', 46, 86);
  for (const person of state.folk.slice(0, 2)) assign(person, wood);
  closeWorkplace(wood);
  play(60);
  assert.equal(wood.want, 0);
  assert.equal(crewOf(wood).length, 0);
  openWorkplace(wood);
  assert.ok(play(60, () => crewOf(wood).length === 1));
});

test('two farmers bring in one harvest from one field', () => {
  newGame();
  hearth().auto = {};
  store({ bread: 60, log: 10 });
  const field = ready('field', 50, 97);
  field.crop = 1;
  for (const person of state.folk.slice(0, 2)) assign(person, field);
  assert.ok(play(120, () => field.crop < 1));
  play(30); // as long as the other would still be cutting
  assert.equal(totalOf('grain'), BUILDINGS.field.makes);
});
