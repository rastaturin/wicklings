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
const layerOf = (path) => layers.indexOf(path.split('/')[0]);

test('each part imports only from the parts below it', () => {
  assert.ok(files.length > 50);
  const wrong = [];
  for (const { path, text } of files) {
    assert.ok(layerOf(path) >= 0, `${path} is not in a known part`);
    for (const [, from] of text.matchAll(/^(?:import|} from) .*?'(\..*?)';$/gm)) {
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
      [...text.matchAll(/^(?:import|} from) .*?'(\..*?)';$/gm)].map(([, from]) =>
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
