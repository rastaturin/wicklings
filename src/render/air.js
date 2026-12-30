import * as THREE from 'three';
import { fog, seen } from '../world/fog.js';
import { CELL_COUNT, MAP_DEPTH, MAP_WIDTH } from '../world/map.js';
import { color } from './three-helpers.js';

/* ---------- shared light and air ---------- */
const clear = new Uint8Array(CELL_COUNT).fill(255); // what is shown now; it follows what is seen
const fogMap = (/** @type {Uint8Array} */ from) => {
  const map = new THREE.DataTexture(from, MAP_WIDTH, MAP_DEPTH, THREE.RedFormat);
  map.minFilter = map.magFilter = THREE.LinearFilter;
  map.unpackAlignment = 1;
  map.needsUpdate = true;
  return map;
};
const VALLEY = fogMap(clear);
const NO_FOG = fogMap(new Uint8Array(CELL_COUNT).fill(255));
export const AIR = { tSeen: { value: VALLEY }, uTime: { value: 0 }, uHaze: { value: color('#b9c6c4') } };
const HAZE_V = 'varying vec3 vWorld;';
export const HAZE_F = `varying vec3 vWorld; uniform vec3 uHaze; uniform float uTime; uniform sampler2D tSeen;
  float cloudShade(){ vec2 p = vWorld.xz * .032 + vec2(uTime * .011, uTime * .006); float n = sin(p.x * 1.7 + 1.3 * sin(p.y * 1.3)) + sin(p.y * 2.1 + 1.2 * sin(p.x * 1.9 + 2.)); return 1. - .2 * smoothstep(.35, 1.7, n); }
  float rimAir(){ vec2 q = min(vWorld.xz, vec2(${MAP_WIDTH}., ${MAP_DEPTH}.) - vWorld.xz); return 1. - smoothstep(1.5, 13., min(q.x, q.y)); }
  float unseen(){ vec2 p = vWorld.xz; p += vec2(sin(p.y * .55 + uTime * .5) + sin(p.y * .21 - uTime * .3), sin(p.x * .5 - uTime * .4) + sin(p.x * .23 + uTime * .35)) * .9; return 1. - smoothstep(.2, .85, texture2D(tSeen, p / vec2(${MAP_WIDTH}., ${MAP_DEPTH}.)).r); }
  float edgeAir(){ return max(rimAir(), unseen()); }
  // the fog drifts in slow banks
  vec3 airColour(){ vec2 p = vWorld.xz * .07 + vec2(uTime * .03, -uTime * .017); float n = sin(p.x * 1.6 + 1.4 * sin(p.y * 1.1)) + sin(p.y * 1.9 + 1.3 * sin(p.x * 1.3 + 1.)); return uHaze * (1. + .035 * n * (1. - rimAir())); }`;

let shownFog = -1,
  rolledAt = 0;

/** Lets the fog roll back to where it has been seen, over a second or so */
export function rollFog() {
  const now = performance.now(),
    dt = Math.min(0.3, (now - rolledAt) / 1000);
  rolledAt = now;
  if (shownFog === fog.version) return;
  const most = Math.max(1, Math.round(dt * 260));
  let left = false;
  for (let i = 0; i < CELL_COUNT; i++) {
    const gap = seen[i] - clear[i];
    if (!gap) continue;
    clear[i] = gap > most ? clear[i] + most : seen[i];
    if (clear[i] !== seen[i]) left = true;
  }
  VALLEY.needsUpdate = true;
  if (!left) shownFog = fog.version;
}

/** Draws something as if there were no fog, for the pictures in the panels */
export function withoutFog(/** @type {() => void} */ draw) {
  AIR.tSeen.value = NO_FOG;
  draw();
  AIR.tSeen.value = VALLEY;
}

// Every solid thing fades into mist at the rim of the valley, and leaves move in the wind
export function airy(m, { sway = 0, vert = '', frag = '', head = '', vhead = '' } = {}) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, AIR, m.extra || {});
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${HAZE_V} uniform float uTime; ${vhead}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${vert}`)
      .replace(
        '#include <project_vertex>',
        `
      vec4 wp = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
      wp = instanceMatrix * wp;
      #endif
      ${sway ? `float sw = ${sway.toFixed(3)} * position.y; vec3 wq = (modelMatrix * wp).xyz; transformed.x += sw * (sin(uTime * 1.3 + wq.x * .35 + wq.z * .2) + .4 * sin(uTime * 3.1 + wq.x * 2. + position.y * 2.)); transformed.z += sw * .6 * sin(uTime * 1.1 + wq.z * .4 + 1.);` : ''}
      vWorld = (modelMatrix * wp).xyz;\n#include <project_vertex>`,
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${HAZE_F} ${head}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\n${frag}`)
      .replace(
        '#include <opaque_fragment>',
        `outgoingLight = mix(outgoingLight * cloudShade(), airColour(), edgeAir());\n#include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => [sway, vert, frag, head].join('|');
  return m;
}

/** Leaves and grass are lit as one soft mass: both sides of a blade use the normal it was given */
export function softly(m, key) {
  const was = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    was(s);
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;',
    );
  };
  m.customProgramCacheKey = () => key;
  return m;
}
