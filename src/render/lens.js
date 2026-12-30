import * as THREE from 'three';
import { lerp, smooth } from '../util/math.js';
import { AIR } from './air.js';
import { renderer } from './renderer.js';
import { camera, scene } from './scene.js';
import { cam, view } from './view.js';

/* ---------- the lens: what makes the valley look like a small thing on a table, in warm light ---------- */
// The valley is drawn to a picture first. From its depths come the soft shadows where things meet, and from its
// brightest spots a glow. The very top and bottom are a little out of focus.
const GOOD_ENOUGH = 0.6; // below this quality the machine is slow, and the soft shadows are left out

const able = ['EXT_color_buffer_float', 'EXT_color_buffer_half_float'].some((name) =>
  renderer.extensions.has(name),
);
const target = (options = {}) =>
  new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...options });

const picture = target({ samples: 4, depthBuffer: true, depthTexture: new THREE.DepthTexture(4, 4) });
const shade = target({ type: THREE.UnsignedByteType });
const glow = [target(), target()];

const VERTEX = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

const pass = (fragmentShader, uniforms) =>
  new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
  });

const NOISE =
  'float grain(vec2 p){ return fract(52.9829189 * fract(dot(floor(p), vec2(.06711056, .00583715)))); }';

// How much of the open sky each point sees, from the depths around it
const shadePass = pass(
  `varying vec2 vUv; uniform sampler2D tDepth; uniform vec2 uSpan, uTexel; uniform float uRange; ${NOISE}
  vec3 at(vec2 q){ vec2 uv = (floor(q / uTexel + .25) + .5) * uTexel; return vec3((uv - .5) * uSpan, -texture2D(tDepth, uv).r * uRange); }
  vec3 slope(vec3 a, vec3 b){ return abs(a.z) < abs(b.z) ? a : b; }
  void main(){
    vec3 p = at(vUv); vec2 e = uTexel;
    vec3 dx = slope(at(vUv + vec2(e.x, 0.)) - p, p - at(vUv - vec2(e.x, 0.)));
    vec3 dy = slope(at(vUv + vec2(0., e.y)) - p, p - at(vUv - vec2(0., e.y)));
    vec3 n = normalize(cross(dx, dy)); float turn = grain(gl_FragCoord.xy) * 6.2832, dark = 0.;
    for (int i = 0; i < 14; i++) {
      float u = (float(i) + .5) / 14., a = float(i) * 2.39996 + turn, r = .12 + 2.1 * pow(u, 1.6);
      vec3 v = at(vUv + vec2(cos(a), sin(a)) * r / uSpan) - p; float d = length(v);
      dark += max(dot(v, n) - .05, 0.) / (d * d + .12) * smoothstep(3.2, .6, d) * (.5 + r);
    }
    gl_FragColor = vec4(vec3(clamp(1. - dark * .13, 0., 1.)), 1.);
  }`,
  {
    tDepth: { value: picture.depthTexture },
    uSpan: { value: new THREE.Vector2() },
    uTexel: { value: new THREE.Vector2() },
    uRange: { value: camera.far - camera.near },
  },
);

const glowPass = pass(
  `varying vec2 vUv; uniform sampler2D tFrom; uniform vec2 uStep; uniform float uOver;
  void main(){ vec3 sum = vec3(0.); float all = 0.;
    for (int i = -5; i <= 5; i++) { float w = exp(-float(i * i) * .09); vec3 c = min(texture2D(tFrom, vUv + uStep * float(i)).rgb, 6.);
      float l = max(c.r, max(c.g, c.b)); sum += c * w * smoothstep(uOver, uOver + .8, l + .0001); all += w; }
    gl_FragColor = vec4(sum / all, 1.); }`,
  { tFrom: { value: null }, uStep: { value: new THREE.Vector2() }, uOver: { value: 0 } },
);

const lastPass = pass(
  `varying vec2 vUv; uniform sampler2D tPicture, tShade, tGlow; uniform vec2 uTexel; uniform float uShade, uBlur; uniform vec3 uHaze; ${NOISE}
  float open(){ float s = 0.; for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) s += texture2D(tShade, vUv + (vec2(x, y) - 1.5) * uTexel * 2.).r; return s / 16.; }
  void main(){
    float off = smoothstep(.4, .56, abs(vUv.y - .5)); vec3 c = texture2D(tPicture, vUv).rgb;
    if (off > .02) { float turn = grain(gl_FragCoord.xy) * 6.2832; float reach = off * uBlur;
      for (int i = 0; i < 12; i++) { float a = float(i) * 2.39996 + turn, r = sqrt((float(i) + .5) / 12.) * reach;
        c += min(texture2D(tPicture, vUv + vec2(cos(a) * uTexel.x / uTexel.y, sin(a)) * r).rgb, 4.); }
      c /= 13.; }
    float o = mix(1., open(), uShade * smoothstep(.02, .14, distance(c, uHaze))); // none in the mist
    c *= mix(vec3(.30, .26, .36), vec3(1.), o);
    c += texture2D(tGlow, vUv).rgb * .16;
    vec2 q = vUv - .5; c *= 1. - .1 * smoothstep(.2, .6, dot(q, q));
    gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    // shadows lean to violet and light to honey
    float l = dot(gl_FragColor.rgb, vec3(.2126, .7152, .0722)); vec3 g = mix(vec3(l), gl_FragColor.rgb, .95);
    g *= mix(vec3(.97, .98, 1.06), vec3(1.03, 1., .965), smoothstep(.02, .5, l)); g += vec3(.009, .008, .013) * (1. - l);
    gl_FragColor.rgb = max(g, 0.);
    #include <colorspace_fragment>
    gl_FragColor.rgb += (grain(gl_FragCoord.xy + 7.) - .5) / 255.;
  }`,
  {
    tPicture: { value: picture.texture },
    tShade: { value: shade.texture },
    tGlow: { value: glow[1].texture },
    uTexel: { value: new THREE.Vector2() },
    uShade: { value: 1 },
    uBlur: { value: 0 },
    ...AIR,
  },
);

const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
sheet.frustumCulled = false;
const table = new THREE.Scene().add(sheet);
const flat = new THREE.Camera();
const size = new THREE.Vector2();

function draw(material, to) {
  sheet.material = material;
  renderer.setRenderTarget(to);
  renderer.render(table, flat);
}

function fit() {
  renderer.getDrawingBufferSize(size);
  if (picture.width === size.x && picture.height === size.y) return;
  /** @type {(n: number) => [number, number]} */
  const part = (n) => [Math.max(1, Math.round(size.x / n)), Math.max(1, Math.round(size.y / n))];
  picture.setSize(size.x, size.y);
  shade.setSize(...part(2));
  for (const g of glow) g.setSize(...part(4));
}

/** Draws the valley as the camera sees it */
export function takePicture() {
  if (!able) return renderer.render(scene, camera);
  fit();
  renderer.setRenderTarget(picture);
  renderer.render(scene, camera);

  const shaded = view.quality > GOOD_ENOUGH;
  if (shaded) {
    shadePass.uniforms.uSpan.value.set(camera.right - camera.left, camera.top - camera.bottom);
    shadePass.uniforms.uTexel.value.set(1 / size.x, 1 / size.y);
    draw(shadePass, shade);
  }
  const { tFrom, uStep, uOver } = glowPass.uniforms;
  tFrom.value = picture.texture;
  uStep.value.set(4 / size.x, 0);
  uOver.value = 0.95;
  draw(glowPass, glow[0]);
  tFrom.value = glow[0].texture;
  uStep.value.set(0, 4 / size.y);
  uOver.value = -1;
  draw(glowPass, glow[1]);

  lastPass.uniforms.uTexel.value.set(1 / size.x, 1 / size.y);
  // seen from far away everything is small, and has to stay sharp
  lastPass.uniforms.uBlur.value = lerp(0.0052, 0.0016, smooth(24, 50, cam.h));
  lastPass.uniforms.uShade.value = shaded ? 1 : 0;
  draw(lastPass, null);
}
