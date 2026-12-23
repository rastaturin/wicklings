// Simulation: buildings, goods, crafting, and what everybody decides to do next.
const GOODS = { log: 'Logs', firewood: 'Firewood', plank: 'Planks', stone: 'Stone', clay: 'Clay', sand: 'Sand', coal: 'Coal', ore: 'Iron ore', lime: 'Lime', mortar: 'Mortar', brick: 'Bricks', glass: 'Glass', bloom: 'Iron bloom', iron: 'Wrought iron', steel: 'Steel', glow: 'Glowstone', berry: 'Berries', grain: 'Grain', flour: 'Flour', bread: 'Bread', ladder: 'Ladders', torch: 'Torches', pick1: 'Stone picks', pick2: 'Iron picks', pick3: 'Steel picks', axe: 'Axes', hammer: 'Hammers', scythe: 'Scythes', barrow: 'Barrows', lens: 'Great lens' };
// What a thing is, in one or two plain sentences. Where it comes from and goes to is worked out from the rules.
const ABOUT = {
  log: 'A felled trunk, cut to length. Nearly everything starts here.', firewood: 'Split and dried. It heats homes at night, bakes bread and fires brick and lime.', plank: 'Split by hand, or sawn at a sawmill, which wastes far less wood.', stone: 'Limestone blocks. Good for walls, and it burns down to lime.', clay: 'Heavy, sticky earth. It turns to brick in the kiln.', sand: 'Clean beach sand, for glass and mortar.',
  coal: 'Dug from black seams, or burned from logs as charcoal. Only coal gets hot enough for iron and glass.', ore: 'Rusty rock. Smelted with coal it gives a spongy bloom of iron.', lime: 'Burnt limestone. It binds mortar and makes glass melt clear.', mortar: 'Lime and sand, mixed wet. It holds brick walls together.', brick: 'Fired clay. Strong, and it does not burn.', glass: 'Sand and lime, melted together.', bloom: 'Raw iron full of slag. A smith must hammer it clean.', iron: 'Hammered clean at the smithy. Tough, and easy to shape.', steel: 'Iron baked for a long time in charcoal until it turns hard.', glow: 'A crystal that never goes dark. It grows only in the hollow walled in by granite.',
  berry: 'A light meal. Two of them feed one person for a day.', grain: 'Wheat, sown and cut in the field.', flour: 'Grain ground at the mill.', bread: 'A full meal. One loaf feeds one person for a day.', ladder: 'Your folk use them up when a trail goes steeply up or down.', torch: 'Pitch and coal on a stick.', pick1: 'A stone head tied to a handle. It breaks limestone, coal and ore, but wears out fast.', pick2: 'Digs faster and lasts longer. Hard enough for glowstone.', pick3: 'The only tool that breaks granite.', axe: 'A woodcutter with an axe fells a tree in half the time.', hammer: 'A builder with a good hammer works half again as fast.', scythe: 'Cuts a wheat field in half the time.', barrow: 'A carrier with a barrow moves eight things at once.', lens: 'Ground from the clearest glass. The eye of the Old Lantern.' };
const HEAVY = { log: 1, stone: 1, ore: 1, clay: 1, brick: 1, bloom: 1, sand: 1 }, MEAL = { bread: 1, berry: .5 };
const PICK = [null, { n: 'stone pick', uses: 170 }, { n: 'iron pick', uses: 420 }, { n: 'steel pick', uses: 1000 }];
const RECIPES = [
  { id: 'plank', at: 'hearth', in: { log: 1 }, n: 2, sec: 3, keep: 12, text: 'Split a log with wedges.' },
  { id: 'firewood', at: 'hearth', in: { log: 1 }, n: 4, sec: 3, keep: 8, text: 'Chop a log for the fire.' },
  { id: 'pick1', at: 'bench', in: { stone: 2, plank: 1 }, n: 1, sec: 5, keep: 1, text: 'Chip a head and tie it on.' },
  { id: 'axe', at: 'bench', in: { stone: 2, plank: 1 }, n: 1, sec: 5, keep: 1, text: 'A ground stone edge.' },
  { id: 'ladder', at: 'bench', in: { plank: 2 }, n: 3, sec: 4, keep: 6, text: 'Rungs and rails.' },
  { id: 'torch', at: 'bench', in: { coal: 1, firewood: 1 }, n: 3, sec: 4, keep: 3, text: 'For lamp posts.' },
  { id: 'mortar', at: 'bench', in: { lime: 1, sand: 1 }, n: 3, sec: 4, keep: 4, text: 'Mix lime and sand.' },
  { id: 'barrow', at: 'bench', in: { iron: 1, plank: 3 }, n: 1, sec: 8, keep: 1, text: 'One wheel and two handles.' },
  { id: 'lens', at: 'bench', in: { glass: 4, iron: 1 }, n: 1, sec: 14, keep: 1, text: 'Grind and polish, slowly.' },
  { id: 'coal', at: 'kiln', in: { log: 2 }, n: 2, sec: 7, keep: 8, text: 'Char logs under a cover of earth.' },
  { id: 'lime', at: 'kiln', in: { stone: 2, firewood: 1 }, n: 2, sec: 6, keep: 4, text: 'Burn limestone.' },
  { id: 'brick', at: 'kiln', in: { clay: 2, firewood: 1 }, n: 3, sec: 7, keep: 8, text: 'Mould, dry and fire clay.' },
  { id: 'glass', at: 'kiln', in: { sand: 2, lime: 1, coal: 1 }, n: 2, sec: 7, keep: 4, text: 'Melt sand with lime.' },
  { id: 'bloom', at: 'kiln', in: { ore: 2, coal: 1 }, n: 1, sec: 8, keep: 3, text: 'Smelt ore into raw iron.' },
  { id: 'iron', at: 'forge', in: { bloom: 1, coal: 1 }, n: 2, sec: 7, keep: 4, text: 'Hammer the slag out.' },
  { id: 'steel', at: 'forge', in: { iron: 1, coal: 2 }, n: 1, sec: 10, keep: 2, text: 'Bake iron in charcoal.' },
  { id: 'pick2', at: 'forge', in: { iron: 1, plank: 1 }, n: 1, sec: 7, keep: 1, text: 'Forge a pick head.' },
  { id: 'pick3', at: 'forge', in: { steel: 2, plank: 1 }, n: 1, sec: 9, keep: 1, text: 'Forge and harden the points.' },
  { id: 'hammer', at: 'forge', in: { iron: 1, plank: 1 }, n: 1, sec: 6, keep: 1, text: 'For builders.' },
  { id: 'scythe', at: 'forge', in: { iron: 1, plank: 1 }, n: 1, sec: 6, keep: 1, text: 'For the wheat field.' }];
const recipe = id => RECIPES.find(r => r.id === id);
const TYPES = {
  hearth: { name: 'Hearth', w: 7, d: 5, beds: 5, text: 'Home, larder and storehouse. People eat here, five can sleep here, and simple things are made by hand.' },
  wood: { name: 'Woodcutter', w: 5, d: 4, cost: { log: 4 }, out: 'log', job: 'Woodcutter', trade: 'forestry', text: 'Fells grown trees nearby and brings back two logs from each. Stumps sprout again in about a minute and a half.' },
  mine: { name: 'Quarry', w: 7, d: 6, cost: { plank: 5 }, job: 'Miner', trade: 'mining', text: 'Digs up what lies around it, until the ground is worked out. The miner needs a pick.' },
  saw: { name: 'Sawmill', w: 6, d: 4, cost: { stone: 4, plank: 5, iron: 2 }, in: { log: 1 }, out: 'plank', n: 4, sec: 5, job: 'Sawyer', trade: 'craft', text: 'Saws four planks from a log. Splitting by hand gives two.' },
  kiln: { name: 'Kiln', w: 4, d: 4, cost: { stone: 8, clay: 3 }, station: true, text: 'A furnace for charcoal, lime, brick, glass and raw iron. You choose what it makes, and any helper can tend it.' },
  farm: { name: 'Berry garden', w: 6, d: 5, cost: { plank: 3 }, out: 'berry', n: 3, sec: 14, job: 'Gardener', trade: 'farming', act: 'tend', text: 'Quick, simple food. Enough for a handful of people.' },
  field: { name: 'Wheat field', w: 10, d: 7, cost: { plank: 3 }, out: 'grain', n: 9, job: 'Farmer', trade: 'farming', text: 'Sown, left to ripen for about a minute, then cut. Between sowing and harvest the farmer is free to help elsewhere.' },
  mill: { name: 'Windmill', w: 5, d: 5, cost: { plank: 8, stone: 6, iron: 1 }, in: { grain: 2 }, out: 'flour', n: 2, sec: 5, job: 'Miller', trade: 'baking', text: 'Grinds grain into flour.' },
  bake: { name: 'Bakery', w: 6, d: 4, cost: { stone: 5, brick: 3, plank: 3 }, in: { flour: 2, firewood: 1 }, out: 'bread', n: 4, sec: 7, job: 'Baker', trade: 'baking', text: 'Bakes four loaves from two sacks of flour. The oven burns firewood.' },
  home: { name: 'Cottage', w: 5, d: 4, cost: { log: 3, plank: 5, stone: 2 }, beds: 2, text: 'Beds for two. Newcomers move in when there is a free bed and food in store.' },
  house: { name: 'Brick house', w: 5, d: 5, cost: { brick: 9, plank: 4, glass: 2, mortar: 3 }, beds: 4, text: 'Beds for four. It holds its warmth, so people here burn half the firewood.' },
  lamp: { name: 'Lamp post', w: 1, d: 1, cost: { torch: 1, plank: 1 }, text: 'People within its light walk and work at full pace at night. In the dark they are a quarter slower.' },
  bench: { name: 'Workbench', w: 4, d: 3, cost: { plank: 4 }, station: true, text: 'Stone tools, ladders, mortar and gear. You choose what it makes, and any helper can work at it.' },
  forge: { name: 'Smithy', w: 6, d: 4, cost: { stone: 8, plank: 4 }, station: true, text: 'Turns raw iron into wrought iron, steel and lasting tools. You choose what it makes, and any helper can work at it.' },
  dock: { name: 'Trading hoist', w: 3, d: 3, cost: { log: 3, plank: 8 }, text: 'Lowers goods to the river barge that calls every four minutes. Must stand on the river bank. Prices fall when you sell a lot, and recover with time.' },
  chest: { name: 'Buried chest', w: 2, d: 1, text: 'Somebody hid this up on the rocks long ago. A trail with ladders would reach it.' },
  pile: { name: 'Pile', w: 1, d: 1, text: 'Dug up along a trail and waiting for a carrier.' },
  lantern: { name: 'Old Lantern', w: 5, d: 5, cost: { brick: 6, mortar: 3, iron: 3, glow: 6, lens: 1 }, text: 'It has been dark for a hundred years.' }
};
const ENOUGH = { log: 30, plank: 40, berry: 16, grain: 24, flour: 16, bread: 20, glow: 20, stone: 40, clay: 20, sand: 20, coal: 24, ore: 20 }; // work rests once the hearth is this full
const GROUPS = { Materials: ['wood', 'mine', 'saw', 'kiln'], Workshops: ['bench', 'forge', 'dock'], Food: ['farm', 'field', 'mill', 'bake'], Homes: ['home', 'house', 'lamp'] }, BUILDABLE = Object.values(GROUPS).flat();
const TRADES = { forestry: 'Forestry', mining: 'Mining', farming: 'Farming', baking: 'Baking', craft: 'Crafts', building: 'Building' }, RANKS = ['Novice', 'Learner', 'Skilled', 'Expert', 'Master'], XP = [0, 6, 18, 40, 80];
const rank = (f, t) => { let k = 0; while (k < 4 && (f.skill[t] || 0) >= XP[k + 1]) k++; return k; };
const DAY = 300;
const NAMES = 'Edda,Tomas,Bram,Nell,Osric,Wren,Marta,Hob,Ida,Fenn,Greta,Alder,Runa,Piet,Hazel,Joss,Linnea,Dot,Rusk,Willa,Anselm,Mina,Corin,Sage'.split(',');
let folk = [], builds = [], trails = [], trees = [], decor = [], parts = [], clock = .3, age = 0, won = false, uid = 1, slow = 0, made = {}, coins = 0, market = {}, boat = { t: 150, on: 0, note: '' }, flow = {}, fire = 0;
const hearth = () => builds[0], listeners = {}, emit = (k, v) => listeners[k] && listeners[k](v);
const openAir = { mine: 1, farm: 1, field: 1, pile: 1, chest: 1, lamp: 1 }; // people walk through these
const avail = (b, r) => (b.stock[r] || 0) - (b.rsv[r] || 0), add = (o, r, n) => { o[r] = (o[r] || 0) + n; };
const near = (a, b) => Math.hypot(a.c - b.c, a.r - b.r);
const can = (f, p) => field(p.c, p.r)[ix(f.c, f.r)] >= 0, isHome = p => field(hearth().c, hearth().r)[ix(p.c, p.r)] >= 0;
// A running record of what was made and used over the last day, in ten slices
function log(r, n) { const q = flow[r] = flow[r] || { up: Array(10).fill(0), down: Array(10).fill(0) }, i = Math.floor(age / (DAY / 10)) % 10; if (n > 0) { q.up[i] += n; made[r] = 1; } else q.down[i] -= n; }
let sliced = 0; function turnSlice() { const i = Math.floor(age / (DAY / 10)); if (i === sliced) return; sliced = i; for (const r in flow) flow[r].up[i % 10] = flow[r].down[i % 10] = 0; }
const perDay = r => { const q = flow[r], a = v => v.reduce((x, y) => x + y, 0); return q ? [a(q.up), a(q.down)] : [0, 0]; };
const meals = () => (hearth().stock.bread || 0) + (hearth().stock.berry || 0) * .5;
const total = r => builds.reduce((n, b) => n + (b.done && b.type !== 'lantern' ? b.stock[r] || 0 : 0), 0) + folk.reduce((n, f) => n + (f.carry === r ? f.n : 0), 0);

function addBuilding(type, c, r, done) {
  const T = TYPES[type], b = { id: uid++, type, c, r, x: c + .5, z: r + .5, cx: c + .5, cz: r - T.d / 2, y: topOf(ix(c, r)), w: T.w, d: T.d, stock: {}, rsv: {}, inc: {}, need: { ...T.cost }, prog: done ? 1 : 0, done: !!done, want: 1, crew: 0, busy: 0, grow: 1, queue: [], auto: {}, now: null, orders: {}, crop: 0 };
  if (type === 'pile' || type === 'chest') b.cz = b.z; if (type === 'mine') { b.veins = deposits(c, r); b.left = {}; for (const k in b.veins) b.left[k] = Math.round(b.veins[k] * 1.6); b.full = Object.values(b.left).reduce((a, n) => a + n, 0); }
  if (!openAir[type]) { for (const [i] of plot(type, c, r)) block[i] = 1; bump(); } builds.push(b); return b;
}
const plot = (type, c, r) => { const { w, d } = TYPES[type], o = [], a = c - (w >> 1); for (let j = r - d; j < r; j++) for (let i = a; i < a + w; i++) o.push([ix(i, j), i, j]); return o; };
// What a quarry standing here could bring up: material -> share
function deposits(c, r) {
  const n = {}, z = r - 3; for (let dr = -5; dr <= 5; dr++) for (let dc = -5; dc <= 5; dc++) { if (Math.hypot(dc, dr) > 5.4 || !inside(c + dc, z + dr)) continue; const m = mat[ix(c + dc, z + dr)]; if (MATS[m].gives) add(n, m, 1); if (m === SOIL || m === CLAY) add(n, STONE, .22); }
  if (Math.hypot(c - HOLLOW.c, z - HOLLOW.r) < HOLLOW.in + 1) { for (const k in n) n[k] *= .15; n.glow = 50; } return n;
}
const veinTier = k => k === 'glow' ? 2 : MATS[k].tier, veinGood = k => k === 'glow' ? 'glow' : MATS[k].gives;
const veinNames = n => { const t = Object.values(n).reduce((a, b) => a + b, 0); return Object.keys(n).filter(k => n[k] / t > .04).sort((a, b) => n[b] - n[a]).map(k => k === 'glow' ? 'glowstone' : MATS[k].n).join(', '); };
const nearRiver = (c, r) => { for (let k = 2; k <= 6; k++) for (const s of [1, -1]) if (ground[ix(clamp(c + s * k, 0, W - 1), r)] < 0 && r < 112) return s; return 0; };
function canBuild(type, x, z) { // (x, z) is the middle of the plot; the door is on its south side
  const T = TYPES[type], c = Math.floor(x), r = Math.floor(z + T.d / 2 + .01), p = { c, r, x: c + .5, z: r + .5 }, bad = error => ({ ...p, y: inside(c, r) ? topOf(ix(c, r)) : 5, error }); if (!inside(c - T.w, r - T.d) || !inside(c + T.w, r + 1)) return bad('Too close to the edge');
  let lo = 1e9, hi = -1e9; const cells = [...plot(type, c, r), [ix(c, r), c, r]]; for (const [i, a, b] of cells) { if (deck[i] === deck[i]) return bad('Not on a bridge'); if (block[i]) return bad('Something stands here already'); if (ladder[i]) return bad('Not on a ladder'); if (!walk(a, b)) return bad('Needs dry, open ground'); lo = Math.min(lo, ground[i]); hi = Math.max(hi, ground[i]); }
  if (hi - lo > (type === 'lamp' ? 1.2 : openAir[type] ? 2.4 : 1.7)) return bad('Too sloped here');
  for (const b of builds) { if (b.type === 'pile' && type !== 'mine') continue; const B = TYPES[b.type], gap = type === 'lamp' || b.type === 'lamp' ? 0 : 1; if (Math.abs(b.cx - p.x) < (B.w + T.w) / 2 + gap - .6 && r - T.d - gap < b.r + 1 && b.r - B.d - gap < r + 1) return bad('Too close to the ' + B.name.toLowerCase()); }
  for (const t of trails) for (const q of t.cells) if (Math.abs(q[0] + .5 - p.x) <= T.w / 2 && q[1] < r && q[1] >= r - T.d) return bad('A trail is planned here');
  if (type === 'dock' && !nearRiver(c, r - 2)) return bad('Place it on the river bank');
  if (type === 'mine') { const v = deposits(c, r), s = veinNames(v); if (!s) return bad('Nothing worth digging here'); return { ...bad(''), note: 'In reach: ' + s }; }
  return bad('');
}
function placeBuilding(type, p) { // the plot is cleared and levelled first
  const cells = [...plot(type, p.c, p.r), [ix(p.c, p.r)]], on = new Set(cells.map(q => q[0])); trees = trees.filter(t => { if (!on.has(ix(t.c, t.r))) return true; if (t.g >= 1) add(hearth().stock, 'log', 1); return false; });
  if (type !== 'lamp') { const y = cells.reduce((a, [i]) => a + ground[i], 0) / cells.length; for (const [i] of cells) setGround(i, openAir[type] ? lerp(ground[i], y, .55) : y); bump(); }
  shaped++; return addBuilding(type, p.c, p.r);
}
function addTrail(plan) { const t = { id: uid++, cells: plan.cells, i: 0, used: 0, laid: 0, usedL: 0, need: plan.need, stock: {}, rsv: {}, inc: {}, crew: 0, c: plan.start.c, r: plan.start.r, from: plan.start, t: 0, dust: {} }; trails.push(t); return t; }
function refund(t) { const h = hearth().stock; add(h, 'plank', Math.max(0, (t.stock.plank || 0) - t.used)); add(h, 'ladder', Math.max(0, (t.stock.ladder || 0) - t.usedL)); }
function cancelTrail(t) { t.gone = true; refund(t); trails = trails.filter(x => x !== t); }
function removeBuilding(b) {
  b.gone = true; const h = hearth().stock; for (const r in b.stock) add(h, r, b.stock[r]); if (b.done) for (const r in TYPES[b.type].cost) add(h, r, Math.floor(TYPES[b.type].cost[r] / 2)); builds = builds.filter(x => x !== b);
  for (const f of folk) if (f.job === b) { f.job = null; f.pin = false; } if (!openAir[b.type]) { for (const [i] of plot(b.type, b.c, b.r)) block[i] = 0; bump(); } shaped++; puff(b.cx, b.y + 1, b.cz, 18, '#b9a58a', 3);
}
function dropGood(c, r, k, n) { // onto the nearest heap, or a new one
  let p = builds.find(b => b.type === 'pile' && near(b, { c, r }) < 7); if (!p) p = addBuilding('pile', c, r, true); add(p.stock, k, n); log(k, n);
}

function addFolk(c, r, name) {
  const n = folk.length, used = new Set(folk.map(f => f.name));
  const f = { id: uid++, name: name || NAMES.find(x => !used.has(x)) || 'Settler ' + n, look: n, seed: hash(n * 7.7 + 3), c, r, x: c + .5, z: r + .5, y: topOf(ix(c, r)), yaw: hash(n) * 6, role: 'any', job: null, pin: false, shy: null, task: null, carry: null, n: 0, pick: null, axe: 0, barrow: false, wait: 0, love: 0, moving: 0, p: 0, over: 0, food: .7 + hash(n * 2.2) * .3, rest: .6 + hash(n * 5.2) * .4, skill: {}, hammer: 0, scythe: 0, inside: null, next: null };
  folk.push(f); return f;
}
function puff(x, y, z, n, col, w = 1) { for (let i = 0; i < n && parts.length < 260; i++) parts.push({ x: x + (Math.random() - .5) * w, y: y + Math.random() * .4, z: z + (Math.random() - .5) * w, vx: (Math.random() - .5) * 1.6, vy: Math.random() * 1.8 + .3, vz: (Math.random() - .5) * 1.6, t: 1, s: .05 + Math.random() * .1, col }); }
// The first open cell beside something, nearest its south-east, and the way to turn once there
function beside(p, f) { for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1]]) { const q = { c: p.c + a, r: p.r + b }; if (walk(q.c, q.r) && can(f, q)) return q; } return null; }

/* A task is a list of steps: {go}, {work, act}, {do}, {site}, {trail}. */
function drop(f) { const t = f.task; f.task = null; f.act = null; if (t) { t.undo && t.undo(); if (f.carry) { add(hearth().stock, f.carry, f.n); f.carry = null; } } }
function haul(f, r, src, dst, want) {
  const n = Math.max(1, Math.min(f.barrow ? 8 : HEAVY[r] ? 2 : 4, avail(src, r), want)); add(src.rsv, r, n); add(dst.inc, r, n); let took = false, gave = false;
  f.task = { refs: [src, dst], says: `Carrying ${GOODS[r].toLowerCase()} to ${dst.cells ? 'a trail' : 'the ' + TYPES[dst.type].name.toLowerCase()}`,
    undo() { if (!took) add(src.rsv, r, -n); if (!gave) add(dst.inc, r, -n); },
    steps: [{ go: src }, { do() { took = true; add(src.rsv, r, -n); add(src.stock, r, -n); f.carry = r; f.n = n; } }, { go: dst }, { do() { gave = true; add(dst.inc, r, -n); add(dst.stock, r, n); f.carry = null; } }] };
}
const gives = (b, r) => { const t = TYPES[b.type]; return b.type === 'hearth' || b.type === 'pile' || (b.type === 'dock' ? !(b.orders[r] < 0) : t.station ? !(b.now && recipe(b.now).in[r]) : !(t.in && t.in[r])); };
function source(f, r, dst) { let best = null, bd = 1e9; for (const b of builds) if (b !== dst && b.done && b.type !== 'lantern' && gives(b, r) && avail(b, r) > 0 && can(f, b)) { const d = near(b, dst) + near(f, b) * .5; if (d < bd) { bd = d; best = b; } } return best; }
function supply(f, site, lim) { if (!can(f, site)) return false; for (const r in lim) { const w = lim[r] - (site.stock[r] || 0) - (site.inc[r] || 0); if (w > 0) { const s = source(f, r, site); if (s) { haul(f, r, s, site, w); return true; } } } return false; }
const full = s => Object.keys(s.need).every(r => (s.stock[r] || 0) >= s.need[r]);
const tip = t => t.i ? { c: t.cells[t.i - 1][0], r: t.cells[t.i - 1][1] } : t.from;
const tierNeed = t => t.i < t.cells.length ? cuts(t.cells[t.i]).reduce((m, q) => q[1] > .3 ? Math.max(m, MATS[mat[q[0]]].tier) : m, 0) : 0;
const pickIn = tier => { for (let k = Math.max(1, tier); k <= 3; k++) if (avail(hearth(), 'pick' + k) > 0) return k; return 0; };
const tierOf = f => f && f.pick ? f.pick.t : 0;
function lacks(t, f) { // what holds this trail up right now, or null
  const k = t.cells[t.i]; if (!k) return null; if (k[3] === 'plank' && (t.stock.plank || 0) < Math.ceil((t.laid + 1) / 1.5)) return 'plank'; if (k[3] === 'rung' && (t.stock.ladder || 0) < t.usedL + k[4]) return 'ladder';
  const n = tierNeed(t); return n > tierOf(f) && !pickIn(n) ? 'pick' + n : null;
}
function fetchPick(f, tier, then) { // the steps to swap for a good enough pick at the hearth
  const k = pickIn(tier); if (!k || !can(f, hearth())) return false; const g = 'pick' + k, h = hearth(); add(h.rsv, g, 1); let took = false;
  f.task = { refs: [], says: 'Fetching a ' + PICK[k].n, undo() { if (!took) add(h.rsv, g, -1); then && then(); }, steps: [{ go: h }, { do() { took = true; add(h.rsv, g, -1); add(h.stock, g, -1); f.pick = { t: k, n: PICK[k].uses }; then && then(); } }] }; return true;
}
function wear2(f, n) { if (!f.pick || (f.pick.n -= n) > 0) return; log('pick' + f.pick.t, -1); emit('say', `${f.name}’s ${PICK[f.pick.t].n} wore out`); f.pick = null; }

/* ---------- crafting ---------- */
const stationFor = id => builds.find(b => b.type === recipe(id).at && b.done);
const canPay = r => Object.keys(r.in).every(k => avail(hearth(), k) >= r.in[k]);
// Orders reach down the chain: ask for a steel pick and the kiln and smithy make the parts that are missing
let wanted = new Set();
function chase() {
  wanted = new Set(); const need = {}, seen = {};
  const ask = (r, n, d) => { need[r] = (need[r] || 0) + n; const short = need[r] - total(r) - (seen[r] || 0); if (short <= 0 || d > 6) return; const q = recipe(r); if (!q) return; const k = Math.ceil(short / q.n); seen[r] = (seen[r] || 0) + k * q.n; if (r !== 'lens') wanted.add(r); for (const i in q.in) ask(i, q.in[i] * k, d + 1); };
  for (const b of builds) { for (const id of b.queue) for (const i in recipe(id).in) ask(i, recipe(id).in[i], 0); if (!b.done && b.type !== 'chest' && isHome(b)) for (const r in b.need) if (r !== 'lens') ask(r, Math.max(0, b.need[r] - (b.stock[r] || 0) - (b.inc[r] || 0)), 0); }
}
function order(b) {
  if (b.now) { const r = recipe(b.now); if (!b.crafting && b.type !== 'hearth' && Object.keys(r.in).some(k => (b.stock[k] || 0) + (b.inc[k] || 0) < r.in[k] && total(k) < r.in[k])) b.now = null; else return r; }
  const q = b.queue.findIndex(id => canPay(recipe(id))); if (q >= 0) { b.now = b.queue.splice(q, 1)[0]; return recipe(b.now); }
  const short = trails.reduce((n, t) => n + Math.max(0, (t.need.ladder || 0) - (t.stock.ladder || 0) - (t.inc.ladder || 0)), 0); // trails ask for their own ladders
  if (b.type === 'bench' && short > avail(hearth(), 'ladder') && canPay(recipe('ladder'))) { b.now = 'ladder'; return recipe('ladder'); }
  const w = RECIPES.find(r => r.at === b.type && wanted.has(r.id) && canPay(r)); if (w) { b.now = w.id; return w; }
  const a = RECIPES.find(r => r.at === b.type && b.auto[r.id] && total(r.id) < b.auto[r.id] && canPay(r)); if (a) { b.now = a.id; return a; } return null;
}
function craft(f) {
  for (const b of builds) if (b.done && !b.crafting && (b.type === 'hearth' || TYPES[b.type].station) && can(f, b)) {
    const r = order(b); if (!r) continue; if (!Object.keys(r.in).every(k => avail(b, k) >= r.in[k])) { if (b.type === 'hearth') b.now = null; continue; }
    for (const k in r.in) add(b.rsv, k, r.in[k]); b.crafting = true; b.who = f; b.part = 0; let spent = false;
    f.task = { refs: [b], says: 'Making ' + GOODS[r.id].toLowerCase(), craft: b, undo() { b.crafting = false; b.who = null; if (!spent) for (const k in r.in) add(b.rsv, k, -r.in[k]); },
      steps: [{ go: b }, { work: r.sec, act: b.type === 'kiln' ? 'tend' : 'hammer', trade: 'craft', tick(k) { b.busy = .3; b.part = k; } }, { do() { spent = true; b.crafting = false; b.who = null; b.now = null; for (const k in r.in) { add(b.rsv, k, -r.in[k]); add(b.stock, k, -r.in[k]); log(k, -r.in[k]); } add(b.stock, r.id, r.n); log(r.id, r.n); emit('sound', 'make'); if (!b.auto[r.id]) emit('say', `Made ${GOODS[r.id].toLowerCase()}`); } }] }; return true;
  } return false;
}

const madeName = id => id === 'coal' ? 'charcoal' : GOODS[id].toLowerCase();
function cancelCraft(b, i) { // an order by its place in the queue, or what is on the bench now
  if (i !== undefined && i !== 'now') { b.queue.splice(i, 1); return; } const f = b.who; if (f && f.task && f.task.craft === b) drop(f); b.now = null; b.crafting = false;
}
// Everything ordered or under way, for the list on screen
function making() {
  const o = []; for (const b of builds) if (b.done && (b.type === 'hearth' || TYPES[b.type].station)) {
    if (b.now) { const r = recipe(b.now), no = Object.keys(r.in).filter(k => (b.stock[k] || 0) < r.in[k]); o.push({ b, id: b.now, i: 'now', part: b.crafting ? b.part || 0 : 0, state: b.crafting && b.busy > 0 ? 'work' : 'wait', text: b.crafting ? b.busy > 0 ? `${b.who ? b.who.name : 'Someone'} is making it` : `${b.who ? b.who.name : 'Someone'} is on the way` : no.length ? 'Fetching ' + no.map(k => GOODS[k].toLowerCase()).join(', ') : 'Waiting for a free helper' }); }
    b.queue.forEach((id, i) => { const r = recipe(id), no = Object.keys(r.in).filter(k => avail(hearth(), k) < r.in[k]); o.push({ b, id, i, part: 0, state: no.length ? 'short' : 'next', text: no.length ? `Needs ${no.map(k => `${r.in[k]} ${GOODS[k].toLowerCase()}${wanted.has(k) ? ' (being made)' : ''}`).join(', ')}` : 'Next in line' }); });
  } return o;
}

/* ---------- jobs ---------- */
const crewOf = b => folk.filter(f => f.job === b);
const jobName = f => f.job ? TYPES[f.job.type].job : f.role === 'carrier' ? 'Carrier' : f.role === 'builder' ? 'Builder' : 'Helper';
function assign(f, to) { // to: 'any', 'carrier', 'builder', or a workplace
  if (f.job && f.job !== to) { const b = f.job; f.job = null; if (f.pin && !crewOf(b).some(o => o.pin)) b.want = Math.max(1, crewOf(b).length); f.shy = b; }
  if (typeof to === 'string') { f.role = to; f.pin = false; } else { const crew = crewOf(to).filter(o => o !== f); if (crew.length >= 2) { const o = crew.find(o => !o.pin) || crew[0]; o.job = null; o.pin = false; o.shy = to; } f.role = 'any'; f.job = to; f.pin = true; f.shy = null; to.want = Math.max(to.want, crewOf(to).length); }
  if (f.task && !f.carry && !f.inside) drop(f); f.wait = 0;
}

function takeGear(f, g, uses) { const h = hearth(); if (!can(f, h)) return false; add(h.rsv, g, 1); let took = false; f.task = { refs: [], says: 'Fetching ' + (g === 'axe' ? 'an axe' : 'a ' + g), undo() { if (!took) add(h.rsv, g, -1); }, steps: [{ go: h }, { do() { took = true; add(h.rsv, g, -1); add(h.stock, g, -1); log(g, -1); f[g] = uses; } }] }; return true; }
function learn(f, t, n) { const a = rank(f, t); f.skill[t] = (f.skill[t] || 0) + n; const b = rank(f, t); if (b > a && b > 1) emit('say', `${f.name} is now ${b === 3 ? 'an' : 'a'} ${RANKS[b].toLowerCase()} hand at ${TRADES[t].toLowerCase()}`); }
const dark = f => nightNow() > .5 && !builds.some(b => (b.type === 'lamp' || b.type === 'hearth') && b.done && Math.hypot(b.x - f.x, b.z - f.z) < 9.5);
const nightNow = () => clock < .2 ? 1 - clamp((clock - .12) / .1, 0, 1) : clamp((clock - .74) / .1, 0, 1);
const pace = f => (f.food < .08 ? .65 : 1) * (f.rest < .08 ? .7 : 1) * (f.dim ? .75 : 1);

/* ---------- eating and sleeping ---------- */
function bedOf(f) { let i = folk.indexOf(f); for (const b of builds) if (b.done && TYPES[b.type].beds) { if (i < TYPES[b.type].beds) return b; i -= TYPES[b.type].beds; } return hearth(); }
function needs(f) {
  const h = hearth(); if (f.food < .4 && can(f, h)) { const g = ['bread', 'berry'].find(g => avail(h, g) > 0); if (g) { add(h.rsv, g, 1); let took = false; f.task = { refs: [], says: 'Going for a meal', undo() { if (!took) add(h.rsv, g, -1); }, steps: [{ go: h }, { do() { took = true; add(h.rsv, g, -1); add(h.stock, g, -1); log(g, -1); f.snack = g; f.task.says = 'Eating ' + GOODS[g].toLowerCase(); } }, { work: 3, act: 'eat' }, { do() { f.food = Math.min(1, f.food + MEAL[g]); f.snack = null; } }] }; return true; } }
  if (f.rest < .25 || (nightNow() > .6 && f.rest < .55)) { let b = bedOf(f); if (!can(f, b)) b = h; if (!can(f, b)) return false;
    f.task = { refs: [b], says: 'Going to bed', undo() { f.inside = null; }, steps: [{ go: b }, { do() { f.inside = b; f.task.says = 'Asleep'; fire += b.type === 'house' ? .15 : .3; f.cold = false; if (fire >= 1) { if (avail(h, 'firewood') > 0) { fire -= 1; add(h.stock, 'firewood', -1); log('firewood', -1); } else f.cold = true; } } }, { work: 24, act: 'sleep' }, { do() { f.inside = null; f.rest = f.cold ? .6 : 1; fire = Math.min(fire, 3); } }] }; return true; }
  return false;
}

function workAt(f, b) { // one round of a workshop's trade
  const T = TYPES[b.type]; if (!can(f, b)) return false; const h = hearth();
  if (b.type === 'wood') {
    if ((b.stock.log || 0) >= 6 || (h.stock.log || 0) >= ENOUGH.log) return false;
    if (f.axe <= 0 && avail(h, 'axe') > 0 && takeGear(f, 'axe', 30)) return true;
    let best = null, bd = 24, by = null; for (const t of trees) if (t.g >= 1 && !t.claim) { const d = Math.hypot(t.x - b.x, t.z - b.z); if (d < bd) { const q = beside(t, f); if (q) { bd = d; best = t; by = q; } } } if (!best) return false;
    best.claim = true; f.task = { refs: [b], says: 'Felling a tree', undo() { best.claim = false; best.shake = 0; }, steps: [{ go: by }, { work: f.axe > 0 ? 4 : 8, act: 'chop', at: best, trade: 'forestry', tick() { best.shake = 1; } }, { do() { best.g = 0; best.fell = age; best.away = Math.atan2(best.x - f.x, best.z - f.z); best.claim = false; best.shake = 0; f.axe--; f.carry = 'log'; f.n = 2; puff(best.x, best.y + 2.6, best.z, 16, '#6f8a4a', 2); emit('sound', 'chop'); } }, { go: b }, { do() { f.carry = null; add(b.stock, 'log', 2); log('log', 2); } }] }; return true;
  }
  if (b.type === 'mine') {
    const open = t => Object.keys(b.veins).filter(k => b.left[k] > 0 && veinTier(k) <= t && (h.stock[veinGood(k)] || 0) < ENOUGH[veinGood(k)]); let best = pickIn(1) ? 3 : 0; while (best > 0 && avail(h, 'pick' + best) <= 0) best--;
    if (best > tierOf(f) && (tierOf(f) === 0 || open(best).length > open(tierOf(f)).length)) return fetchPick(f, best);
    const ks = open(tierOf(f)); if (!ks.length || Object.values(b.stock).reduce((a, n) => a + n, 0) >= 8) return false;
    let sum = ks.reduce((a, k) => a + b.veins[k], 0) * Math.random(), pick = ks[0]; for (const k of ks) { sum -= b.veins[k]; if (sum <= 0) { pick = k; break; } } const g = veinGood(pick);
    f.task = { refs: [b], says: 'Digging out ' + GOODS[g].toLowerCase(), steps: [{ go: spotIn(b, f) }, { work: 8 - 1.6 * tierOf(f), act: 'dig', trade: 'mining', tick() { b.busy = .3; } }, { do() { const n = Math.min(2, b.left[pick]); b.left[pick] -= n; add(b.stock, g, n); log(g, n); sink(b); if (!Object.keys(b.left).some(k => b.left[k] > 0)) emit('say', 'A quarry is worked out'); if (veinTier(pick)) wear2(f, 3); emit('sound', 'tap'); } }] }; return true;
  }
  if (b.type === 'field') {
    if (b.crop > 0 && b.crop < 1 || (b.stock.grain || 0) >= 9) return false; const cut = b.crop >= 1; if (cut && f.scythe <= 0 && avail(h, 'scythe') > 0 && takeGear(f, 'scythe', 12)) return true;
    if (!cut && (h.stock.grain || 0) >= ENOUGH.grain) return false;
    const rows = [-4, -2, 0, 2, 4].map((k, i) => ({ c: b.c + k, r: b.r - (i % 2 ? 5 : 2) })).filter(p => can(f, p)); if (!rows.length) return false; if (f.c > b.c) rows.reverse(); // along the field, a few paces at a time
    f.task = { refs: [b], says: cut ? 'Cutting the wheat' : 'Sowing the field', steps: [...rows.flatMap((p, i) => [{ go: p }, { work: (cut && f.scythe <= 0 ? 12 : 6) / rows.length, act: cut ? 'reap' : 'tend', trade: i ? null : 'farming', tick(k) { b.busy = .3; if (cut) b.cut = (i + k) / rows.length; } }]), { do() { b.cut = 0; if (cut) { b.crop = 0; f.scythe--; add(b.stock, 'grain', T.n); log('grain', T.n); } else b.crop = .01; } }], undo() { b.cut = 0; } }; return true;
  }
  if ((b.stock[T.out] || 0) >= 6 || (h.stock[T.out] || 0) >= ENOUGH[T.out]) return false; for (const r in T.in) if (avail(b, r) < T.in[r]) return false;
  for (const r in T.in) add(b.rsv, r, T.in[r]); let ate = false;
  f.task = { refs: [b], says: { saw: 'Sawing planks', farm: 'Tending the berries', bake: 'Baking bread', mill: 'Grinding flour' }[b.type], undo() { if (!ate) for (const r in T.in) add(b.rsv, r, -T.in[r]); },
    steps: [{ go: b.type === 'farm' ? spotIn(b, f) : b }, { work: T.sec, act: T.act || 'hammer', trade: T.trade, tick(k) { b.busy = .3; b.grow = k; } }, { do() { ate = true; for (const r in T.in) { add(b.rsv, r, -T.in[r]); add(b.stock, r, -T.in[r]); log(r, -T.in[r]); } add(b.stock, T.out, T.n); log(T.out, T.n); emit('sound', 'make'); } }] }; return true;
}
function labour(f) {
  for (const b of builds) if (b.type === 'chest' && !b.done && !b.crew && can(f, b)) { b.crew = 1; f.task = { refs: [b], says: 'Opening a buried chest!', undo() { b.crew = 0; }, steps: [{ go: b }, { work: 2.5, act: 'hammer' }, { do() { const h = hearth().stock; add(h, 'iron', 2); add(h, 'glass', 2); add(h, 'bread', 6); coins += 20; puff(b.x, b.y + .6, b.z, 24, '#d9b45a'); emit('say', 'The buried chest held 2 iron, 2 glass, 6 loaves and 20 coins'); emit('sound', 'win'); builds = builds.filter(x => x !== b); } }] }; return true; }
  for (const t of trails) if (t.crew < 2 && !lacks(t, f) && can(f, tip(t))) { if (tierNeed(t) > tierOf(f)) { t.crew++; if (fetchPick(f, tierNeed(t), () => { t.crew--; })) return true; t.crew--; continue; } t.crew++; f.task = { refs: [t], says: 'Making a trail', undo() { t.crew--; }, steps: [{ trail: t }] }; return true; }
  for (const b of builds) if (!b.done && b.type !== 'chest' && b.crew < 2 && full(b) && can(f, b)) { if (f.hammer <= 0 && avail(hearth(), 'hammer') > 0 && takeGear(f, 'hammer', 8)) return true; b.crew++; f.task = { refs: [b], says: 'Building the ' + TYPES[b.type].name.toLowerCase(), undo() { b.crew--; }, steps: [{ go: siteOf(b, f) }, { site: b }] }; return true; }
  return false;
}
// Somewhere to stand inside an open plot, and around a building site
function spotIn(b, f) { const n = b.d - 2; for (let k = 0; k < 8; k++) { const q = { c: b.c - (b.w >> 1) + 1 + Math.floor(Math.random() * (b.w - 2)), r: b.r - 2 - Math.floor(Math.random() * n) }; if (can(f, q)) return q; } return b; }
function siteOf(b, f) { const w = (b.w >> 1) + 1, o = [{ c: b.c - w, r: b.r - 1 }, { c: b.c + w, r: b.r - 2 }, { c: b.c + 1, r: b.r }, { c: b.c - 1, r: b.r }].filter(q => walk(q.c, q.r) && can(f, q)); return !openAir[b.type] && o.length ? o[(b.crew + b.id) % o.length] : b; }
function sink(b) { // a quarry gets deeper as it is dug out
  const left = Object.values(b.left).reduce((a, n) => a + n, 0), deep = .35 + 1.75 * Math.sqrt(1 - left / Math.max(1, b.full)); if (b.deep && deep - b.deep < .08) return; b.deep = deep;
  for (const [i, c, r] of plot(b.type, b.c, b.r)) { const u = Math.min(c - (b.c - 3), b.c + 3 - c, r - (b.r - 6), b.r - 1 - r), y = b.y - Math.min(deep, .1 + (u + .5) * .74); if (ground[i] > y) { setGround(i, y); wear[i] = 1; } } bump();
}
function carrying(f) {
  const h = hearth();
  if (f.role === 'carrier' && !f.barrow && avail(h, 'barrow') > 0) { add(h.stock, 'barrow', -1); f.barrow = true; }
  for (const t of trails) if (supply(f, t, t.need)) return true;
  for (const b of builds) if (!b.done && b.type !== 'chest' && b.type !== 'lantern' && supply(f, b, b.need)) return true;
  for (const b of builds) if (b.done) { const T = TYPES[b.type]; if (T.station) { const r = order(b); if (r && supply(f, b, r.in)) return true; } else if (T.in) { const lim = {}; for (const r in T.in) lim[r] = T.in[r] * 2; if (supply(f, b, lim)) return true; } }
  for (const b of builds) if (!b.done && b.type === 'lantern' && supply(f, b, b.need)) return true;
  for (const b of builds) if (b.type === 'dock' && b.done) { const lim = {}; for (const r in b.orders) if (b.orders[r] < 0) lim[r] = -b.orders[r]; if (supply(f, b, lim)) return true; }
  let best = null, n = 0, good; for (const b of builds) if (b.done && b !== h && b.type !== 'lantern') for (const r in b.stock) if (gives(b, r) && avail(b, r) > 0 && avail(b, r) + (TYPES[b.type].station ? 20 : 0) > n && can(f, b)) { n = avail(b, r) + (TYPES[b.type].station ? 20 : 0); // finished gear comes home first
      best = b; good = r; } if (best) { haul(f, good, best, h, 9); return true; }
  // never let a village run dry of wood
  if (total('log') + total('plank') < 4 && !builds.some(b => b.type === 'wood' && b.done) && !folk.some(o => o.task && o.task.twig)) {
    const a = Math.random() * 6.3, p = snap(h.x + Math.cos(a) * 12, h.z + Math.sin(a) * 12, 4); if (p && can(f, p)) { f.task = { twig: true, refs: [], says: 'Gathering fallen wood', steps: [{ go: p }, { work: 4, act: 'tend' }, { do() { f.carry = 'log'; f.n = 1; } }, { go: h }, { do() { f.carry = null; add(h.stock, 'log', 1); } }] }; return true; }
  }
  // and loose fieldstones make the first pick, or replace a lost one
  if (total('stone') < 2 && !pickIn(1) && !folk.some(o => o.pick) && !folk.some(o => o.task && o.task.twig)) {
    const p = snap(74 + Math.random() * 4 - 2, 60 + Math.random() * 4 - 2, 4); if (p && can(f, p)) { f.task = { twig: true, refs: [], says: 'Gathering fieldstones', steps: [{ go: p }, { work: 4, act: 'tend' }, { do() { f.carry = 'stone'; f.n = 2; } }, { go: h }, { do() { f.carry = null; add(h.stock, 'stone', 2); log('stone', 2); } }] }; return true; }
  }
  return false;
}
const fire0 = () => ({ x: hearth().x - 5, z: hearth().z + 1.5 }); // the campfire, where everybody waits
function rest(f) { // nobody marches off: with nothing to do they go home and sit by the fire
  const i = folk.indexOf(f), F = fire0(), n = i < 8 ? 8 : 14, a = (i % n) / n * 6.283 + .5, d = i < 8 ? 2 : 3.4, seat = snap(F.x + Math.cos(a) * d, F.z + Math.sin(a) * d, 1.5);
  if (seat && can(f, seat)) f.task = { idle: true, refs: [], says: 'Resting by the fire', steps: [...(f.c !== seat.c || f.r !== seat.r ? [{ go: seat }] : []), { work: 2.5, act: 'sit', at: F }] };
  else f.task = { idle: true, refs: [], says: isHome(f) ? 'Resting' : 'Waiting for a trail home', steps: [{ work: 1.5, act: 'sit' }] };
}
function think(f) {
  if (won && age - won < 14) { f.task = { idle: true, refs: [], says: 'Celebrating', steps: [{ work: 1.5, act: 'cheer' }] }; return; }
  if (needs(f)) return;
  if (f.job && workAt(f, f.job)) return;
  if (f.role !== 'carrier' && (labour(f) || craft(f))) return;
  if (f.role !== 'builder' && carrying(f)) return;
  rest(f);
}
function step(f, dt) { // move toward the current goal; true on arrival, null when there is no way
  const goal = f.task.steps[0].go; if (!f.next) {
    if (f.c === goal.c && f.r === goal.r) return true;
    const d = field(goal.c, goal.r), k = ix(f.c, f.r), here = d[k]; if (here < 0) return null; let best = 1e9;
    for (const [a, b] of ROUND) { const c = f.c + a, r = f.r + b, n = ix(c, r); if (d[n] < 0 || d[n] >= here) continue; const w = cost(k, f.c, f.r, c, r); if (!w) continue; const v = d[n] + w + (f.way === a + b * 3 ? 0 : .4); if (v < best) { best = v; f.next = { c, r, w: a + b * 3 }; } }
    if (!f.next) return null; f.way = f.next.w; f.p = 0; const n = ix(f.next.c, f.next.r); if (Math.abs(topOf(n) - topOf(k)) > STEEP + .3 && ladder[n] && ladder[k]) f.next.up = Math.abs(topOf(n) - topOf(k)) + 1;
  }
  return glide(f, dt), false;
}
const PACE = 2.5; // metres a second, a brisk walk
function glide(f, dt) {
  const n = f.next, k = ix(n.c, n.r), y0 = f.next.y0 === undefined ? f.next.y0 = f.y : f.next.y0, x0 = f.next.x0 === undefined ? f.next.x0 = f.x : f.next.x0, z0 = f.next.z0 === undefined ? f.next.z0 = f.z : f.next.z0, x1 = n.c + .5, z1 = n.r + .5, y1 = topOf(k), far = n.up || Math.hypot(x1 - x0, z1 - z0) || .01;
  f.moving = 1; f.p += dt * PACE * (f.carry && !f.barrow ? .88 : 1) * (f.task && f.task.idle ? .72 : 1) * (wear[k] > .6 ? 1.12 : 1) * pace(f) / far * (n.up ? .55 : 1);
  if (f.p >= 1) { f.c = n.c; f.r = n.r; f.x = x1; f.z = z1; f.y = y1; f.climb = 0; f.next = null; if (wear[k] < 1 && deck[k] !== deck[k]) { const w = wear[k]; wear[k] = Math.min(1, w + .012); if ((w * 12 | 0) !== (wear[k] * 12 | 0)) reshaped.push(k); } return; }
  if (n.up) { // up or down a ladder: over to the foot of it, along the rungs, then off
    const rise = y1 > y0, q = clamp((f.p - .12) / .76, 0, 1), side = rise ? .3 : .7, u = f.p < .12 ? f.p / .12 * side : f.p > .88 ? lerp(side, 1, (f.p - .88) / .12) : side; f.x = lerp(x0, x1, u); f.z = lerp(z0, z1, u); f.y = lerp(y0, y1, q); f.climb = f.p > .08 && f.p < .92 ? 1 : 0; f.turn = Math.atan2(x1 - x0, z1 - z0) + (rise ? 0 : Math.PI);
  } else { f.climb = 0; f.x = lerp(x0, x1, f.p); f.z = lerp(z0, z1, f.p); f.y = lerp(y0, y1, f.p); f.turn = Math.atan2(x1 - x0, z1 - z0); }
}
const look = (f, x, z) => { if (Math.hypot(x - f.x, z - f.z) > .05) f.turn = Math.atan2(x - f.x, z - f.z); };
const FACE = { hearth: 1.57, bench: 1.57, kiln: 1.57, forge: 1.57, saw: 1.57, bake: 1.57, mill: 1.57 };
function updateFolk(f, dt) {
  f.food = Math.max(0, f.food - dt / DAY); if (!f.inside) f.rest = Math.max(0, f.rest - dt / (DAY * 1.15)); f.moving = 0; f.love = Math.max(0, f.love - dt);
  if (!f.next && !walk(f.c, f.r)) { const q = snap(f.x, f.z, 9) || hearth(); f.next = { c: q.c, r: q.r }; f.p = 0; } // something now stands here: step aside
  const t = f.task; if (!t) { if (f.next) return glide(f, dt); f.wait -= dt; if (f.wait <= 0) { f.wait = .3; think(f); } else f.act = null; return; }
  if (t.refs.some(b => b.gone)) return drop(f);
  const st = t.steps[0], end = () => { t.steps.shift(); if (!t.steps.length) { f.task = null; f.wait = 0; } }; f.act = null;
  if (!st) { f.task = null; return; }
  if (f.next && !st.go) return glide(f, dt);
  if (st.go) { const ok = step(f, dt); if (ok) end(); else if (ok === null) { drop(f); f.wait = 1; } }
  else if (st.do) { st.do(); end(); }
  else if (st.work) { const b = t.refs[0]; if (st.at) look(f, st.at.x, st.at.z); else if (!st.t && b && FACE[b.type]) f.turn = FACE[b.type]; else if (!st.t && st.act === 'dig') f.turn = Math.random() * 6.28; st.t = (st.t || 0) + dt * (st.trade ? pace(f) * (1 + rank(f, st.trade) * .12) : 1); f.act = st.act; st.tick && st.tick(clamp(st.t / st.work, 0, 1)); if (st.t >= st.work) { if (st.trade) learn(f, st.trade, 1); end(); } }
  else if (st.site) {
    const b = st.site; if (b.done) { b.crew--; f.task = null; return; } look(f, b.cx, b.cz); f.act = 'hammer'; b.prog += dt / (b.type === 'lamp' ? 3 : 11) * pace(f) * (1 + rank(f, 'building') * .12) * (f.hammer > 0 ? 1.5 : 1); if (Math.random() < dt * 2) puff(b.cx + (Math.random() - .5) * b.w, b.y + .4, b.z - .6, 1, '#b9a58a');
    if (b.prog >= 1) { b.prog = 1; b.done = true; f.hammer--; learn(f, 'building', 3); for (const r in b.need) log(r, -b.need[r]); b.stock = {}; b.rsv = {}; b.inc = {}; puff(b.cx, b.y + 1, b.cz, 20, '#b9a58a', b.w); if (b.type === 'mine') sink(b); if (b.type === 'lantern') { won = age; emit('win'); } else { emit('say', TYPES[b.type].name + ' is ready'); emit('sound', 'done'); } }
  } else if (st.trail) {
    const T = st.trail, quit = () => { T.crew--; f.task = null; }; if (T.i >= T.cells.length || lacks(T, f) || tierNeed(T) > tierOf(f)) return quit();
    const p = tip(T); if (near(f, p) > 1.6) { t.steps.unshift({ go: { c: p.c, r: p.r } }); return; }
    const cell = T.cells[T.i], cut = cuts(cell), much = cut.reduce((s, q) => s + q[1], 0), hard = tierNeed(T), dig = much > .3; look(f, cell[0] + .5, cell[1] + .5); f.act = dig ? 'dig' : 'hammer'; T.t += dt * pace(f) * (1 + rank(f, dig ? 'mining' : 'building') * .12);
    if (T.t > (dig ? .5 + much * (.1 + hard * .06) * (1 - tierOf(f) * .15) : cell[3] === 'plank' ? .8 : cell[3] === 'rung' ? 1.2 + cell[4] * .5 : .45)) {
      T.t = 0; const from = tip(T); if (cell[3] === 'plank') { T.laid++; const u = Math.ceil(T.laid / 1.5); if (u > T.used) { log('plank', T.used - u); T.used = u; } } if (cell[3] === 'rung') { T.usedL += cell[4]; log('ladder', -cell[4]); }
      const got = applyCell(cell, from); for (const m in got) { const M = MATS[m]; if (M.gives) { add(T.dust, m, got[m]); while (T.dust[m] >= M.per) { T.dust[m] -= M.per; dropGood(T.from.c, T.from.r, M.gives, 1); } } } if (hard) wear2(f, Math.ceil(much)); learn(f, dig ? 'mining' : 'building', .3);
      T.i++; tidy(cell); puff(cell[0] + .5, cell[2] + .4, cell[1] + .5, 4, hard ? '#8f8a84' : dig ? '#7d5f45' : '#c2a06d'); emit('sound', 'tap');
      if (T.i >= T.cells.length) { trails = trails.filter(x => x !== T); refund(T); emit('say', 'Trail finished'); emit('sound', 'done'); }
    }
  }
}
function tidy([c, r]) { const n = trees.length; trees = trees.filter(t => Math.abs(t.c - c) > 1 || Math.abs(t.r - r) > 1); if (trees.length !== n) add(hearth().stock, 'log', n - trees.length); }
// A workshop with nothing useful to do lets its worker go until stocks run down
function stuffed(b, share) { const h = hearth().stock, T = TYPES[b.type], low = r => (h[r] || 0) < ENOUGH[r] * share;
  if (b.type === 'field' && b.crop > 0 && b.crop < 1) return true;
  if (b.type === 'field' && b.crop >= 1) return false;
  if (b.type !== 'mine') return !low(b.type === 'wood' ? 'log' : T.out);
  let t = pickIn(1) ? 3 : 0; while (t > 0 && avail(hearth(), 'pick' + t) <= 0) t--; for (const f of folk) if (f.job === b || share < 1 && !f.job) t = Math.max(t, tierOf(f)); b.lack = Object.values(b.left).some(n => n > 0) && !Object.keys(b.veins).some(k => b.left[k] > 0 && veinTier(k) <= t); return !Object.keys(b.veins).some(k => b.left[k] > 0 && veinTier(k) <= t && low(veinGood(k))); }
const cap = () => builds.reduce((n, b) => n + (b.done && TYPES[b.type].beds || 0), 0);

/* ---------- the river barge ---------- */
const PRICE = { log: 2, firewood: 1, plank: 2, stone: 1, clay: 1, sand: 1, coal: 3, ore: 3, lime: 3, mortar: 3, brick: 3, glass: 7, bloom: 8, iron: 8, steel: 18, berry: 2, grain: 2, flour: 3, bread: 4, ladder: 2, torch: 2, pick1: 5, pick2: 18, pick3: 45, axe: 5, hammer: 13, scythe: 13, barrow: 17, glow: 14 };
const EVERY = 240, STAY = 45, rate = r => market[r] || 1, sellAt = r => Math.max(1, Math.round(PRICE[r] * rate(r))), buyAt = r => Math.ceil(PRICE[r] * rate(r) * 1.4) + 1;
function barge(dt) {
  const d = builds.find(b => b.type === 'dock' && b.done); boat.t -= dt; if (boat.on > 0) { boat.on -= dt; return; } if (boat.t > 0) return;
  boat.t = EVERY; for (const r in PRICE) market[r] = clamp(rate(r) + (1 - rate(r)) * .45 + (Math.random() - .5) * .3, .35, 1.8); if (!d) return; boat.on = STAY; let got = 0, paid = 0;
  for (const r in d.orders) if (d.orders[r] < 0) { let n = Math.min(-d.orders[r], avail(d, r)); while (n-- > 0) { got += sellAt(r); add(d.stock, r, -1); log(r, -1); d.orders[r]++; market[r] = Math.max(.35, rate(r) - .035); } } coins += got;
  for (const r in d.orders) while (d.orders[r] > 0 && coins >= buyAt(r)) { paid += buyAt(r); coins -= buyAt(r); add(d.stock, r, 1); log(r, 1); d.orders[r]--; market[r] = Math.min(1.8, rate(r) + .035); }
  for (const r in d.orders) if (!d.orders[r]) delete d.orders[r]; boat.note = got || paid ? `Last barge: earned ${got}, spent ${paid}.` : 'The last barge left with nothing. Place an order.'; emit('say', got || paid ? `The barge is here. Earned ${got} and spent ${paid} coins` : 'The barge is here, but there was nothing to trade'); emit('sound', 'done');
}
// Why a workshop is or is not working, in words
function status(b) {
  const T = TYPES[b.type], h = hearth(); if (!b.done) { if (!isHome(b)) return ['bad', 'Your folk can’t get here yet. Make a trail.']; if (b.type === 'chest') return ['ok', 'Someone is on the way.']; const m = Object.keys(b.need).filter(r => (b.stock[r] || 0) < b.need[r]); if (!m.length) return ['ok', b.crew ? 'Being built.' : 'Everything is here. Waiting for a builder.']; const no = m.filter(r => total(r) < b.need[r] - (b.stock[r] || 0)); return no.length ? ['bad', `Short of ${no.map(r => GOODS[r].toLowerCase()).join(' and ')}.`] : ['ok', 'Materials are on the way.']; }
  if (T.station) { if (b.crafting) return ['ok', 'Making ' + GOODS[b.now].toLowerCase() + '.']; if (b.now) return ['ok', `Gathering materials for ${GOODS[b.now].toLowerCase()}.`]; if (b.queue.length) { const r = recipe(b.queue[0]), no = Object.keys(r.in).filter(k => avail(h, k) < r.in[k]); return ['bad', `${GOODS[r.id]} ordered, but short of ${no.map(k => GOODS[k].toLowerCase()).join(' and ')}.`]; } return ['idle', 'Nothing to make. Open Craft to order something.']; }
  if (!T.job) return null; const crew = folk.filter(f => f.job === b); if (b.want === 0) return ['idle', 'Closed. Add a worker to open it.'];
  if (b.type === 'mine') { if (!Object.values(b.left).some(n => n > 0)) return ['bad', 'Worked out. Take it down and dig elsewhere.']; if (b.lack) return ['bad', 'No pick is good enough for what is left. Craft a better one.']; }
  if (b.type === 'field' && b.crop > 0 && b.crop < 1) return ['ok', `The wheat is growing, ${Math.round(b.crop * 100)}% ripe.`];
  if (b.idle) return ['idle', 'Resting. The hearth already has plenty.']; if (!crew.length) return ['bad', 'Nobody is free. Take someone off another job, or build homes.'];
  const no = Object.keys(T.in || {}).filter(r => (b.stock[r] || 0) < T.in[r]); if (no.length && !(b.busy > 0)) return ['bad', `Waiting for ${no.map(r => GOODS[r].toLowerCase()).join(' and ')}.`]; if (b.type === 'wood' && !trees.some(t => t.g >= 1 && Math.hypot(t.x - b.x, t.z - b.z) < 24)) return ['bad', 'No grown trees nearby. Wait for the stumps to sprout.'];
  return crew.some(f => f.inside || f.snack) && !(b.busy > 0) ? ['idle', 'The worker is taking a break.'] : ['ok', 'Working.'];
}
function update(dt) {
  age += dt; clock = (clock + dt / DAY) % 1; turnSlice(); barge(dt); for (const b of builds) if (b.crop > 0 && b.crop < 1) b.crop = Math.min(1, b.crop + dt / 65);
  for (const t of trees) if (t.g < 1) t.g = Math.min(1, t.g + dt / 80);
  for (const b of builds) if (b.busy > 0) b.busy -= dt;
  for (const f of folk.slice()) updateFolk(f, dt);
  for (const p of parts) { p.t -= dt * 1.1; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= 4 * dt; } parts = parts.filter(p => p.t > 0);
  if ((slow -= dt) < 0) {
    slow = .5; const h = hearth(); chase();
    for (const b of builds) if (b.done && TYPES[b.type].job) { const crew = crewOf(b), loose = crew.filter(f => !f.pin); b.idle = stuffed(b, crew.length ? 1 : .7); if (b.want === 0) for (const f of crew) { f.job = null; f.pin = false; } else if (loose.length && crew.length > (b.idle ? 0 : b.want)) loose[loose.length - 1].job = null; else if (!b.idle && crew.length < b.want) { const free = folk.filter(f => !f.job && f.role === 'any' && f.shy !== b && can(f, b)); if (free.length > 1) { free.sort((p, q) => near(p, b) - near(q, b)); free[0].job = b; } } }
    builds = builds.filter(b => { if (b.type !== 'pile' || Object.values(b.stock).some(n => n > 0)) return true; b.gone = !Object.values(b.inc).some(n => n > 0); return !b.gone; });
    if (folk.length < cap() && meals() >= folk.length * .5 + 3 && age > (boat.next || 0)) { const d = builds.filter(b => b.done && TYPES[b.type].beds && isHome(b)).pop() || h; boat.next = age + 25; const f = addFolk(d.c, d.r); emit('say', f.name + ' has moved in'); emit('sound', 'done'); }
    for (const f of folk) f.dim = dark(f);
    for (const f of folk) if (f.shy && age - (f.shyAt || (f.shyAt = age)) > 40) { f.shy = null; f.shyAt = 0; }
    for (const f of folk) f.hat = f.job ? f.job.type : f.role === 'any' ? null : f.role;
    for (const k in GOODS) if (h.stock[k] > 0) made[k] = 1;
    emit('tick');
  }
}


function newWorld() {
  resetGround(); folk = []; builds = []; trails = []; trees = []; parts = []; made = {}; clock = .3; age = 0; won = false; uid = 1; coins = 0; market = {}; flow = {}; sliced = 0; fire = 0; boat = { t: 150, on: 0, note: '' };
  const flat = (type, c, r) => { const y = ground[ix(c, r)]; for (const [i] of plot(type, c, r)) setGround(i, y); return addBuilding(type, c, r, type === 'hearth'); };
  const h = flat('hearth', 62, 78); h.stock = { log: 14, plank: 6, stone: 6, berry: 14, firewood: 4 }; h.auto.plank = 12; h.auto.firewood = 8; flat('lantern', 134, 24); addBuilding('chest', MESA.c, MESA.r);
  // woods: thin on the meadow, thick across the river
  const free = (c, r) => walk(c, r) && ground[ix(c, r)] > 3 && mat[ix(c, r)] !== GRANITE && !builds.some(b => Math.abs(b.x - c) < b.w / 2 + 2.5 && c && r > b.r - b.d - 2 && r < b.r + 5) && Math.hypot(c - 57, r - 80) > 6;
  for (let r = 20; r < 112; r += 2) for (let c = 18; c < 160; c += 2) {
    const n = hash(c * 3.7 + r * 91.3), west = c < river(r), e = Math.hypot(c - 62, (r - 77) * 1.1), k = vn(c * .09 + 3, r * .09 + 7), C = c + (n * 20 | 0) % 2, R = r + (n * 50 | 0) % 2, i = ix(C, R); if (!free(C, R)) continue; let slope = 0; for (const [a, b] of ROUND) slope = Math.max(slope, Math.abs(ground[ix(C + a, R + b)] - ground[i])); if (slope > .8) continue;
    const thick = west ? (e < 13 ? 0 : smooth(.42, .7, k) * .75 + (e > 30 ? .12 : .03)) : smooth(.36, .7, k) * .5 + .05; if (hash(c * 1.9 + r * 17.7) > thick) continue; const pine = west ? r < 45 && n > .3 || n > .86 : n > .25;
    trees.push(tree(C, R, pine ? 3 + (n * 90 | 0) % 2 : (n * 90 | 0) % 3, .8 + hash(n * 77) * .45, 1));
  }
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28, F = fire0(), p = snap(F.x + Math.cos(a) * 2, F.z + Math.sin(a) * 2, 2), f = addFolk(p.c, p.r); f.yaw = f.turn = Math.atan2(F.x - f.x, F.z - f.z); } shaped++;
}
const tree = (c, r, v, s, g) => ({ c, r, x: c + .5 + (hash(c * 5.1 + r) - .5) * .5, z: r + .5 + (hash(r * 3.3 + c) - .5) * .5, y: ground[ix(c, r)], v, s, g });
const sparse = (a, was, k) => { const o = []; for (let i = 0; i < CN; i++) { const v = a[i], w = was ? was[i] : 0; if (v === v && Math.abs(v - w) > .004) o.push(i, Math.round(v * k) / k); } return o; }, spread = (o, a) => { for (let j = 0; j < o.length; j += 2) a[o[j]] = o[j + 1]; };
function save() {
  const carried = {}; for (const f of folk) if (f.carry) add(carried, f.carry, f.n);
  return { v: 4, age, clock, won, carried, made, coins, market, flow, boat, land: sparse(ground, first, 100), decks: sparse(deck, null, 100), rungs: sparse(ladder, null, 1), paved: sparse(paved, null, 1), wear: sparse(wear, null, 100), trees: trees.map(t => [t.c, t.r, t.v, Math.round(t.s * 100) / 100, Math.round(t.g * 100) / 100]), builds: builds.map(({ type, c, r, y, stock, prog, done, want, queue, auto, orders, crop, left, deep, veins, full }) => ({ type, c, r, y, stock, prog, done, want, queue, auto, orders, crop, left, deep, veins, full })),
    trails: trails.map(({ cells, i, used, laid, usedL, need, stock, c, r, from, dust }) => ({ cells, i, used, laid, usedL, need, stock, c, r, from, dust })), folk: folk.map(f => ({ name: f.name, c: f.c, r: f.r, role: f.role, pin: f.pin, pick: f.pick, axe: f.axe, barrow: f.barrow, hammer: f.hammer, scythe: f.scythe, food: f.food, rest: f.rest, skill: f.skill, job: f.job ? builds.indexOf(f.job) : -1 })) };
}
function load(d) {
  newWorld(); ({ age, clock, won, made, coins, market, flow, boat } = d); sliced = Math.floor(age / (DAY / 10)); spread(d.land, ground); spread(d.decks, deck); spread(d.rungs, ladder); spread(d.paved, paved); spread(d.wear, wear); block.fill(0); for (let i = 0; i < CN; i++) reshaped.push(i);
  builds = []; for (const { type, c, r, done, ...o } of d.builds) Object.assign(addBuilding(type, c, r, done), JSON.parse(JSON.stringify(o))); for (const r in d.carried) add(hearth().stock, r, d.carried[r]); for (const b of builds) if (b.now) b.now = null;
  trails = d.trails.map(t => ({ ...t, id: uid++, rsv: {}, inc: {}, crew: 0, t: 0 })); trees = d.trees.map(q => tree(...q));
  folk = []; for (const { c, r, name, job, ...o } of d.folk) Object.assign(addFolk(c, r, name), o, { job: builds[job] || null }); shaped++; bump();
}
// A game from the old side-on valley cannot keep its map. Its people, skills, goods and coins move here instead.
function moveIn(d) {
  newWorld(); const h = hearth().stock, home = d.builds.find(b => b.type === 'hearth'), put = o => { for (const r in o) { const g = r === 'pie' ? 'bread' : r; if (GOODS[g]) add(h, g, o[r]); } };
  for (const b of d.builds) { if (b.type !== 'lantern' && b.type !== 'chest') { put(b.stock); if (b.done && TYPES[b.type] && b !== home) put(TYPES[b.type].cost); } else if (b.type === 'lantern') put(b.stock); } put(d.carried || {}); coins = d.coins || 0; for (const r in h) made[r] = 1;
  folk = []; d.folk.slice(0, 5 + 2 * d.builds.filter(b => b.done && (b.type === 'home' || b.type === 'house')).length).forEach((o, i) => { const F = fire0(), a = i * 1.1, p = snap(F.x + Math.cos(a) * (2 + (i >> 3)), F.z + Math.sin(a) * (2 + (i >> 3)), 3), f = addFolk(p.c, p.r, o.name); f.skill = o.skill || {}; f.pick = o.pick || null; f.axe = o.axe || 0; f.barrow = !!o.barrow; f.hammer = o.hammer || 0; f.scythe = o.scythe || 0; });
}
