// The costs of steps and the ways are kept between changes to the ground. They must never go out of date.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { groundChanged } from '../src/world/grid.js';
import { CELL_COUNT, MAP_WIDTH, ix } from '../src/world/map.js';
import { ROUND, distancesFrom, isConnected, stepCost } from '../src/world/paths.js';
import { removeBuilding } from '../src/sim/buildings.js';
import { canStand, give, hearth, newGame, play, ready, startTrail, state } from './helpers.js';

/** Works out every distance from the hearth from nothing, the slow and simple way */
function slowDistances() {
  const { c, r } = hearth(),
    far = new Array(CELL_COUNT).fill(-1);
  far[ix(c, r)] = 0;
  let open = [ix(c, r)];
  while (open.length) {
    const next = new Set();
    for (const i of open) {
      const ic = i % MAP_WIDTH,
        ir = (i - ic) / MAP_WIDTH;
      for (const [dc, dr] of ROUND) {
        const cost = stepCost(i, ic, ir, ic + dc, ir + dr),
          n = ix(ic + dc, ir + dr);
        if (!cost || (far[n] >= 0 && far[n] <= far[i] + cost)) continue;
        far[n] = far[i] + cost;
        next.add(n);
      }
    }
    open = [...next];
  }
  return far;
}

function checkWays(when) {
  const { c, r } = hearth(),
    far = distancesFrom(c, r);
  assert.deepEqual([...far], slowDistances(), when);
  for (let i = 0; i < CELL_COUNT; i++) {
    const cell = { c: i % MAP_WIDTH, r: Math.floor(i / MAP_WIDTH) };
    assert.equal(isConnected(cell, hearth()), far[i] >= 0, `${when}: ${cell.c}, ${cell.r}`);
  }
}

test('ways stay right while people build, dig, bridge and climb', () => {
  newGame();
  give({ plank: 60, ladder: 20, bread: 30, pick1: 2 });
  checkWays('at the start');
  const shed = ready('saw', 60, 92);
  checkWays('with a new building');
  removeBuilding(shed);
  checkWays('with the building gone');
  ready('mine', 73, 92);
  startTrail(85, 80, 104, 79);
  for (let i = 0; i < 8; i++) {
    play(15);
    checkWays(`after ${i * 15 + 15} seconds`);
  }
  assert.equal(state.trails.length, 0, 'the bridge was finished');
});

test('nothing is worked out again when no way has changed', () => {
  newGame();
  const { c, r } = hearth(),
    far = distancesFrom(c, r);
  groundChanged();
  assert.equal(distancesFrom(c, r), far);
});

test('there is no way to where nobody can stand', () => {
  newGame();
  const river = { c: 94, r: 80 };
  assert.ok(!canStand(river.c, river.r));
  assert.ok(!isConnected(hearth(), river));
  assert.ok(!isConnected(river, river));
});
