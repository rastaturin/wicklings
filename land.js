// The land itself: painted textures, the ground mesh, water, trees, grass and rocks.
const V3 = THREE.Vector3, M4 = THREE.Matrix4, col = h => new THREE.Color(h);
let seed = 7; const R = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const v = seed / 2147483647; return b === undefined ? v * a : lerp(a, b, v); };

/* ---------- textures: small height fields, lit pixel by pixel, that repeat without a seam ---------- */
const N = 256;
function noiseTile(per, s0, py = per) { const g = Float32Array.from({ length: per * py }, (_, i) => hash(i * 1.17 + s0 * 91.7)), o = new Float32Array(N * N), s = t => t * t * (3 - 2 * t); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x / N * per, Y = y / N * py, i = X | 0, j = Y | 0, u = s(X - i), v = s(Y - j), i1 = (i + 1) % per, j1 = (j + 1) % py; o[y * N + x] = lerp(lerp(g[j * per + i], g[j * per + i1], u), lerp(g[j1 * per + i], g[j1 * per + i1], u), v); } return o; }
function fbm(s0, base = 4, oct = 5, sy = 1) { const o = new Float32Array(N * N); let a = .5; for (let k = 0; k < oct; k++) { const t = noiseTile(base << k, s0 + k, Math.max(1, Math.round((base << k) * sy))); for (let i = 0; i < o.length; i++) o[i] += t[i] * a; a *= .52; } return o; }
function cracks(per, s0, squash = 1) { // distance to the nearest crack, and an id for each stone
  const e = new Float32Array(N * N), id = new Float32Array(N * N), py = Math.round(per * squash); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x / N * per + 1 + Math.sin(y / N * TAU * 3 + s0) * .16, Y = y / N * py + 1 + Math.sin(x / N * TAU * 2 + s0) * .18, i = X | 0, j = Y | 0; let a = 9, b = 9, w = 0; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const m = (i + p + per * 2) % per, n = (j + q + py * 2) % py, h = m + n * 61 + s0, dx = i + p + .15 + hash(h) * .7 - X, dy = j + q + .15 + hash(h + .5) * .7 - Y, d = Math.sqrt(dx * dx + dy * dy); if (d < a) { b = a; a = d; w = hash(h + .77); } else if (d < b) b = d; } e[y * N + x] = b - a; id[y * N + x] = w; } return [e, id]; }
function paint(h, colour, k) { const c = mk(N, N), g = c.getContext('2d'), im = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, l = clamp(1 + ((h[i] - h[y * N + (x + N - 1) % N]) + (h[i] - h[((y + N - 1) % N) * N + x])) * k, .45, 1.6), q = colour(i, h[i], x, y); im.data[i * 4] = q[0] * l; im.data[i * 4 + 1] = q[1] * l; im.data[i * 4 + 2] = q[2] * l; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); return c; }
function asTex(c, srgb = true) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const TEX = {};
{
  const a = fbm(1), b = fbm(20), f = fbm(40, 16, 4), v = fbm(60, 32, 3), [e, id] = cracks(5, 3, 1.3), [e2, id2] = cracks(18, 9), wood = fbm(80, 24, 4, .085), straw = fbm(90, 48, 3, .06);
  TEX.grass = asTex(paint(v.map((q, i) => q * .7 + f[i] * .4), i => mix(mix([70, 86, 38], [112, 122, 58], v[i] * .55 + f[i] * .6 - .1), [134, 124, 72], clamp((b[i] - .52) * 2.2, 0, .55)), 2.2));
  TEX.soil = asTex(paint(a.map((q, i) => q * .4 + f[i] * .4 + (id2[i] > .8 ? Math.min(e2[i], .3) * .8 : 0)), i => id2[i] > .8 && e2[i] > .12 ? mix([128, 114, 96], [158, 142, 120], id[i]) : mix([104, 78, 54], [142, 110, 78], b[i] * .7 + f[i] * .3), 2.6));
  TEX.rock = asTex(paint(a.map((q, i) => Math.min(e[i], .1) * 1.1 + q * .8 + f[i] * .4), i => mix(mix([112, 107, 99], [164, 156, 143], id[i] * .4 + b[i] * .6), [58, 54, 50], e[i] < .035 ? .55 : 0), 2.6));
  TEX.sand = asTex(paint(f.map((q, i) => q * .25 + a[i] * .3), i => mix([186, 163, 122], [216, 195, 153], f[i]), 2.2));
  const grey = c => mix([c, c, c], [c, c * .97, c * .92], 1);
  TEX.noise = asTex(paint(a, i => [a[i] * 255, b[i] * 255, f[i] * 255], 0), false);
  TEX.wood = asTex(paint(wood, i => grey(150 + wood[i] * 95), 3));
  TEX.straw = asTex(paint(straw, i => grey(118 + straw[i] * 140), 4));
  TEX.wall = asTex(paint(a.map((q, i) => Math.min(e2[i], .2) * 1.6 + f[i] * .3), i => e2[i] < .07 ? grey(118) : grey(165 + id2[i] * 70 + (f[i] - .5) * 40), 2.4));
  TEX.plaster = asTex(paint(f.map((q, i) => q * .5 + a[i] * .5), i => grey(218 + (b[i] - .5) * 50), 1.2));
  const mortar = (x, y) => { const r = Math.floor(y / 16), X = (x + (r % 2) * 16) % 32; return y % 16 < 2 || X < 2 ? 0 : 1; };
  TEX.brick = asTex(paint(f.map((q, i) => mortar(i % N, i / N | 0) * .3 + q * .2), (i, h, x, y) => { const r = Math.floor(y / 16), k = Math.floor((x + (r % 2) * 16) % N / 32); return mortar(x, y) ? mix([178, 178, 178], [240, 236, 232], hash(r * 17 + k) * .8 + f[i] * .2) : [206, 198, 186]; }, 1.4));
  TEX.plain = asTex(paint(v, i => grey(226 + (v[i] - .5) * 46), .8));
}
// A spray of leaves or needles on a clear card
function leafCard(n, draw) { const c = mk(128, 128), g = c.getContext('2d'); g.translate(64, 64); for (let i = 0; i < n; i++) { g.save(); draw(g, i / n); g.restore(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
TEX.leaf = leafCard(120, (g, k) => { const a = R(TAU), d = Math.sqrt(R()) * 52; g.translate(Math.cos(a) * d, Math.sin(a) * d); g.rotate(R(TAU)); const l = 120 + k * 120 + R(30); g.fillStyle = `rgb(${l},${l},${l})`; g.beginPath(); g.ellipse(0, 0, 7.5, 4, 0, 0, TAU); g.fill(); g.strokeStyle = `rgba(60,60,60,.35)`; g.beginPath(); g.moveTo(-7, 0); g.lineTo(7, 0); g.stroke(); });
TEX.needle = leafCard(150, (g, k) => { const y = -58 + k * 116, w = 16 + (k * 1.02) * 42, s = R() > .5 ? 1 : -1, l = 110 + R(130); g.translate(0, y); g.strokeStyle = `rgb(${l},${l},${l})`; g.lineWidth = 3.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(s * w * R(.55, 1), R(4, 15)); g.stroke(); if (k < .01) { g.strokeStyle = '#777'; g.lineWidth = 4; g.moveTo(0, 0); g.lineTo(0, 116); g.stroke(); } });

/* ---------- shared light and air ---------- */
const AIR = { uTime: { value: 0 }, uHaze: { value: col('#b9c6c4') }, uNight: { value: 0 } };
const HAZE_V = 'varying vec3 vWorld;', HAZE_F = `varying vec3 vWorld; uniform vec3 uHaze; float edgeAir(){ vec2 q = min(vWorld.xz, vec2(${W}., ${H}.) - vWorld.xz); return 1. - smoothstep(1.5, 13., min(q.x, q.y)); }`;
// Every solid thing fades into mist at the rim of the valley, and leaves move in the wind
function airy(m, { sway = 0, vert = '', frag = '', head = '', vhead = '' } = {}) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, AIR, m.extra || {}); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${HAZE_V} uniform float uTime; ${vhead}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${vert}`).replace('#include <project_vertex>', `
      vec4 wp = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
      wp = instanceMatrix * wp;
      #endif
      ${sway ? `float sw = ${sway.toFixed(3)} * position.y; vec3 wq = (modelMatrix * wp).xyz; transformed.x += sw * (sin(uTime * 1.3 + wq.x * .35 + wq.z * .2) + .4 * sin(uTime * 3.1 + wq.x * 2. + position.y * 2.)); transformed.z += sw * .6 * sin(uTime * 1.1 + wq.z * .4 + 1.);` : ''}
      vWorld = (modelMatrix * wp).xyz;\n#include <project_vertex>`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${HAZE_F} ${head}`).replace('#include <map_fragment>', `#include <map_fragment>\n${frag}`).replace('#include <opaque_fragment>', `outgoingLight = mix(outgoingLight, uHaze, edgeAir());\n#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => [sway, vert, frag, head].join('|'); return m;
}

/* ---------- the ground ---------- */
const landMat = airy(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }), {
  vhead: 'attribute vec4 aMix; attribute vec3 aTint; varying vec4 vMix; varying vec3 vTint; varying vec3 vN;', vert: 'vMix = aMix; vTint = aTint; vN = normal;',
  head: 'varying vec4 vMix; varying vec3 vTint; varying vec3 vN; uniform sampler2D tGrass, tSoil, tRock, tSand, tNoise;',
  frag: `vec2 p = vWorld.xz; vec3 no = texture2D(tNoise, p * .021).rgb, nf = texture2D(tNoise, p * .17).rgb; vec3 tw = pow(abs(normalize(vN)), vec3(3.)); tw /= tw.x + tw.y + tw.z;
    vec3 gr = mix(texture2D(tGrass, p * .17).rgb, texture2D(tGrass, p.yx * .071 + .3).rgb, .45); gr *= mix(vec3(.78, .86, .68), vec3(1.2, 1.1, .92), smoothstep(.3, .7, no.r)); gr = mix(gr, gr * vec3(1.3, 1.08, .7), smoothstep(.5, .75, no.g) * .6);
    vec3 so = mix(texture2D(tSoil, p * .23).rgb, texture2D(tSoil, p * .06).rgb, .3) * mix(.85, 1.1, no.g);
    vec3 ro = texture2D(tRock, p * .16).rgb * tw.y + texture2D(tRock, vec2(vWorld.x * .16, vWorld.y * .22)).rgb * tw.z + texture2D(tRock, vec2(vWorld.z * .16, vWorld.y * .22)).rgb * tw.x; ro *= mix(.8, 1.12, no.r) * (1. - .16 * smoothstep(.45, .6, abs(sin(vWorld.y * 1.9 + no.r * 5.))));
    vec3 sa = texture2D(tSand, p * .2).rgb * mix(.9, 1.06, no.r);
    vec4 w = vMix; float jit = (nf.b - .5) * .9; vec4 q = clamp(w + jit * w * (1. - w) * 4., 0., 1.); float g = clamp(1. - q.x - q.y - q.z, 0., 1.); float sum = q.x + q.y + q.z + g;
    vec3 c = (gr * g + so * q.x + ro * q.y + sa * q.z) / sum; c *= mix(vec3(1.), vTint, smoothstep(.12, .5, q.w * (.45 + nf.g)));
    c *= mix(1., .55, smoothstep(.5, .05, vWorld.y) * step(vWorld.y, 1.)); c = mix(c, vec3(.05, .1, .1), smoothstep(0., -2., vWorld.y) * .8); diffuseColor.rgb = c;` });
landMat.extra = { tGrass: { value: TEX.grass }, tSoil: { value: TEX.soil }, tRock: { value: TEX.rock }, tSand: { value: TEX.sand }, tNoise: { value: TEX.noise } };
const TINT = { [CLAY]: [1.28, .74, .56], [COAL]: [.3, .3, .34], [ORE]: [1.3, .72, .46], [GRANITE]: [.72, .77, .88], [STONE]: [1.04, 1, .94], [SOIL]: [1, 1, 1], [SAND]: [1, 1, 1] };
const CH = 34, chunks = [], CX = Math.ceil(W / CH), CZ = Math.ceil(H / CH);
function chunkAt(cx, cz) {
  const n = CH * 2 + 1, geo = new THREE.BufferGeometry(), idx = []; for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; (i + j) % 2 ? idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1) : idx.push(a, a + n, a + n + 1, a, a + n + 1, a + 1); }
  for (const [k, s] of [['position', 3], ['normal', 3], ['aMix', 4], ['aTint', 3]]) geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * n * s), s)); geo.setIndex(idx); const m = new THREE.Mesh(geo, landMat); m.receiveShadow = m.castShadow = true; m.userData = { cx, cz, n }; return m;
}
function shapeChunk(m) {
  const { cx, cz, n } = m.userData, P = m.geometry.attributes.position, O = m.geometry.attributes.normal, X = m.geometry.attributes.aMix, Y = m.geometry.attributes.aTint, v = new V3(), e = .5;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = clamp(cx * CH + i / 2, 0, W), z = clamp(cz * CH + j / 2, 0, H), k = j * n + i, y = landAt(x, z), dx = landAt(x + e, z) - landAt(x - e, z), dz = landAt(x, z + e) - landAt(x, z - e), s = Math.hypot(dx, dz); v.set(-dx, 2 * e, -dz).normalize();
    const q = ix(clamp(x | 0, 0, W - 1), clamp(z | 0, 0, H - 1)), rough = smooth(.75, 1.3, s), b = (hash(x * 3.1 + z * 71.7) - .5) * rough; P.setXYZ(k, x + v.x * b * .8, y + b * .15, z + v.z * b * .8); O.setXYZ(k, v.x, v.y, v.z);
    // what shows is blended from the four cells around the point, looked up a little off true so borders wander
    const wx = x + (vn(x * .55, z * .55) - .5) * 1.8, wz = z + (vn(x * .55 + 40, z * .55) - .5) * 1.8, wob = vn(x * .45, z * .45); let S = 0, K = 0, D = 0, tinted = 0, tr = 0, tg = 0, tb = 0;
    for (let a = 0; a < 4; a++) {
      const own = a < 1, h = ix(clamp((own ? x : wx + (a - 2) * .6) | 0, 0, W - 1), clamp((own ? z : wz + (a % 2 ? .5 : -.5)) | 0, 0, H - 1)), t = mat[h], hard = t === STONE || t === GRANITE || t === COAL || t === ORE, dug = first[h] - ground[h] > .3 ? 1 : 0, worn = smooth(.3, .95, wear[h]) * (1 - rough);
      let rock = Math.max(rough, hard ? clamp(.35 + wob * .9 + dug, 0, 1) : 0), sand = t === SAND ? 1 : smooth(1.1, .5, y) * .9, soil = Math.max(worn * (hard ? .5 : .95), t === CLAY ? clamp(.25 + wob + dug, 0, 1) : 0, dug && !hard && t !== SAND ? 1 : 0); if (rough > .2 && y < first[h] - .1 && !hard) { soil = 1; rock *= .3; } if (t === SAND) { rock *= .5; soil = 0; }
      const over = Math.max(1, rock + sand + soil); K += rock / over / 4; S += sand / over / 4; D += soil / over / 4; tinted += t === SOIL || t === SAND ? 0 : .25; const T = t === SOIL && rough > .3 ? TINT[STONE] : TINT[t]; tr += T[0] / 4; tg += T[1] / 4; tb += T[2] / 4;
    }
    X.setXYZW(k, D, K, S, tinted); Y.setXYZ(k, tr, tg, tb);
  } for (const a of [P, O, X, Y]) a.needsUpdate = true; m.geometry.computeBoundingSphere();
}
const landGroup = new THREE.Group(); for (let z = 0; z < CZ; z++) for (let x = 0; x < CX; x++) { const m = chunkAt(x, z); chunks.push(m); landGroup.add(m); }

/* ---------- water ---------- */
const waterMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...AIR, tNoise: { value: TEX.noise }, uSun: { value: new V3(0, 1, 0) }, uSunCol: { value: col('#fff') }, uSky: { value: col('#9db6c4') }, uView: { value: new V3(0, 1, 0) }, uLight: { value: 1 } },
  vertexShader: 'attribute float aDeep; varying float vDeep; varying vec3 vWorld; void main(){ vDeep = aDeep; vWorld = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying float vDeep; ${HAZE_F} uniform float uTime, uLight; uniform sampler2D tNoise; uniform vec3 uSun, uSunCol, uSky, uView;
    void main(){ vec2 p = vWorld.xz; float t = uTime; vec2 a = texture2D(tNoise, p * .055 + vec2(t * .006, t * .021)).rg - .5, b = texture2D(tNoise, p * .14 + vec2(-t * .013, t * .03)).gb - .5, c = texture2D(tNoise, p * .4 + vec2(t * .02, t * .05)).br - .5;
    vec3 n = normalize(vec3((a.x + b.x * .8 + c.x * .4) * .55, 1., (a.y + b.y * .8 + c.y * .4) * .55)); float d = vDeep; vec3 body = mix(vec3(.2, .34, .32), vec3(.045, .13, .16), smoothstep(.1, 2.2, d)) * uLight; float fr = .16 + .5 * pow(1. - max(dot(n, uView), 0.), 2.);
    vec3 h = normalize(uSun + uView); float sp = pow(max(dot(n, h), 0.), 130.); vec3 o = mix(body, uSky, fr) + uSunCol * sp * .9; float foam = smoothstep(.3, .02, d + (b.x + c.y) * .3) * (.45 + c.x) + smoothstep(.62, .7, b.y + c.x * .5 + .5) * .06; o = mix(o, vec3(.85, .88, .86) * uLight, clamp(foam, 0., .75));
    o = mix(o, uHaze, edgeAir()); gl_FragColor = vec4(o, smoothstep(-.02, .5, d) * .55 + .4); if (d < -.25) discard;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` });
const water = (() => { const g = new THREE.PlaneGeometry(W, H, W, H); g.rotateX(-Math.PI / 2); g.translate(W / 2, 0, H / 2); g.setAttribute('aDeep', new THREE.BufferAttribute(Float32Array.from({ length: g.attributes.position.count }, (_, i) => -landAt0(g.attributes.position.getX(i), g.attributes.position.getZ(i))), 1)); const m = new THREE.Mesh(g, waterMat); m.renderOrder = 1; return m; })();
function landAt0(x, z) { const c = clamp(x | 0, 1, W - 1), r = clamp(z | 0, 1, H - 1); return (first[ix(c, r)] + first[ix(c - 1, r)] + first[ix(c, r - 1)] + first[ix(c - 1, r - 1)]) / 4; }

/* ---------- a kit for putting solid shapes together ---------- */
// Pieces are gathered by material and merged, so a whole house costs a handful of draw calls.
const mats = {}, matOf = k => mats[k] || (mats[k] = airy(new THREE.MeshStandardMaterial({ map: TEX[k], vertexColors: true, roughness: k === 'metal' ? .45 : .95, side: k === 'straw' ? THREE.DoubleSide : 0 })));
mats.metal = airy(new THREE.MeshStandardMaterial({ map: TEX.plain, vertexColors: true, roughness: .42, metalness: .65 })); mats.gem = airy(new THREE.MeshStandardMaterial({ map: TEX.plain, vertexColors: true, roughness: .22, flatShading: true, emissive: '#1d6a62', emissiveIntensity: .55 })); mats.lit = airy(new THREE.MeshBasicMaterial({ vertexColors: true }));
const GRAIN = { wood: .55, straw: .5, wall: .3, plaster: .3, brick: .5, plain: .8, metal: .8, lit: 1 };
class Kit {
  constructor() { this.parts = {}; this.at = new M4(); this.stack = []; }
  push(x, y, z, ry = 0, rx = 0, rz = 0) { this.stack.push(this.at.clone()); this.at.multiply(new M4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z)); return this; }
  pop() { this.at = this.stack.pop(); return this; }
  add(k, geo, tint, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) { // the texture is laid on from the side each face looks to
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, O = g.attributes.normal, n = P.count, uv = new Float32Array(n * 2), s = GRAIN[k] || .5, off = R(9), C = new Float32Array(n * 3), t = tint instanceof THREE.Color ? tint : col(tint), j = 1 + (R() - .5) * .16;
    for (let i = 0; i < n; i++) { const ax = Math.abs(O.getX(i)), ay = Math.abs(O.getY(i)), az = Math.abs(O.getZ(i)), X = P.getX(i), Y = P.getY(i), Z = P.getZ(i); let u, v; if (ay > ax && ay > az) { u = X; v = Z; } else if (ax > az) { u = Z; v = Y; } else { u = X; v = Y; } uv[i * 2] = u * s + off; uv[i * 2 + 1] = v * s + off; C[i * 3] = t.r * j; C[i * 3 + 1] = t.g * j; C[i * 3 + 2] = t.b * j; }
    const m = this.at.clone().multiply(new M4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z)), q = g.clone(); q.applyMatrix4(m); (this.parts[k] = this.parts[k] || []).push([q.attributes.position.array, q.attributes.normal.array, uv, C]); return this;
  }
  box(k, tint, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) { return this.add(k, new THREE.BoxGeometry(w, h, d), tint, x, y, z, ry, rx, rz); } // by its middle
  // A beam or trunk from one point to another
  rod(k, tint, a, b, r0, r1 = r0, seg = 7) { const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r1, r0, d.length(), seg); const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()), 'YXZ'), c = A.add(B).multiplyScalar(.5); return this.add(k, g, tint, c.x, c.y, c.z, e.y, e.x, e.z); }
  beam(tint, a, b, w = .14) { const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), g = new THREE.BoxGeometry(w, d.length(), w); const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()), 'YXZ'), c = A.add(B).multiplyScalar(.5); return this.add('wood', g, tint, c.x, c.y, c.z, e.y, e.x, e.z); }
  geo() { const o = {}; for (const k in this.parts) { const p = this.parts[k], n = p.reduce((s, q) => s + q[0].length, 0), g = new THREE.BufferGeometry(); [['position', 0, 3], ['normal', 1, 3], ['uv', 2, 2], ['color', 3, 3]].forEach(([name, i, size]) => { const a = new Float32Array(n / 3 * size); let t = 0; for (const q of p) { a.set(q[i], t); t += q[i].length; } g.setAttribute(name, new THREE.BufferAttribute(a, size)); }); o[k] = g; } return o; }
  group() { const G = new THREE.Group(), o = this.geo(); for (const k in o) { const m = new THREE.Mesh(o[k], matOf(k)); m.castShadow = k !== 'lit'; m.receiveShadow = true; G.add(m); } return G; }
  one() { const o = this.geo(), a = Object.values(o); if (a.length === 1) return a[0]; const g = new THREE.BufferGeometry(); for (const [n, s] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const all = a.map(q => q.attributes[n].array), out = new Float32Array(all.reduce((t, q) => t + q.length, 0)); let t = 0; for (const q of all) { out.set(q, t); t += q.length; } g.setAttribute(n, new THREE.BufferAttribute(out, s)); } return g; }
}

/* ---------- trees ---------- */
const BARK = ['#5d4a38', '#6b5a48', '#8b8478', '#54402f', '#4d3a2b'], TREE = [];
function cards(list) { // flat sprays, shaded as if they were one round crown
  const n = list.length, P = new Float32Array(n * 18), O = new Float32Array(n * 18), U = new Float32Array(n * 12), C = new Float32Array(n * 18), v = new V3(), q = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, -.5], [.5, .5], [-.5, .5]];
  list.forEach((c, i) => q.forEach(([a, b], k) => { v.copy(c.p).addScaledVector(c.u, a * c.s).addScaledVector(c.v, b * c.s); const o = i * 18 + k * 3; P[o] = v.x; P[o + 1] = v.y; P[o + 2] = v.z; O[o] = c.n.x; O[o + 1] = c.n.y; O[o + 2] = c.n.z; U[i * 12 + k * 2] = a + .5; U[i * 12 + k * 2 + 1] = b + .5; C[o] = c.c.r; C[o + 1] = c.c.g; C[o + 2] = c.c.b; }));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(O, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g;
}
function rig(n) { const u = new V3(R(-1, 1), R(-1, 1), R(-1, 1)).cross(n).normalize(); return [u, n.clone().cross(u).normalize()]; }
[['#5f7a30', '#8fa04a'], ['#4f6f2f', '#7c9643'], ['#a8702a', '#cf9a3f'], ['#2f4f33', '#4f7048'], ['#38573a', '#5d7a4c']].forEach(([dark, light], t) => {
  seed = 77 + t * 13; const k = new Kit(), list = []; k.parts = {};
  if (t < 3) { // a broad crown on forked limbs
    const h = [2.1, 2.6, 2][t]; k.rod('wood', BARK[t], [0, -.3, 0], [.08, h, .04], .24, .15, 8); const blobs = []; for (let i = 0; i < 6; i++) { const a = i * 1.05 + R(.5), d = R(.8, 1.35), y = h + R(.4, 1.5), e = [Math.cos(a) * d, y, Math.sin(a) * d]; k.rod('wood', BARK[t], [.06, h - R(.1, .7), .03], e, .1, .04, 5); blobs.push([...e, R(.85, 1.15)]); } blobs.push([.1, h + 2, 0, 1.15], [0, h + 1, 0, 1.2]); const mid = new V3(0, h + .9, 0);
    for (const [x, y, z, r] of blobs) for (let i = 0; i < 15; i++) { const n = new V3(R(-1, 1), R(-.65, 1), R(-1, 1)).normalize(), p = new V3(x, y, z).addScaledVector(n, r * R(.65, 1.02)), o = p.clone().sub(mid).normalize().lerp(n, .45).normalize(), f = n.clone().add(new V3(R(-.6, .6), R(-.2, .8), R(-.6, .6))).normalize(), [u, v] = rig(f); list.push({ p, u, v, n: o, s: R(.95, 1.45), c: col(dark).lerp(col(light), clamp((p.y - h) / 3.2 * .8 + R(.35), 0, 1)) }); }
  } else { // a pine: tiers of drooping boughs
    const h = t === 3 ? 6.6 : 5.6; k.rod('wood', BARK[t], [0, -.3, 0], [0, h * .95, 0], .2, .03, 7); for (let y = .9; y < h; y += .36) { const r = (1 - (y - .5) / h) * (t === 3 ? 1.55 : 1.75) + .16, n = Math.max(4, Math.round(r * 6)); for (let i = 0; i < n; i++) { const a = i / n * TAU + y * 2.1 + R(.4), out = new V3(Math.cos(a), 0, Math.sin(a)), dir = new V3(out.x, -.42 - R(.2), out.z).normalize(), s = r * 1.12, p = out.clone().multiplyScalar(r * .5).setY(y + .05), side = new V3(-out.z, 0, out.x); list.push({ p, u: side.multiplyScalar(.95), v: dir.clone().multiplyScalar(-1), n: new V3(out.x, .75, out.z).normalize(), s, c: col(dark).lerp(col(light), clamp(y / h * .6 + R(.4), 0, 1)) }); } }
  }
  TREE.push({ trunk: k.one(), crown: cards(list) });
});
const crownMat = [TEX.leaf, TEX.needle].map(t => airy(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, alphaTest: .45, side: THREE.DoubleSide, roughness: .95 }), { sway: .012, vhead: 'attribute float aFade; varying float vFade;', vert: 'vFade = aFade;', head: 'varying float vFade;', frag: 'if (vFade < .98 && fract(52.9829 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711, .00584)))) > vFade) discard;' }));
for (const m of crownMat) { const was = m.onBeforeCompile; m.onBeforeCompile = s => { was(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); }; }
const MAXTREE = 420, treeSets = TREE.map((t, i) => [new THREE.InstancedMesh(t.trunk, matOf('wood'), MAXTREE), new THREE.InstancedMesh(t.crown, crownMat[i < 3 ? 0 : 1], MAXTREE)]); for (const [a, b] of treeSets) for (const m of [a, b]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; }
for (const p of treeSets) p[1].geometry.setAttribute('aFade', new p[1].instanceMatrix.constructor(new Float32Array(MAXTREE).fill(1), 1));
const stumpSet = new THREE.InstancedMesh(new Kit().rod('wood', '#5d4a38', [0, -.2, 0], [0, .34, 0], .26, .22, 9).rod('wood', '#c9a878', [0, .33, 0], [0, .36, 0], .2, .2, 9).one(), matOf('wood'), 200); stumpSet.castShadow = stumpSet.receiveShadow = true; stumpSet.frustumCulled = false;

/* ---------- grass, flowers, reeds and stones ---------- */
function tuft(n, h, w, tint, tips, bloom) { const P = [], O = [], C = [], c0 = col(tint), c1 = col(tips); for (let i = 0; i < n; i++) { const a = R(TAU), d = R(.22), x = Math.cos(a) * d, z = Math.sin(a) * d, H2 = h * R(.6, 1.1), b = R(TAU), dx = Math.cos(b) * w, dz = Math.sin(b) * w, lx = Math.cos(a) * H2 * R(.15, .55), lz = Math.sin(a) * H2 * R(.15, .55); P.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + lx, H2, z + lz); for (let k = 0; k < 3; k++) O.push(lx * .5, 1, lz * .5); C.push(c0.r, c0.g, c0.b, c0.r, c0.g, c0.b, c1.r, c1.g, c1.b); if (bloom && i % 2) { const q = col(bloom), s = .055; for (const [A, B] of [[[-s, 0], [s, 0]], [[0, -s], [0, s]]]) { P.push(x + lx + A[0], H2 + .02, z + lz + A[1], x + lx + B[0], H2 + .02, z + lz + B[1], x + lx + (B[1] || .001) * 1.4, H2 + .07, z + lz - (B[0] || .001) * 1.4); for (let k = 0; k < 3; k++) { O.push(0, 1, 0); C.push(q.r, q.g, q.b); } } } } const g = new THREE.BufferGeometry(); for (const [k, v] of [['position', P], ['normal', O], ['color', C]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); return g; }
seed = 5; const herbMat = airy(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 }), { sway: .09 }); { const was = herbMat.onBeforeCompile; herbMat.onBeforeCompile = s => { was(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); }; herbMat.customProgramCacheKey = () => 'herb'; }
const HERBS = [[tuft(9, .3, .022, '#4c5a26', '#8f9a4e'), 5200], [tuft(8, .5, .024, '#6b6a34', '#b7a763'), 1500], [tuft(8, .34, .018, '#4c5a26', '#7f8c44', '#e8e2d0'), 420], [tuft(8, .36, .018, '#4c5a26', '#7f8c44', '#c9a02e'), 420], [tuft(8, .42, .018, '#4c5a26', '#7f8c44', '#7a5c9c'), 380], [tuft(10, 1.05, .026, '#4f5a2a', '#9a9656'), 520]].map(([g, n]) => { const m = new THREE.InstancedMesh(g, herbMat, n); m.receiveShadow = true; m.frustumCulled = false; return m; });
const boulder = (() => { const g = new THREE.IcosahedronGeometry(.5, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const h = .72 + hash(Math.round(P.getX(i) * 90) + Math.round(P.getY(i) * 90) * 7 + Math.round(P.getZ(i) * 90) * 31) * .5; P.setXYZ(i, P.getX(i) * h * 1.2, P.getY(i) * h * .8, P.getZ(i) * h); } g.computeVertexNormals(); const k = new Kit(); k.add('rockstone', g, '#fff'); return k.one(); })();
mats.rockstone = airy(new THREE.MeshStandardMaterial({ map: TEX.rock, vertexColors: true, roughness: .95 })); const rockSet = new THREE.InstancedMesh(boulder, mats.rockstone, 420); rockSet.castShadow = rockSet.receiveShadow = true; rockSet.frustumCulled = false;
const _m = new M4(), _q = new THREE.Quaternion(), _s = new V3(), _p = new V3(), _e = new THREE.Euler(), put = (set, i, x, y, z, ry, s, sy = s, rx = 0, rz = 0) => { _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(s, sy, s)); set.setMatrixAt(i, _m); };
function sowHerbs() { // where the ground is green and nobody walks
  const n = HERBS.map(() => 0), full = i => n[i] >= HERBS[i].instanceMatrix.count; const taken = new Uint8Array(CN); for (const b of builds) if (b.type !== 'pile') for (const [i] of plot(b.type, b.c, b.r)) taken[i] = 1;
  for (let k = 0; k < 26000; k++) { const x = 4 + hash(k * 1.37) * (W - 8), z = 4 + hash(k * 2.91 + 5) * (H - 8), i = ix(x | 0, z | 0), y = landAt(x, z), wet = y < .55 && y > -.35 && Math.abs(x - river(z)) < 15 && z < 108; let t = -1; const u = hash(k * 7.7), patch = vn(x * .16, z * .16);
    if (wet) t = u > .45 ? 5 : -1; else if (taken[i] || wear[i] > .4 || y < 2.2 || mat[i] !== SOIL && u < .8 || deck[i] === deck[i]) continue; else { const s = Math.abs(landAt(x + .5, z) - landAt(x - .5, z)) + Math.abs(landAt(x, z + .5) - landAt(x, z - .5)); if (s > .9) continue; t = u < .7 ? 0 : u < .85 ? 1 : patch > .62 ? 2 : patch < .34 ? 3 : patch > .5 && patch < .55 ? 4 : 0; }
    if (t < 0 || full(t)) continue; put(HERBS[t], n[t]++, x, y - .02, z, u * 40, .7 + hash(k * 3.3) * .7); }
  HERBS.forEach((m, i) => { m.count = n[i]; m.instanceMatrix.needsUpdate = true; });
  let c = 0; for (let k = 0; k < 2600 && c < 420; k++) { const x = 5 + hash(k * 4.1 + 2) * (W - 10), z = 5 + hash(k * 5.7 + 9) * (H - 10), i = ix(x | 0, z | 0), y = landAt(x, z); if (taken[i] || wear[i] > .2 || y < -.6 || deck[i] === deck[i]) continue; const m = mat[i], bank = y < 1 && Math.abs(x - river(z)) < 14, likely = m === STONE || m === ORE || m === COAL ? .8 : m === GRANITE ? .5 : bank ? .7 : .05; if (hash(k * 9.1) > likely) continue; const s = .3 + hash(k * 6.1) ** 3 * 1.7; put(rockSet, c, x, y + s * .1, z, k, s, s * .8); rockSet.setColorAt(c, _c.setRGB(...(m === COAL ? [.35, .35, .38] : m === ORE ? [1.15, .75, .55] : m === GRANITE ? [.68, .72, .82] : [1, .97, .9]))); c++; } rockSet.count = c; rockSet.instanceMatrix.needsUpdate = true; if (rockSet.instanceColor) rockSet.instanceColor.needsUpdate = true;
}
const _c = new THREE.Color();
// Trees standing between the viewer and somebody (or a building) turn thin, so nobody is lost in the woods
function thinOut(watch, inv, dt) { for (const t of trees) { if (!watch.length) { t.thin = 1; continue; } _p.set(t.x, t.y + 3 * t.s, t.z).applyMatrix4(inv); let to = 1; const wide = 1.9 * t.s, high = (t.v < 3 ? 2.3 : 2.9) * t.s; for (const w of watch) { const dx = Math.abs(w.x - _p.x), dy = w.y - _p.y; if (dx < wide + w.r && Math.abs(dy) < high + w.r && _p.z > w.z + .4) { to = Math.min(to, w.k); } } t.thin = t.thin === undefined ? to : lerp(t.thin, to, Math.min(1, dt * 5)); } }
function dressTrees(see) { // only the ones in sight, with felled trunks coming down
  const n = TREE.map(() => 0); let s = 0; for (const t of trees) { if (!see(t.x, t.y, t.z, 7)) continue; const falling = t.fell !== undefined && age - t.fell < 2.2 && age >= t.fell; if ((t.g < 1 || falling) && s < 200) put(stumpSet, s++, t.x, t.y, t.z, t.x * 9, t.s); let k = t.g, rx = 0, ry = t.x * 7.3 + t.z; if (t.shake) ry += Math.sin(AIR.uTime.value * 26) * .012; if (falling) { const u = Math.min(1, (age - t.fell) / 1.3); k = 1; rx = u * u * 1.5; ry = t.away || 0; } if (k < .06 || n[t.v] >= MAXTREE) continue; const z = t.s * (.15 + .85 * k); for (const m of treeSets[t.v]) put(m, n[t.v], t.x, t.y, t.z, ry, z, z, rx); treeSets[t.v][1].geometry.attributes.aFade.array[n[t.v]] = t.thin === undefined ? 1 : t.thin; n[t.v]++; }
  treeSets.forEach((p, i) => p.forEach(m => { m.count = n[i]; m.instanceMatrix.needsUpdate = true; if (m.geometry.attributes.aFade) m.geometry.attributes.aFade.needsUpdate = true; })); stumpSet.count = s; stumpSet.instanceMatrix.needsUpdate = true;
}
