// The borders between the parts of the code, see AGENTS.md.
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const src = fileURLToPath(new URL('../src', import.meta.url));
const files = globSync('**/*.js', { cwd: src }).map((path) => ({
  path: path.replaceAll('\\', '/'),
  text: readFileSync(join(src, path), 'utf8'),
}));
const layers = ['util', 'data', 'world', 'sim', 'render', 'ui', 'main.js'];
const IMPORTS = /^(?:import|export|}).*? ?'(\..*?)';$/gm;
const layerOf = (path) => layers.indexOf(path.split('/')[0]);

test('each part imports only from the parts below it', () => {
  assert.ok(files.length > 50);
  const wrong = [];
  for (const { path, text } of files) {
    assert.ok(layerOf(path) >= 0, `${path} is not in a known part`);
    for (const [, from] of text.matchAll(IMPORTS)) {
      const to = relative(src, join(src, dirname(path), from)).replaceAll('\\', '/');
      if (layerOf(to) > layerOf(path)) wrong.push(`${path} imports ${to}`);
    }
  }
  assert.deepEqual(wrong, []);
});

test('no files import one another in a circle', () => {
  const imports = new Map(
    files.map(({ path, text }) => [
      path,
      [...text.matchAll(IMPORTS)].map(([, from]) =>
        relative(src, join(src, dirname(path), from)).replaceAll('\\', '/'),
      ),
    ]),
  );
  const done = new Set();
  const visit = (path, way) => {
    assert.ok(!way.includes(path), `a circle: ${[...way.slice(way.indexOf(path)), path].join(' > ')}`);
    if (done.has(path)) return;
    for (const to of imports.get(path)) visit(to, [...way, path]);
    done.add(path);
  };
  for (const path of imports.keys()) visit(path, []);
});

test('the rules run without a browser and without Three.js', () => {
  for (const { path, text } of files) {
    if (layerOf(path) > layers.indexOf('sim') || path === 'util/dom.js') continue;
    assert.doesNotMatch(text, /from 'three'|\bdocument\.|\bwindow\.|\blocalStorage\b|util\/dom\.js/, path);
  }
});

test('the rules take every random number from the seed', () => {
  // random.js picks a seed for a new game, effects.js makes dust that changes nothing
  const free = ['sim/random.js', 'sim/effects.js'];
  for (const { path, text } of files) {
    if (layerOf(path) > layers.indexOf('sim') || free.includes(path)) continue;
    assert.doesNotMatch(text, /Math\.random|Date\.now|new Date|performance\.now/, path);
  }
});

/* ---------- only the rules change the village ---------- */

const outside = files.filter(({ path }) => layerOf(path) > layers.indexOf('sim'));

test('the panels change the village only through sim/commands.js', () => {
  const { text: commands } = files.find(({ path }) => path === 'sim/commands.js'),
    names = [...commands.matchAll(/^export \{ (.*) \}/gm)].flatMap(([, list]) => list.split(', '));
  assert.ok(names.length > 10);
  const wrong = [];
  for (const { path, text } of outside)
    for (const [, list, from] of text.matchAll(/^import \{([^}]*)\} from '(.*?)';$/gm))
      for (const name of list.split(',').map((part) => part.trim()))
        if (names.includes(name) && !from.endsWith('sim/commands.js'))
          wrong.push(`${path} takes ${name} from ${from}`);
  assert.deepEqual(wrong, []);
});

test('panels and drawing write nothing on people, buildings or the rest of the village', () => {
  // goes by the names that things have everywhere in the code, see AGENTS.md
  const thing = String.raw`(?<![.\w])(?:state|person|building|tree|trail|site|station|dock|field|hearth\(\))`,
    part = String.raw`(?:\??\.\w+|\[[^\]]*\])+`,
    write = new RegExp(
      [
        String.raw`${thing}${part}\s*(?:(?:[-+*/%|&^]|\|\||&&|\?\?)?=(?![=>])|\+\+|--)`,
        String.raw`(?:delete |\+\+|--)${thing}${part}`,
        String.raw`${thing}${part}\.(?:push|pop|splice|shift|unshift|sort|reverse|fill|clear)\(`,
        String.raw`Object\.assign\(${thing}\b`,
      ].join('|'),
      'g',
    );
  for (const line of ['state.clock = 1', 'building.want--', 'station.auto[id] ||= 2', 'dock.queue.push(1)'])
    assert.match(line, new RegExp(write));
  for (const line of ['state.clock === 1', 'building.want >= 1', 'state.folk.map((a) => a)'])
    assert.doesNotMatch(line, new RegExp(write));
  assert.deepEqual(
    outside.flatMap(({ path, text }) => (text.match(write) || []).map((what) => `${path}: ${what}`)),
    [],
  );
});
