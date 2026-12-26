// The tables in src/data refer to one another by name. A typing slip there would show up much later, in the middle of a game.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BUILDABLE, BUILDINGS, GROUPS, openAir } from '../src/data/buildings.js';
import { ABOUT, ENOUGH, GOODS, HEAVY, MEAL, PICK, PRICE } from '../src/data/goods.js';
import { MATERIALS } from '../src/data/materials.js';
import { TRADES } from '../src/data/people.js';
import { RECIPES } from '../src/data/recipes.js';

const isGood = (id, where) => assert.ok(id in GOODS, `${where} names "${id}", which is not in GOODS`);

test('every good has a name and a description', () => {
  assert.deepEqual(Object.keys(ABOUT).sort(), Object.keys(GOODS).sort());
  for (const k in GOODS) assert.ok(GOODS[k] && ABOUT[k], k);
});

test('every table of goods names real goods, with sensible numbers', () => {
  for (const [name, table] of Object.entries({ ENOUGH, HEAVY, MEAL, PRICE }))
    for (const k in table) {
      isGood(k, name);
      assert.ok(table[k] > 0, `${name}.${k}`);
    }
});

test('every recipe uses and makes real goods, at a building that takes orders', () => {
  for (const r of RECIPES) {
    isGood(r.id, 'a recipe');
    for (const k in r.in) {
      isGood(k, `the recipe for ${r.id}`);
      assert.ok(Number.isInteger(r.in[k]) && r.in[k] > 0, `${r.id} uses ${r.in[k]} ${k}`);
    }
    assert.ok(r.makes > 0 && r.sec > 0 && r.text, r.id);
    assert.ok(r.at === 'hearth' || BUILDINGS[r.at]?.station, `${r.id} is made at "${r.at}"`);
  }
  assert.equal(new Set(RECIPES.map((r) => r.id)).size, RECIPES.length, 'a good has two recipes');
});

test('every building costs, uses and makes real goods', () => {
  for (const [id, b] of Object.entries(BUILDINGS)) {
    for (const k in { ...b.cost, ...b.in }) isGood(k, id);
    if (b.out) isGood(b.out, id);
    if (b.job) assert.ok(b.trade && b.trade in TRADES, `${id} trains "${b.trade}"`);
    assert.ok(b.name && b.text && b.w > 0 && b.d > 0, id);
  }
  for (const k in openAir) assert.ok(k in BUILDINGS, k);
});

test('everything on the building bar is a building with a price in goods', () => {
  for (const [group, ids] of Object.entries(GROUPS))
    for (const id of ids) assert.ok(BUILDINGS[id]?.cost, `${group}: ${id}`);
  assert.equal(new Set(BUILDABLE).size, BUILDABLE.length);
});

// Starting with bare hands: what can be dug, grown, felled and made, over and over, until nothing new turns up
function everythingWithinReach() {
  const have = new Set(),
    built = new Set(['hearth']);
  const all = (goods) => Object.keys(goods || {}).every((k) => have.has(k));
  const tier = () => [3, 2, 1].find((t) => have.has('pick' + t)) || 0;
  have.add('log').add('stone'); // fallen wood and fieldstones, see no-dead-ends.test.js
  for (let before = -1; before !== have.size + built.size;) {
    before = have.size + built.size;
    for (const [id, b] of Object.entries(BUILDINGS)) {
      if (!built.has(id) && b.cost && all(b.cost)) built.add(id);
      if (built.has(id) && b.out && all(b.in)) have.add(b.out);
    }
    for (const r of RECIPES) if (built.has(r.at) && all(r.in)) have.add(r.id);
    if (built.has('mine') && tier() >= 1) {
      for (const m of MATERIALS) if (m.gives && m.tier <= tier()) have.add(m.gives);
      if (tier() >= 3) have.add('glow'); // it takes an iron pick, but lies behind granite
    }
  }
  return { have, built };
}

test('every good can be had and every building put up, without the barge', () => {
  const { have, built } = everythingWithinReach();
  assert.deepEqual(
    Object.keys(GOODS).filter((k) => !have.has(k)),
    [],
    'goods that cannot be had',
  );
  assert.deepEqual(
    [...BUILDABLE, 'lantern'].filter((k) => !built.has(k)),
    [],
    'buildings that cannot be built',
  );
});

test('every good is good for something', () => {
  const tools = ['pick1', 'pick2', 'pick3', 'axe', 'hammer', 'scythe', 'barrow', 'ladder'];
  const used = new Set([...tools, ...Object.keys(MEAL)]);
  for (const r of RECIPES) for (const k in r.in) used.add(k);
  for (const b of Object.values(BUILDINGS)) for (const k in { ...b.cost, ...b.in }) used.add(k);
  assert.deepEqual(
    Object.keys(GOODS).filter((k) => !used.has(k)),
    [],
  );
});

test('better picks last longer', () => {
  assert.ok(PICK[1].uses < PICK[2].uses && PICK[2].uses < PICK[3].uses);
});
