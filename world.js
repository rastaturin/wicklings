// World: a height map seen from above. One cell is one metre; c runs east, r runs south, heights go up from the river at 0.
const W = 170, H = 128, CN = W * H;
const ground = new Float32Array(CN), first = new Float32Array(CN); // height now, and before anybody dug
const deck = new Float32Array(CN).fill(NaN);                      // height of a bridge over the cell, if there is one
const block = new Uint8Array(CN), ladder = new Uint8Array(CN), paved = new Uint8Array(CN), mat = new Uint8Array(CN), wear = new Float32Array(CN);
const ix = (c, r) => r * W + c;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = t => t * t * (3 - 2 * t), h = (a, b) => hash(a * 1.31 + b * 57.7); return lerp(lerp(h(i, j), h(i + 1, j), s(u)), lerp(h(i, j + 1), h(i + 1, j + 1), s(u)), s(v)); };

// What the earth is made of, and how good a pick each kind needs.
const SOIL = 0, CLAY = 1, STONE = 2, COAL = 3, ORE = 4, GRANITE = 5, SAND = 6;
const MATS = [{ n: 'soil', tier: 0 }, { n: 'clay', tier: 0, gives: 'clay', per: 2 }, { n: 'limestone', tier: 1, gives: 'stone', per: 3 }, { n: 'coal', tier: 1, gives: 'coal', per: 2 }, { n: 'iron ore', tier: 1, gives: 'ore', per: 2 }, { n: 'granite', tier: 3, gives: 'stone', per: 5 }, { n: 'sand', tier: 0, gives: 'sand', per: 2 }];
const HOLLOW = { c: 146, r: 74, in: 8, out: 12 }, MESA = { c: 38, r: 60, rad: 5 };
const SEAMS = [[CLAY, 73, 90, 5.5], [CLAY, 112, 98, 6], [COAL, 47, 77, 5], [COAL, 84, 56, 4.5], [COAL, 108, 58, 5], [ORE, 117, 79, 6], [ORE, 136, 51, 6], [ORE, 128, 102, 6], [STONE, 74, 58, 4.5], [STONE, 52, 58, 4], [STONE, 103, 84, 4]];
const river = r => 92 + 5 * Math.sin(r * .06 + 1) + 2 * Math.sin(r * .17), riverWide = r => 5.2 + Math.sin(r * .11) * .7 + smooth(98, 118, r) * 7;
function shape(c, r) { // the valley as it was found: height, and what lies at the surface
  const wob = vn(c * .13, r * .13) - .5, fine = vn(c * .37 + 9, r * .37) - .5, west = c < river(r); let y, m = SOIL, rock = 0;
  if (west) {
    y = 5 + (vn(c * .055, r * .055) - .5) * 1.5; const a = clamp((24 - c + wob * 12) / 16, 0, 2), b = clamp((27 - r + wob * 12) / 16, 0, 2), k = Math.max(a, b); rock = k; y += k * k * 17 + k * fine * 7;
    y = lerp(y, 1 + fine * .3, smooth(96, 105, r + wob * 4));
  } else {
    y = 5.4 + (vn(c * .06 + 5, r * .06) - .5) * 2; const edge = 40 + wob * 7, up = smooth(edge + .7, edge - .9, r); y += up * (9 + (vn(c * .07, r * .07) - .5));
    const k = Math.max(clamp((13 - r + wob * 9) / 12, 0, 1.4), clamp((c - 157 + wob * 10) / 12, 0, 1.3)); rock = Math.max(k, up > .02 && up < .98 ? .3 : 0); y += k * k * 17 + k * fine * 6;
    y = lerp(y, .8 + fine * .3, smooth(104, 112, r + wob * 4) * (1 - k * .5));
  }
  const d = Math.hypot(c - HOLLOW.c, r - HOLLOW.r) + wob * 1.6, q = Math.hypot(c - MESA.c, r - MESA.r) + wob * 1.5;
  if (d < HOLLOW.out + 1) { const wall = smooth(HOLLOW.in - .4, HOLLOW.in + .8, d) * (1 - smooth(HOLLOW.out - .6, HOLLOW.out + .8, d)); y = lerp(y, 4.6, 1 - smooth(HOLLOW.in, HOLLOW.out, d)) + wall * (5.2 + fine * 2.4); m = GRANITE; rock = 1; }
  if (q < MESA.rad + 1.4) { const t = 1 - smooth(MESA.rad - .4, MESA.rad + .9, q); y = lerp(y, 10.6 + fine * .3, t); m = STONE; rock = 1; }
  y = lerp(Math.min(y, 1.5), y, smooth(2, 13, Math.min(c, r, W - c, H - r) + wob * 3)); y = lerp(y, -3, smooth(110, 122, r + wob * 3)); // the hills sink again at the rim, so none stands in front of the view
  const e = Math.abs(c - river(r)), hw = riverWide(r); if (e < hw + 1.8) y = e < hw ? Math.min(y, -1.8 + smooth(hw - 2, hw, e) * 1) : lerp(-.8, y, smooth(hw, hw + 1.7, e + fine * .5));
  if (m === SOIL) {
    if (y < 2.6 && r > 92 && rock < .2) m = SAND; else if (rock > .22) m = (!west && c > 155) || rock > .9 && !(r < 45 && !west) ? GRANITE : STONE;
    for (const [k, a, b, rad] of SEAMS) if (Math.hypot(c - a, r - b) + (vn(c * .5, r * .5 + k) - .5) * 5 < rad && m !== GRANITE) m = k;
  }
  return [y, m];
}
for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) { const [y, m] = shape(c, r); first[ix(c, r)] = y; mat[ix(c, r)] = m; }
function resetGround() { ground.set(first); deck.fill(NaN); block.fill(0); ladder.fill(0); paved.fill(0); wear.fill(0); bump(); }

let version = 0, shaped = 0; const fields = new Map();
function bump() { version++; fields.clear(); }
const inside = (c, r) => c > 2 && r > 2 && c < W - 3 && r < H - 3;
const topOf = i => deck[i] === deck[i] ? deck[i] : ground[i];
const walk = (c, r) => { const i = ix(c, r); return inside(c, r) && !block[i] && topOf(i) > .3; };
const STEEP = .82; // the most a person steps up from one metre to the next
function cost(k, kc, kr, nc, nr) { // of walking between two neighbours; 0 where one cannot
  if (!walk(nc, nr)) return 0; const n = ix(nc, nr), d = Math.abs(topOf(n) - topOf(k)), slant = kc !== nc && kr !== nr;
  if (slant) { if (d > 1.05) return 0; let o = 0; for (const [a, b] of [[kc, nr], [nc, kr]]) { const q = ix(a, b); if (block[q]) return 0; if (walk(a, b) && Math.abs(topOf(q) - topOf(k)) <= STEEP && Math.abs(topOf(q) - topOf(n)) <= STEEP) o++; } return o ? paved[n] && paved[k] ? 6 : 7 : 0; }
  if (d <= STEEP) return paved[n] && paved[k] ? 4 : 5; return ladder[k] && ladder[n] ? 5 + Math.ceil(d * 7) : 0;
}
const ROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
// How far every place is from (c, r) on foot; -1 where there is no way. Cached until the ground changes.
function field(c, r) {
  const key = ix(c, r); let d = fields.get(key); if (d) return d; if (fields.size > 260) fields.clear();
  d = new Int16Array(CN).fill(-1); fields.set(key, d); if (!walk(c, r)) return d;
  const rings = []; const put = (k, v) => { d[k] = v; (rings[v] = rings[v] || []).push(k); }; put(key, 0);
  for (let v = 0; v < rings.length; v++) if (rings[v]) { for (const k of rings[v]) { if (d[k] !== v) continue; const kc = k % W, kr = (k - kc) / W; for (const [a, b] of ROUND) { const n = ix(kc + a, kr + b), w = cost(k, kc, kr, kc + a, kr + b); if (w && (d[n] < 0 || d[n] > v + w)) put(n, v + w); } } rings[v] = null; }
  return d;
}
function snap(x, z, reach = 3, ok) { // the nearest cell a person can stand in
  const c0 = Math.floor(x), r0 = Math.floor(z); let best = null, bd = reach * reach + .1; const n = Math.ceil(reach);
  for (let r = r0 - n; r <= r0 + n; r++) for (let c = c0 - n; c <= c0 + n; c++) { if (!inside(c, r) || !walk(c, r) || ok && !ok(c, r)) continue; const d = (c + .5 - x) ** 2 + (r + .5 - z) ** 2; if (d < bd) { bd = d; best = { c, r, y: topOf(ix(c, r)) }; } } return best;
}
// The exact height of the land, smooth between the middles of cells
function landAt(x, z) { const u = clamp(x - .5, 0, W - 1.001), v = clamp(z - .5, 0, H - 1.001), c = u | 0, r = v | 0, i = ix(c, r), a = u - c, b = v - r; return lerp(lerp(ground[i], ground[i + 1], a), lerp(ground[i + W], ground[i + W + 1], a), b); }
function footAt(x, z, y) { // where a sole comes down: the bridge if one is underfoot
  const c = clamp(x | 0, 0, W - 1), r = clamp(z | 0, 0, H - 1), i = ix(c, r); if (deck[i] === deck[i] && Math.abs(deck[i] - y) < 1.2) return y; const g = landAt(x, z); return Math.abs(g - y) > .7 ? y : g; }

// A trail between two points. Gentle ones run straight: they cut through what is higher and bridge what is lower. Steep ones follow the land and get ladders.
function planTrail(x0, z0, x1, z1, home) {
  const out = { cells: [], planks: 0, rungs: 0, tier: 0, dig: 0, error: '' }, fail = m => { out.error = out.error || m; };
  const open = (c, r) => ROUND.filter(([a, b]) => cost(ix(c, r), c, r, c + a, r + b)).length > 6, at = (x, z) => { const p = snap(x, z, 3.6, (c, r) => home[ix(c, r)] >= 0 && open(c, r)) || snap(x, z, 3.2, open); return p ? { ...p, ok: home[ix(p.c, p.r)] >= 0 } : { c: clamp(Math.floor(x), 3, W - 4), r: clamp(Math.floor(z), 3, H - 4), y: Math.max(.9, landAt(x, z)), ok: false }; };
  let A = at(x0, z0), B = at(x1, z1); if (!A.ok && B.ok) [A, B] = [B, A]; if (!A.ok) fail('Start or end the trail where your folk can walk');
  const way = []; { let c = A.c, r = A.r; const dc = Math.abs(B.c - c), dr = Math.abs(B.r - r), sc = Math.sign(B.c - c), sr = Math.sign(B.r - r); let e = dc - dr; for (let g = 0; g < 400 && (c !== B.c || r !== B.r); g++) { if (e > 0 || e === 0 && dc >= dr) { c += sc; e -= 2 * dr; } else { r += sr; e += 2 * dc; } way.push([c, r]); } }
  const n = way.length; out.start = { c: A.c, r: A.r }; if (n < 2) fail('Drag to draw a trail'); if (n > 60) fail('Too long. Do it in two stretches'); if (n < 2) { out.need = {}; return out; }
  const steep = Math.abs(B.y - A.y) / n > .5; let py = A.y, pi = ix(A.c, A.r);
  way.forEach(([c, r], k) => {
    const i = ix(c, r); if (block[i]) fail('A building is in the way'); let y, kind, cost = 0;
    if (steep) { y = topOf(i); if (y < .3) fail('Too steep. Start further back'); const d = Math.abs(y - py); if (d > STEEP - .02) { kind = 'rung'; cost = Math.max(1, Math.round(d / 1.6)); out.rungs += cost; if (mat[i] === GRANITE || mat[pi] === GRANITE) fail('Ladders do not hold in granite. Cut through it on the level'); } else kind = 'step'; }
    else { y = lerp(A.y, B.y, (k + 1) / n); const g = ground[i]; if (deck[i] === deck[i]) { kind = 'keep'; y = deck[i]; } else if (y - g > .95 || g < .3) { kind = 'plank'; cost = 1; out.planks++; } else kind = g - y > .35 ? 'dig' : 'path'; }
    const cell = [c, r, Math.round(y * 100) / 100, kind, cost]; out.dig += cuts(cell).reduce((s, q) => { if (q[1] > .3) out.tier = Math.max(out.tier, MATS[mat[q[0]]].tier); return s + q[1]; }, 0); out.cells.push(cell); py = y; pi = i;
  });
  out.need = {}; if (out.planks) out.need.plank = Math.ceil(out.planks / 1.5); if (out.rungs) out.need.ladder = out.rungs; return out;
}
// What one stretch of trail has to clear: [cell, how much]. A cutting is three metres wide.
function cuts([c, r, y, kind]) { if (kind === 'rung' || kind === 'keep' || kind === 'step') return []; const o = []; for (const [a, b] of [[0, 0], ...ROUND]) { const i = ix(c + a, r + b); if (kind === 'plank' && (a || b) || block[i] || deck[i] === deck[i]) continue; const over = ground[i] - y; if (over > (a || b ? .3 : .02)) o.push([i, over]); } return o; }
const reshaped = []; // cells whose looks have changed since the last frame
function setGround(i, y) { if (ground[i] === y) return; ground[i] = y; reshaped.push(i); }
function applyCell(cell, before) {
  const [c, r, y, kind] = cell, cut = cuts(cell), i = ix(c, r), got = {}; for (const [k, n] of cut) { got[mat[k]] = (got[mat[k]] || 0) + n; setGround(k, y + (k === i ? 0 : hash(k) * .12)); }
  if (kind === 'plank') deck[i] = y; else if (kind === 'rung') { ladder[i] = 1; ladder[ix(before.c, before.r)] = 1; shaped++; } else if (kind !== 'keep') { if (kind !== 'step') setGround(i, y); wear[i] = 1; reshaped.push(i); }
  if (kind === 'plank') shaped++; paved[i] = 1; bump(); return got;
}
