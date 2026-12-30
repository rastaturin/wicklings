import * as THREE from 'three';
import { landAt0 } from '../world/grid.js';
import { MAP_DEPTH, MAP_WIDTH } from '../world/map.js';
import { AIR, HAZE_F } from './air.js';
import { TEX } from './textures.js';
import { V3, color } from './three-helpers.js';

/* ---------- water ---------- */
export const waterMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: {
    ...AIR,
    tNoise: { value: TEX.noise },
    uSun: { value: new V3(0, 1, 0) },
    uSunCol: { value: color('#fff') },
    uSky: { value: color('#9db6c4') },
    uView: { value: new V3(0, 1, 0) },
    uLight: { value: 1 },
  },
  vertexShader:
    'attribute float aDeep; varying float vDeep; varying vec3 vWorld; void main(){ vDeep = aDeep; vWorld = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying float vDeep; ${HAZE_F} uniform float uLight; uniform sampler2D tNoise; uniform vec3 uSun, uSunCol, uSky, uView;
    void main(){ vec2 p = vWorld.xz; float t = uTime; vec2 a = texture2D(tNoise, p * .055 + vec2(t * .006, t * .021)).rg - .5, b = texture2D(tNoise, p * .14 + vec2(-t * .013, t * .03)).gb - .5, c = texture2D(tNoise, p * .4 + vec2(t * .02, t * .05)).br - .5;
    vec3 n = normalize(vec3((a.x + b.x * .8 + c.x * .4) * .55, 1., (a.y + b.y * .8 + c.y * .4) * .55)); float d = vDeep; vec3 body = mix(vec3(.34, .43, .32), vec3(.085, .2, .19), smoothstep(.05, 1.9, d)) * uLight; float fr = .1 + .42 * pow(1. - max(dot(n, uView), 0.), 2.);
    vec3 h = normalize(uSun + uView); float sp = pow(max(dot(n, h), 0.), 130.); vec3 o = mix(body, uSky, fr) + uSunCol * sp * .9; float foam = smoothstep(.3, .02, d + (b.x + c.y) * .3) * (.45 + c.x) + smoothstep(.62, .72, b.y + c.x * .5 + .5) * .03; o = mix(o, vec3(.85, .88, .86) * uLight, clamp(foam, 0., .75));
    o = mix(o, airColour(), edgeAir()); gl_FragColor = vec4(o, mix(smoothstep(-.02, .5, d) * .55 + .4, 1., unseen())); if (d < -.25) discard;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`,
});

export const water = (() => {
  const g = new THREE.PlaneGeometry(MAP_WIDTH, MAP_DEPTH, MAP_WIDTH, MAP_DEPTH);
  g.rotateX(-Math.PI / 2);
  g.translate(MAP_WIDTH / 2, 0, MAP_DEPTH / 2);
  g.setAttribute(
    'aDeep',
    new THREE.BufferAttribute(
      Float32Array.from(
        { length: g.attributes.position.count },
        (_, i) => -landAt0(g.attributes.position.getX(i), g.attributes.position.getZ(i)),
      ),
      1,
    ),
  );
  const m = new THREE.Mesh(g, waterMat);
  m.renderOrder = 1;
  return m;
})();

/** The depths of another valley */
export function fillRiver() {
  const { position, aDeep } = water.geometry.attributes;
  for (let i = 0; i < position.count; i++) aDeep.setX(i, -landAt0(position.getX(i), position.getZ(i)));
  aDeep.needsUpdate = true;
}
