// Whatever happens to a saved game, the player gets a village, and the save is not thrown away.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { openGame, storeGame } from '../src/ui/storage.js';
import { newGame, play, state } from './helpers.js';

/** @type {Map<string, string>} */
const kept = new Map();
let full = false;
globalThis.localStorage = /** @type {any} */ ({
  getItem: (key) => kept.get(key) ?? null,
  setItem(key, text) {
    if (full) throw new Error('QuotaExceededError');
    kept.set(key, text);
  },
});
console.error = () => {}; // broken saves are reported there

beforeEach(() => {
  kept.clear();
  full = false;
});

/** Stores a village with this many coins, and forgets it */
function storeWith(coins) {
  newGame(5);
  play(5);
  state.coins = coins;
  assert.equal(storeGame(), true);
  newGame(6);
}

test('a stored game opens again', () => {
  storeWith(31);
  assert.equal(openGame(), '');
  assert.equal(state.coins, 31);
});

test('without a stored game a new one starts, and nothing is said', () => {
  assert.equal(openGame(), '');
  assert.equal(state.folk.length, 5);
});

for (const [what, spoil] of [
  ['cut off', (text) => text.slice(0, text.length / 2)],
  ['without its buildings', (text) => JSON.stringify({ ...JSON.parse(text), builds: undefined })],
  ['with no village in it', (text) => JSON.stringify({ ...JSON.parse(text), builds: [], folk: [] })],
  ['with a building nobody knows', (text) => text.replace('"type":"chest"', '"type":"castle"')],
  ['from a later version', (text) => text.replace('"v":4', '"v":5')],
])
  test(`a save ${what} is kept, and the earlier copy opens`, () => {
    storeWith(31);
    openGame(); // it opened well, so there is a copy of it now
    storeWith(32);
    const broken = spoil(kept.get('wicklings-4'));
    kept.set('wicklings-4', broken);
    assert.match(openGame(), /earlier copy/);
    assert.equal(state.coins, 31);
    storeGame();
    assert.equal(kept.get('wicklings-4-unread'), broken);

    kept.clear();
    kept.set('wicklings-4', broken);
    assert.match(openGame(), /new valley/);
    assert.equal(state.folk.length, 5);
    play(5);
    storeGame();
    assert.equal(kept.get('wicklings-4-unread'), broken);
  });

test('it says so when the browser has no room for the game', () => {
  newGame();
  full = true;
  assert.equal(storeGame(), false);
});
