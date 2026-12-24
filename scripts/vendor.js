// Packs Three.js into one minified file. The site has no build step, so the browser needs it in the repository.
import { copyFileSync } from 'node:fs';
import { build } from 'esbuild';

await build({
  stdin: { contents: "export * from 'three';", resolveDir: '.' },
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2022',
  legalComments: 'inline',
  outfile: 'vendor/three/three.module.min.js',
});
copyFileSync('node_modules/three/LICENSE', 'vendor/three/LICENSE');
