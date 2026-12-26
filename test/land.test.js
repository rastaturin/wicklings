import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cancelTrail } from '../src/sim/trails.js';
import { canBuild, placeBuilding } from '../src/sim/buildings.js';
import { distancesFrom } from '../src/world/paths.js';
import { totalOf } from '../src/sim/stock.js';
import {
  hearth,
  findPlace,
  give,
  newGame,
  play,
  plan,
  reachable,
  startTrail,
  drawTrail,
  state,
} from './helpers.js';

test('the river cuts the valley in two until somebody bridges it', () => {
  newGame();
  give({ plank: 40, bread: 20 });
  assert.ok(!reachable(107, 79));
  const t = startTrail(85, 80, 104, 79);
  assert.ok(t.need.plank > 0);
  assert.ok(play(300, () => !state.trails.includes(t)));
  assert.ok(reachable(107, 79));
});

test('a steep trail takes ladders and leads up the cliff', () => {
  newGame();
  give({ ladder: 20, bread: 20 });
  assert.ok(!reachable(38, 60), 'the chest is out of reach');
  const t = startTrail(38, 72, 38, 62);
  assert.ok(t.need.ladder > 0);
  assert.ok(play(300, () => !state.trails.includes(t)));
  assert.ok(reachable(38, 60));
  assert.ok(play(120, () => !state.buildings.some((b) => b.type === 'chest')));
  assert.equal(state.coins, 20, 'and the chest is opened');
});

test('the crystal hollow is closed off by granite, which takes a steel pick', () => {
  newGame();
  give({ plank: 60, bread: 40, pick2: 3 });
  startTrail(85, 80, 104, 79);
  assert.ok(play(300, () => !state.trails.length));
  assert.ok(!reachable(146, 74));
  // walk on to the foot of the ring, wherever the ground allows it
  const d = distancesFrom(hearth().c, hearth().r);
  let p = null;
  for (let c = 118; c < 136 && !p; c++) {
    if (d[74 * 170 + c] < 0) continue;
    const q = drawTrail(c, 74, 146, 74);
    if (!q.error && q.tier === 3) p = [c, 74, 146, 74];
  }
  assert.ok(p, 'a trail into the hollow can be drawn');
  const t = startTrail(...p);
  play(240);
  assert.ok(state.trails.includes(t), 'iron picks are not enough');
  assert.ok(!reachable(146, 74));
  give({ pick3: 1 });
  assert.ok(play(600, () => !state.trails.includes(t)));
  assert.ok(reachable(146, 74));
});

test('a trail has to start where people can walk, and cannot be endless', () => {
  newGame();
  assert.match(drawTrail(107, 79, 115, 79).error, /can walk/);
  assert.match(drawTrail(20, 80, 85, 80).error, /two stretches|can walk/);
  assert.match(drawTrail(60, 85, 60, 85).error, /Drag/);
});

test('a cancelled trail gives back the planks it did not use', () => {
  newGame();
  hearth().auto = {};
  give({ plank: 40 });
  const before = totalOf('plank'),
    t = startTrail(85, 80, 104, 79);
  assert.ok(play(60, () => t.stock.plank > 0 && t.used === 0));
  cancelTrail(t);
  play(30);
  assert.equal(totalOf('plank'), before);
});

test('buildings need dry, flat, free ground', () => {
  newGame();
  assert.ok(canBuild('wood', 92, 78).error, 'in the river');
  assert.ok(canBuild('wood', hearth().cx, hearth().cz).error, 'on the hearth');
  assert.ok(canBuild('wood', 1, 1).error, 'off the map');
  assert.ok(canBuild('dock', 50, 90).error, 'a hoist away from the river');
  assert.equal(canBuild('dock', findPlace('dock', 86, 84).x, findPlace('dock', 86, 84).z - 1.5).error, '');
});

test('two buildings never share ground', () => {
  newGame();
  const b = plan('home', 60, 95);
  assert.ok(canBuild('home', b.cx, b.cz).error);
  assert.ok(canBuild('home', b.cx + 2, b.cz).error);
});

test('trees on a plot are felled and their logs kept', () => {
  newGame();
  const logs = totalOf('log');
  for (let i = 0; i < state.trees.length; i++) {
    const t = state.trees[i],
      p = canBuild('wood', t.x, t.z);
    if (p.error) continue;
    const before = state.trees.length;
    placeBuilding('wood', p);
    assert.ok(state.trees.length < before);
    assert.equal(totalOf('log'), logs + before - state.trees.length);
    return;
  }
  assert.fail('no tree stands where one can build');
});
