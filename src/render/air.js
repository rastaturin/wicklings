import { MAP_DEPTH, MAP_WIDTH } from '../world/map.js';
import { color } from './three-helpers.js';

/* ---------- shared light and air ---------- */
export const AIR = { uTime: { value: 0 }, uHaze: { value: color('#b9c6c4') }, uNight: { value: 0 } };
const HAZE_V = 'varying vec3 vWorld;';
export const HAZE_F = `varying vec3 vWorld; uniform vec3 uHaze; uniform float uTime, uNight;
  float cloudShade(){ vec2 p = vWorld.xz * .032 + vec2(uTime * .011, uTime * .006); float n = sin(p.x * 1.7 + 1.3 * sin(p.y * 1.3)) + sin(p.y * 2.1 + 1.2 * sin(p.x * 1.9 + 2.)); return 1. - .2 * smoothstep(.35, 1.7, n) * (1. - uNight); }
  float edgeAir(){ vec2 q = min(vWorld.xz, vec2(${MAP_WIDTH}., ${MAP_DEPTH}.) - vWorld.xz); return 1. - smoothstep(1.5, 13., min(q.x, q.y)); }`;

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
        `outgoingLight = mix(outgoingLight * cloudShade(), uHaze, edgeAir());\n#include <opaque_fragment>`,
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
