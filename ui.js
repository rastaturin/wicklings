// Input, panels, sound and the loop.
let tool = null, ghost = null, plan = null, picked = null, speed = 1, paused = false, muted = false, toastT = 0, undo = null;
size();

/* ---------- pictures for the panels ---------- */
function pic(w, h, fn) { const c = mk(w, h); fn(c.getContext('2d')); return c.toDataURL(); }
const goodPic = {}, hatPic = {}, toolPic = {}; const coinPic = pic(84, 84, g => { g.translate(42, 43); item(g, 'coin', 0, 0, 3.4); });
for (const k in GOODS) goodPic[k] = pic(84, 84, g => { g.translate(42, 43); item(g, k, 0, 0, 3.1); });
function model(type) { const p = plan3(type), G = new THREE.Group(); for (const k in p.geo) G.add(new THREE.Mesh(p.geo[k], matOf(k))); if (p.sailAt) { const s = sails.group(); s.position.set(...p.sailAt); G.add(s); } return G; }
for (const k of [...BUILDABLE, 'hearth']) { const g = model(k); if (k === 'field' || k === 'farm') { const v = { g }; growCrop({ type: k, crop: 1, grow: 1, done: true, cx: 62, cz: 78, y: landAt(62, 78) }, v); for (const m of [v.crop, v.fruit]) if (m) { const M = new M4(), P = new V3(), Q = new THREE.Quaternion(), S = new V3(); for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); M.decompose(P, Q, S); P.y = 0; m.setMatrixAt(i, M.compose(P, Q, S)); } } } const h = TALL[k], big = Math.max(TYPES[k].w, TYPES[k].d); toolPic[k] = portrait(g, k === 'lamp' ? 3.4 : k === 'mill' ? 9.6 : h * .8 + big * .72 + (k === 'field' ? .8 : 0), k === 'lamp' ? 1.35 : k === 'mill' ? 4.4 : k === 'field' ? .1 : h * .42, 186, 156); }
function face(look, hat, full) { const f = { look, seed: .3, x: 0, y: 0, z: 0, turn: .62, yaw: .62, hat, act: null, task: null }; const B = embody(f); B.x = B.z = 0; B.y = -50; for (const q of B.feet) { q.set = true; q.down = true; q.pitch = 0; q.lift = 0; q.x = (q.i ? -.07 : .09); q.z = (q.i ? -.03 : .05); q.y = -50; } pose(f, 0, 0); const G = new THREE.Group(); B.g.position.y = 50; G.add(B.g); return portrait(G, full ? 2.15 : .72, full ? .92 : 1.5, 138, 138, .12, .25); }
['any', 'builder', 'carrier', 'wood', 'mine', 'saw', 'farm', 'field', 'mill', 'bake'].forEach((k, i) => { hatPic[k] = face(i, k === 'any' ? null : k, true); });
const faces = {}, facePic = f => faces[f.look + '|' + f.hat] || (faces[f.look + '|' + f.hat] = face(f.look, f.hat));
toolPic.trail = (() => { const k = new Kit(), G = new THREE.Group(); seed = 3; k.box('rockstone', '#b9ad98', -1.5, -.6, 0, 1.6, 1.2, 2.2); k.box('plain', '#6f7f42', -1.5, .02, 0, 1.6, .1, 2.2); k.box('rockstone', '#b9ad98', 2.2, .1, 0, 1.4, 2.6, 2.2); k.box('plain', '#6f7f42', 2.2, 1.42, 0, 1.4, .1, 2.2); for (let i = 0; i < 9; i++) k.box('wood', i % 2 ? PALE : OAK, -.6 + i * .25, .06, 0, .23, .08, 1.5); for (const s of [1, -1]) { for (let i = 0; i < 3; i++) k.beam(OAK, [-.6 + i * 1, 0, s * .7], [-.6 + i * 1, .8, s * .7], .1); k.beam(PALE, [-.7, .72, s * .7], [1.5, .72, s * .7], .08); k.beam(OAK, [1.35, .1, s * .3], [1.52, 2, s * .3], .09); } for (let i = 0; i < 5; i++) k.beam(PALE, [1.38 + i * .03, .35 + i * .3, -.3], [1.38 + i * .03, .35 + i * .3, .3], .06); G.add(k.group()); return portrait(G, 5, .4, 186, 156); })();
toolPic.craft = pic(186, 156, g => { g.save(); g.translate(78, 84); item(g, 'pick3', 0, 0, 6.4); g.restore(); g.translate(128, 98); item(g, 'axe', 0, 0, 4.6); });
const costHTML = (c, s) => Object.entries(c).map(([r, n]) => `<span class="${s && (s[r] || 0) < n ? 'no' : ''}"><img src="${goodPic[r]}" alt="${GOODS[r]}">${n}</span>`).join('');
$('#goods').innerHTML = `<button data-page="folk" title="People"><img src="${hatPic.any}" alt="People"><em id="g-folk"></em></button><button data-page="food" title="Days of food in store"><img src="${goodPic.bread}" alt="Food"><em id="g-food"></em></button><button data-page="trade" id="s-coin" title="Coins" hidden><img src="${coinPic}" alt="Coins"><em id="g-coin">0</em></button><i></i>` + Object.keys(GOODS).map(k => `<button data-good="${k}" id="s-${k}" title="${GOODS[k]}: tap to see what it is for" hidden><img src="${goodPic[k]}" alt="${GOODS[k]}"><em id="g-${k}">0</em></button>`).join('');
let group = 'Materials';
function drawBar() {
  $('#tabs').innerHTML = Object.keys(GROUPS).map(k => `<button data-g="${k}" class="${k === group ? 'on' : ''}" aria-pressed="${k === group}">${k}</button>`).join('');
  $('#tools').innerHTML = `<button data-t="trail"><img src="${toolPic.trail}" alt="">Trail<span class="cost">Dig, bridge</span></button><button data-t="craft"><img src="${toolPic.craft}" alt="">Craft<span class="cost" id="busy">Tools, parts</span></button><button data-t="people"><span class="trio"><img src="${hatPic.carrier}" alt=""><img src="${hatPic.mine}" alt=""><img src="${hatPic.builder}" alt=""></span>People<span class="cost">Jobs</span></button><i></i>` + GROUPS[group].map(k => `<button data-t="${k}"><img src="${toolPic[k]}" alt="">${TYPES[k].name}<span class="cost">${costHTML(TYPES[k].cost)}</span></button>`).join('');
}
drawBar();

/* ---------- sound ---------- */
let ac = null, lastTap = 0;
function ping(f, d = .16, v = .05, w = 'sine', at = 0) { if (!ac || muted) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = w; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); }
const tune = (n, v = .05) => n.forEach((f, i) => ping(f, .3, v, 'triangle', i * .09));
listeners.sound = k => { if (k === 'tap') { if (T - lastTap > .12) { lastTap = T; ping(300 + Math.random() * 90, .06, .025, 'triangle'); } } else if (k === 'chop') ping(150, .22, .06, 'triangle'); else if (k === 'make') ping(620 + Math.random() * 80, .16, .02); else if (k === 'done') tune([392, 494, 587], .035); else if (k === 'win') tune([392, 494, 587, 784, 988], .06); };
const chirp = f => ping(300 + f.seed * 160, .2, .035, 'triangle');

/* ---------- messages ---------- */
function say(m, act) { const t = $('#tip'); t.textContent = m; undo = act || null; if (act) { const b = document.createElement('button'); b.textContent = 'Undo'; b.onclick = () => { undo && undo(); undo = null; t.hidden = true; }; t.append(b); } t.hidden = false; toastT = act ? 7 : 4; }
listeners.say = m => { if (!tool) say(m); };
listeners.win = () => { listeners.sound('win'); clock = .9; const l = builds.find(b => b.type === 'lantern'); goLook(l.x, l.z, 34); setTimeout(() => { $('#win').hidden = false; }, 5000); };
$('#win button').onclick = () => { $('#win').hidden = true; };

// Point the camera at a place, wherever its height puts it on the screen
function goLook(x, z, h) { const y = landAt(x, z), a = away(), t = (5 - y) / a.y; goTo(x + a.x * t, z + a.z * t, h); }

/* ---------- goals ---------- */
const has = k => builds.some(b => b.type === k && b.done);
const spot = (x, z) => { const p = snap(x, z, 5, (c, r) => field(hearth().c, hearth().r)[ix(c, r)] >= 0); return !!p; };
const GOALS = [
  { t: 'Bring in wood', d: 'Place a woodcutter by the trees. Your folk wait at the fire until you need them.', ok: () => has('wood'), at: [48, 85] },
  { t: 'Set up a workbench', d: 'It is under Workshops. Tools start here.', ok: () => has('bench'), at: [70, 74] },
  { t: 'Craft a stone pick', d: 'Open Craft. A miner can’t work without one.', ok: () => made.pick1 || made.pick2 || made.pick3, at: [70, 74] },
  { t: 'Quarry stone and clay', d: 'A quarry digs up whatever lies around it. Red ground is clay, black is coal, grey is stone.', ok: () => has('mine') && (total('stone') > 2 || has('kiln')), at: [73, 90] },
  { t: 'Grow some food', d: 'Everybody eats once a day. Berries are quick; bread feeds twice as many.', ok: () => has('farm') || has('bake'), at: [57, 92] },
  { t: 'Bridge the river', d: 'Pick Trail and drag from your bank to the pine woods on the other side.', ok: () => spot(107, 79), at: [94, 80] },
  { t: 'Make iron', d: 'The rusty ground across the river is ore. A kiln smelts it, and a smithy hammers it clean.', ok: () => made.iron && has('forge'), at: [117, 80] },
  { t: 'Break into the crystal hollow', d: 'Only a steel pick breaks its granite wall. Order one in Craft, then drag a trail through on the level.', ok: () => spot(146, 74), at: [143, 76] },
  { t: 'Climb the cliff', d: 'Drag a trail straight up the rock and your folk will build ladders.', ok: () => spot(124, 27), at: [122, 42] },
  { t: 'Light the Old Lantern', d: '', ok: () => !!won, at: [134, 23] }];
let goal = 0, folkT = 0;
function showGoal() {
  const g = GOALS.find(g => !g.ok()); $('#goal').hidden = !g; if (!g) return; goal = GOALS.indexOf(g); let d = g.d;
  if (!d) { const l = builds.find(b => b.type === 'lantern'); d = 'Bring ' + Object.keys(l.need).map(r => `${l.stock[r] || 0}/${l.need[r]} ${GOODS[r].toLowerCase()}`).join(', ') + '.' + (made.lens ? '' : ' The lens needs glass, melted from beach sand.'); }
  set($('#goal b'), g.t); set($('#goal small'), d); const h = GOALS.map(g => `<i class="${g.ok() ? 'on' : ''}"></i>`).join(''); if ($('#dots').innerHTML !== h) $('#dots').innerHTML = h;
}
const set = (e, t) => { if (e.textContent !== String(t)) e.textContent = t; };
$('#goal').onclick = () => { const [x, y] = GOALS[goal].at; goLook(x, y, 24); };
let saveT = 0;
listeners.tick = () => {
  const s = hearth().stock; for (const k in GOODS) { set($('#g-' + k), s[k] || 0); $('#s-' + k).hidden = !(made[k] || s[k]); }
  set($('#g-coin'), coins); $('#s-coin').hidden = !(coins || has('dock')); const days = meals() / folk.length; set($('#g-food'), days < 9.5 ? days.toFixed(1) + (days === 1 ? ' day' : ' days') : '9+ days'); $('#g-food').parentNode.classList.toggle('low', days < 1); set($('#g-folk'), folk.length + '/' + cap()); showGoal(); panel(); makeList(); people();
  for (const b of $('#tools').querySelectorAll('button')) { const c = TYPES[b.dataset.t] && TYPES[b.dataset.t].cost; if (!c) continue; b.classList.toggle('poor', Object.keys(c).some(r => (s[r] || 0) < c[r])); const h = costHTML(c, s), e = b.lastElementChild; if (e.dataset.h !== h) { e.innerHTML = h; e.dataset.h = h; } }
  const q = builds.reduce((n, b) => n + b.queue.length + (b.now ? 1 : 0), 0); set($('#busy'), q ? q + ' going' : 'Tools, parts'); book();
  if (++saveT % 10 === 0) store();
};
const KEY = 'wicklings-4', OLDKEY = 'wicklings-2'; function store() { try { localStorage.setItem(KEY, JSON.stringify(save())); } catch (e) { } }

/* ---------- what is being made ---------- */
const oneName = r => r.id === 'coal' ? 'Charcoal' : r.n > 1 ? GOODS[r.id] : GOODS[r.id].replace(/([^n])s$/, '$1');
let makeAt = '';
const ring = p => `style="background:conic-gradient(var(--sun) ${Math.round(p * 100)}%,#15130f 0)"`;
function makeList() { // the short list that is always on screen
  const l = making(), key = l.map(m => m.b.id + m.id + m.i + m.state + m.text).join('|'), e = $('#make'); if (key !== makeAt) { makeAt = key; e.innerHTML = l.length ? `<b>Being made</b>` + l.slice(0, 3).map(m => `<span class="mk ${m.state}"><i class="ring" ${ring(m.part)}><img src="${goodPic[m.id]}" alt=""></i><span>${oneName(recipe(m.id))}<small>${m.text}</small></span></span>`).join('') + (l.length > 3 ? `<small>and ${l.length - 3} more</small>` : '') : '<b>Nothing is being made</b><small>Open Craft to order something</small>'; }
  e.querySelectorAll('.ring').forEach((r, i) => { r.style.background = `conic-gradient(var(--sun) ${Math.round(l[i].part * 100)}%,#15130f 0)`; }); e.classList.toggle('none', !l.length);
}
$('#make').onclick = () => openBook(true);

/* ---------- crafting ---------- */
let bookAt = '';
function book() {
  if ($('#book').hidden) return; const s = hearth().stock, l = making(); let h = `<section class="now"><h3>Being made now</h3>${l.length ? l.map(m => `<div class="job ${m.state}"><i class="ring" ${ring(Math.round(m.part * 20) / 20)}><img src="${goodPic[m.id]}" alt=""></i><span><b>${oneName(recipe(m.id))}</b><small>${TYPES[m.b.type].name}. ${m.text}</small></span><button data-stop="${m.b.id}:${m.i}" aria-label="Cancel ${oneName(recipe(m.id))}">Cancel</button></div>`).join('') : '<p>Nothing yet. Tap Make on anything below and a free helper will start on it.</p>'}</section>`;
  for (const [at, title] of [['hearth', 'By hand, at the hearth'], ['bench', 'Workbench'], ['kiln', 'Kiln'], ['forge', 'Smithy']]) {
    const st = builds.find(b => b.type === at && b.done), soon = builds.some(b => b.type === at); h += `<section><h3>${title}${st ? '' : soon ? '<small>Being built</small>' : `<button class="btn" data-build="${at}">Build one first</button>`}</h3><div class="cards">` + RECIPES.filter(r => r.at === at).map(r => {
      const n = st ? st.queue.filter(q => q === r.id).length + (st.now === r.id ? 1 : 0) : 0, no = Object.keys(r.in).filter(k => (s[k] || 0) < r.in[k]), keep = st && st.auto[r.id] || 0;
      return `<div class="rec"><div class="rh"><img src="${goodPic[r.id]}" alt=""><span><b>${oneName(r)}</b><small>${s[r.id] || 0} in store. ${purpose(r.id)}</small></span></div><div class="chips flow">${chips(r.in, s)}<span>→</span>${chips({ [r.id]: r.n })}</div>${st ? `<small class="${no.length ? 'for' : 'can'}">${n ? `${n} ordered` : no.length ? no.every(k => recipe(k) && stationFor(k)) ? 'The missing parts will be made first' : `Short of ${listing(no.map(k => low(GOODS[k])))}` : 'You have everything for this'}</small>` : ''}<div class="acts"><button class="go" data-make="${r.id}" ${st ? '' : 'disabled'}>Make ${r.n}</button><span class="keep">Always keep<button data-keep="${r.id}" data-by="-1" aria-label="Keep fewer" ${keep ? '' : 'disabled'}>−</button><output>${keep}</output><button data-keep="${r.id}" data-by="1" aria-label="Keep more" ${st ? '' : 'disabled'}>+</button></span></div></div>`;
    }).join('') + '</div></section>';
  }
  if (h !== bookAt) { const f = document.activeElement, d = f && f.dataset || {}, m = d.make ? `[data-make=${d.make}]` : d.keep ? `[data-keep=${d.keep}][data-by="${d.by}"]` : '', y = $('#book').scrollTop; $('#recipes').innerHTML = bookAt = h; $('#book').scrollTop = y; if (m && $(`#book ${m}`)) $(`#book ${m}`).focus({ preventScroll: true }); }
}
function shut() { $('#book').hidden = true; closePage(); $('#ppl').hidden = true; }
function openBook(on) { shut(); $('#book').hidden = !on; if (on) { if (tool) pickTool(tool); picked = null; panel(); $('#tip').hidden = true; bookAt = ''; } book(); }
$('#book').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (b.className === 'x') return openBook(false); if (d.good) return openPage('good', d.good); if (d.build) { openBook(false); return pickTool(d.build); }
  if (d.stop) { const [id, i] = d.stop.split(':'), st = builds.find(b => b.id === +id); if (st) cancelCraft(st, i === 'now' ? 'now' : +i); } const st = stationFor(d.make || d.keep || 'plank'); if (d.make && st) { st.queue.push(d.make); chase(); ping(440, .12, .03); } if (d.keep && st) { const r = recipe(d.keep), n = Math.max(0, (st.auto[d.keep] || 0) + d.by * r.n); if (n) st.auto[d.keep] = n; else delete st.auto[d.keep]; ping(d.by > 0 ? 390 : 330, .1, .03); } book(); makeList(); };

/* ---------- people and their jobs ---------- */
const placeName = b => { const same = builds.filter(o => o.type === b.type && o.done); let n = low(TYPES[b.type].name); if (b.type === 'mine') n += ` (${veinNames(b.veins).split(', ').slice(0, 2).join(', ')})`; else if (same.length > 1) n += ' ' + (same.indexOf(b) + 1); return n; };
const jobLine = f => f.job ? f.job.type === 'wood' ? jobName(f) : `${jobName(f)} at the ${placeName(f.job)}` : jobName(f);
const whyLine = f => f.job ? f.pin ? 'You chose this. It stays until you change it.' : 'Found this work alone. Pick a job to settle it.' : f.role === 'any' ? 'Does whatever is needed, and fills empty workplaces.' : f.role === 'carrier' ? 'You chose this. Only moves goods.' : 'You chose this. Only builds, digs trails and crafts.';
const JOBTRADE = { wood: 'forestry', mine: 'mining', saw: 'craft', farm: 'farming', field: 'farming', mill: 'baking', bake: 'baking', builder: 'building' };
const JOBTEXT = { wood: 'Fells trees and brings back logs', mine: 'Digs stone, clay, coal and ore', saw: 'Saws logs into planks', farm: 'Grows berries', field: 'Sows and cuts wheat', mill: 'Grinds grain into flour', bake: 'Bakes bread' };
const skillAt = (f, k) => k && rank(f, k) ? `${RANKS[rank(f, k)]} at ${low(TRADES[k])}` : '';
function jobCards(f) { // every job this person could take, with what it is and who has it
  const card = (key, pic, name, text, who, on, k) => `<button class="jobc ${on ? 'on' : ''}" data-job="${key}" data-who="${f.id}" aria-pressed="${!!on}"><img src="${pic}" alt=""><span><b>${name}</b><small>${text}</small><small class="who">${on ? 'Doing this now' : who}${skillAt(f, k) ? `${on || who ? '. ' : ''}${skillAt(f, k)}` : ''}</small></span></button>`, work = builds.filter(b => b.done && TYPES[b.type].job), n = r => folk.filter(o => o.role === r && !o.job).length;
  return `<div class="jobcs">${card('any', hatPic.any, 'Helper', 'Does whatever is needed: building, carrying, crafting', '', f.role === 'any' && !f.job)}${card('carrier', hatPic.carrier, 'Carrier', 'Only moves goods, and uses a barrow if there is one', n('carrier') ? `${n('carrier')} already` : '', f.role === 'carrier' && !f.job)}${card('builder', hatPic.builder, 'Builder', 'Only builds, digs trails and crafts', n('builder') ? `${n('builder')} already` : '', f.role === 'builder' && !f.job, 'building')}${work.map(b => { const c = crewOf(b); return card(b.id, hatPic[b.type], b.type === 'wood' ? 'Woodcutter' + placeName(b).slice(10) : `${TYPES[b.type].job}, ${placeName(b)}`, JOBTEXT[b.type], c.length ? listing(c.map(o => o.name)) + (c.length > 1 ? ' work here' : ' works here') : 'Nobody here yet', f.job === b, JOBTRADE[b.type]); }).join('')}</div>${work.length ? '' : '<p>Build a woodcutter, quarry or garden and its job will show up here.</p>'}`;
}
function giveJob(id, key) { const f = folk.find(f => f.id === +id), b = builds.find(b => b.id === +key); if (!f) return; const before = b && crewOf(b).length > 1 ? crewOf(b).slice() : null; assign(f, b || key); f.hat = f.job ? f.job.type : f.role === 'any' ? null : f.role; const out = before && before.find(o => o !== f && !o.job); chirp(f); say(`${f.name} is now ${b ? b.type === 'wood' ? 'a woodcutter' : `the ${low(TYPES[b.type].job)} at the ${placeName(b)}` : key === 'any' ? 'a helper' : 'a ' + key}${out ? `. ${out.name} is free again` : ''}`); listeners.tick(); }
let pplAt = '', open = null; // open: the person whose job is being changed
function people() {
  if ($('#ppl').hidden) return; const n = {}; for (const f of folk) { const k = jobName(f); n[k] = (n[k] || 0) + 1; }
  const h = `<p>Tap a person to give them a job. ${folk.length} people, ${cap()} beds. ${folk.length < cap() ? 'A newcomer arrives when there is food for them.' : 'Build a cottage or a brick house for more.'}</p><p class="tally">${Object.entries(n).map(([k, v]) => `<span>${v} ${low(k)}${v > 1 ? 's' : ''}</span>`).join('')}</p>${folk.map(f => `<div class="man ${open === f.id ? 'open' : ''}"><button class="mh" data-open="${f.id}" aria-expanded="${open === f.id}"><img src="${facePic(f)}" alt=""><span><b>${f.name}</b><small class="jl">${jobLine(f)}${f.job && !f.pin ? ' (for now)' : ''}</small><small>${f.task ? f.task.says : 'Resting'}</small></span><em>${open === f.id ? 'Close' : 'Change job'}</em></button>${open === f.id ? jobCards(f) + `<button class="btn" data-find="${f.id}">Show on the map</button>` : ''}</div>`).join('')}`;
  if (h !== pplAt) { const a = document.activeElement, d = a && a.dataset || {}, k = d.open ? `[data-open="${d.open}"]` : d.job ? `[data-job="${d.job}"]` : '', y = $('#ppl').scrollTop; $('#plist').innerHTML = pplAt = h; $('#ppl').scrollTop = y; if (k && $('#ppl ' + k)) $('#ppl ' + k).focus({ preventScroll: true }); }
}
function openPeople(id) { shut(); open = id || null; if (tool) pickTool(tool); picked = null; panel(); $('#ppl').hidden = false; pplAt = ''; people(); if (id) { const e = $('#ppl .open'); e && e.scrollIntoView({ block: 'start' }); } }
$('#ppl').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (b.className === 'x') { $('#ppl').hidden = true; return; } if (d.open) { open = open === +d.open ? null : +d.open; people(); } if (d.find) { const f = folk.find(f => f.id === +d.find); $('#ppl').hidden = true; picked = { kind: 'folk', o: f }; goLook(f.x, f.z, 15); panel(); } if (d.job) { giveJob(d.who, d.job); open = null; people(); } };

/* ---------- the almanac: what everything is, where it comes from, what it is for ---------- */
const low = s => s.toLowerCase(), listing = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
function usesOf(r) { // every use, straight from the rules: [picture, name, detail, link]
  const o = []; if (MEAL[r]) o.push([hatPic.any, 'Food', r === 'bread' ? 'One loaf feeds one person for a day' : 'Two feed one person for a day', 'food']);
  if (r === 'firewood') o.push([toolPic.home, 'Warm homes', 'About one a night for every three sleepers, less in brick houses', 'home']);
  for (const [g, k, t] of [['axe', 'wood', 'Trees fall in half the time'], ['scythe', 'field', 'The harvest takes half the time']]) if (r === g) o.push([toolPic[k], TYPES[k].name, t, k]);
  if (r === 'hammer') o.push([hatPic.builder, 'Builders', 'Building goes half again as fast', 'folk']); if (r === 'barrow') o.push([hatPic.carrier, 'Carriers', 'Anyone with the Carrier job takes it', 'folk']); if (r === 'ladder') o.push([toolPic.trail, 'Steep trails', 'One for every step up of a metre and a half']); if (r === 'plank') o.push([toolPic.trail, 'Bridges', 'Two for every three metres']);
  if (r.startsWith('pick')) { const t = +r[4]; o.push([toolPic.mine, 'Quarries and cuttings', ['', 'Breaks limestone, coal and iron ore', 'Also breaks glowstone', 'Also breaks granite'][t], 'mine']); }
  for (const q of RECIPES) if (q.in[r]) o.push([goodPic[q.id], GOODS[q.id], `${q.in[r]} for ${q.n}, at the ${low(TYPES[q.at].name)}`, 'g:' + q.id]);
  for (const k in TYPES) { const T = TYPES[k]; if (T.in && T.in[r]) o.push([toolPic[k], T.name, `${T.in[r]} for ${T.n} ${low(GOODS[T.out])}`, k]); }
  for (const k in TYPES) { const T = TYPES[k]; if (T.cost && T.cost[r]) o.push([k === 'lantern' ? goodPic.lens : toolPic[k], T.name, `${T.cost[r]} to build it`, k === 'lantern' ? '' : k]); }
  return o;
}
function sourcesOf(r) {
  const o = []; for (const q of RECIPES) if (q.id === r) o.push([q.at === 'hearth' ? hatPic.any : toolPic[q.at], TYPES[q.at].name, `${listing(Object.entries(q.in).map(([k, n]) => `${n} ${low(GOODS[k])}`))} for ${q.n}`, q.at]);
  for (const k in TYPES) { const T = TYPES[k]; if (T.out === r) o.push([toolPic[k], T.name, k === 'wood' ? 'Two from each tree' : k === 'field' ? `${T.n} from each harvest` : T.in ? `${listing(Object.entries(T.in).map(([i, n]) => `${n} ${low(GOODS[i])}`))} for ${T.n}` : `${T.n} each round`, k]); }
  const m = MATS.filter(m => m.gives === r); if (m.length || r === 'glow') o.push([toolPic.mine, 'Quarry', { sand: 'On the beach in the south', clay: 'Red ground', stone: 'Grey ground, and a little under every meadow', coal: 'Black ground', ore: 'Rusty ground across the river', glow: 'Only in the hollow behind the granite wall' }[r], 'mine']); if (m.length) o.push([toolPic.trail, 'Digging trails', 'Whatever you cut through is kept']);
  if (PRICE[r]) o.push([coinPic, 'River barge', `Buy at ${buyAt(r)} coins`, 'trade']); return o;
}
function purpose(r) { const u = usesOf(r).map(x => x[1] === TYPES.lantern.name ? 'the ' + x[1] : x[3] === 'g:lens' ? 'the great lens' : TYPES[x[3]] && TYPES[x[3]].name === x[1] ? low(x[1]).replace(/y$/, 'ie') + 's' : low(x[1])); return u.length ? 'For ' + listing(u.length > 4 ? [...u.slice(0, 3), `${u.length - 3} more`] : u) + '.' : ''; }
const rows = a => a.length ? '<div class="rows">' + a.map(([p, n, d, l]) => `<${l ? 'button' : 'div'} class="row" ${l ? (l.startsWith('g:') ? `data-good="${l.slice(2)}"` : TYPES[l] ? `data-type="${l}"` : `data-page="${l}"`) : ''}><img src="${p}" alt=""><span><b>${n}</b><small>${d}</small></span></${l ? 'button' : 'div'}>`).join('') + '</div>' : '<p>Nothing yet.</p>';
const one = r => low(GOODS[r]).replace(/ies$/, 'y').replace(/ches$/, 'ch').replace(/([^sn])s$/, '$1');
const chips = (o, s) => Object.entries(o).map(([r, n]) => `<button class="chip" data-good="${r}"><img src="${goodPic[r]}" alt="">${n} ${n === 1 ? one(r) : low(GOODS[r])}${s && (s[r] || 0) < n ? `<em>have ${s[r] || 0}</em>` : ''}</button>`).join('');
const flowText = r => { const [a, b] = perDay(r); return `<div class="figs"><span><b>${hearth().stock[r] || 0}</b>in store</span><span><b>${a}</b>made in the last day</span><span><b>${b}</b>used in the last day</span>${PRICE[r] ? `<span><b>${sellAt(r)}</b>coins each when sold</span>` : ''}</div>`; };
function typeText(k) { // a building in full
  const T = TYPES[k]; let h = `<p>${T.text}</p>`; if (T.cost) h += `<h3>Needs to be built</h3><div class="chips">${chips(T.cost)}</div>`;
  if (T.in) h += `<h3>Each round, about ${T.sec} seconds</h3><div class="chips">${chips(T.in)}<span>→</span>${chips({ [T.out]: T.n })}</div>`; else if (T.out) h += `<h3>${k === 'field' ? 'Each harvest' : k === 'wood' ? 'Each tree' : `Each round, about ${T.sec} seconds`}</h3><div class="chips">${chips({ [T.out]: T.n || 2 })}</div>`;
  if (T.job) h += `<h3>Who works here</h3><p>One ${low(T.job)}, or two for twice the output. Practice in ${low(TRADES[T.trade])} makes them faster.${{ wood: ' They pick up an axe if there is one in store.', mine: ' They pick up the best pick in store. A stone pick reaches limestone, coal and ore; iron reaches glowstone; steel reaches granite.', field: ' They pick up a scythe if there is one in store.' }[k] || ''}</p>`;
  if (T.out) h += `<h3>What ${low(GOODS[T.out])} are for</h3>`.replace(/(bread|flour|grain) are/, '$1 is') + rows(usesOf(T.out)); if (T.station) h += '<h3>What it can make</h3>' + rows(RECIPES.filter(r => r.at === k).map(r => [goodPic[r.id], GOODS[r.id], purpose(r.id), 'g:' + r.id]));
  if (k === 'mine') h += '<h3>What it can dig up</h3>' + rows(['clay', 'stone', 'coal', 'ore', 'sand', 'glow'].map(r => [goodPic[r], GOODS[r], purpose(r), 'g:' + r])); return h;
}
let page = null, pageAt = '', trail = [];
function openPage(kind, id, back) { if (page && !back) trail.push(page); page = { kind, id }; pageAt = ''; $('#book').hidden = true; $('#ppl').hidden = true; $('#alm').hidden = false; almanac(); $('#alm').scrollTop = 0; }
function closePage() { page = null; trail = []; $('#alm').hidden = true; }
function almanac() {
  if (!page) return; const { kind, id } = page, s = hearth().stock; let t = '', h = '';
  if (kind === 'good') { t = `<img src="${goodPic[id]}" alt="">${GOODS[id]}`; const q = RECIPES.find(r => r.id === id), st = q && stationFor(id); h = `<p>${ABOUT[id]}</p>${flowText(id)}` + (q ? `<button class="btn go" data-make="${id}" ${st ? '' : 'disabled'}>${st ? `Craft ${q.n > 1 ? q.n : 'one'}` : `Build a ${low(TYPES[q.at].name)} to craft this`}</button>${st && st.queue.includes(id) ? ` ${st.queue.filter(x => x === id).length} waiting` : ''}` : '') + `<div class="two"><section><h3>What it is used for</h3>${rows(usesOf(id))}</section><section><h3>Where it comes from</h3>${rows(sourcesOf(id))}</section></div>`; }
  if (kind === 'type') { t = `<img src="${id === 'hearth' ? hatPic.any : toolPic[id]}" alt="">${TYPES[id].name}`; h = typeText(id); if (id === 'hearth') h += '<h3>Made by hand here</h3>' + rows(RECIPES.filter(r => r.at === 'hearth').map(r => [goodPic[r.id], GOODS[r.id], purpose(r.id), 'g:' + r.id])); }
  if (kind === 'food') { const d = meals() / folk.length, [b1, b2] = perDay('bread'), [c1, c2] = perDay('berry'); t = `<img src="${goodPic.bread}" alt="">Food`; h = `<p>Everybody eats about one full meal a day. Hungry people keep working, but a third slower. Nobody starves.</p><div class="figs"><span><b>${d.toFixed(1)}</b>days in store</span><span><b>${b1 + c1 * .5}</b>meals made in the last day</span><span><b>${b2 + c2 * .5}</b>eaten in the last day</span><span><b>${folk.filter(f => f.food < .08).length}</b>hungry now</span></div><h3>From field to table</h3>` + rows([['berry', 'Half a meal each. Quick to start'], ['grain', 'The field gives nine at each harvest'], ['flour', 'Ground at the windmill'], ['bread', 'A full meal. Four loaves from two flour']].map(([r, d]) => [goodPic[r], GOODS[r], d, 'g:' + r])); }
  if (kind === 'trade') { const d = builds.find(b => b.type === 'dock' && b.done), q = d ? d.orders : {}; t = `<img src="${coinPic}" alt="">River trade`; h = d ? `<div class="figs"><span><b>${coins}</b>coins</span><span><b>${boat.on > 0 ? 'Here now' : Math.max(0, Math.ceil(boat.t / 5) * 5) + ' s'}</b>${boat.on > 0 ? 'taking on goods' : 'until the next barge'}</span></div><p>${boat.note || 'Set how many to sell or buy. Goods for sale are carried to the hoist first, and the barge trades when it lands.'} Prices drop as you sell and rise as you buy.</p><div class="trade">${Object.keys(PRICE).filter(r => made[r] || s[r] || ['iron', 'glass', 'grain', 'coal', 'sand', 'clay', 'stone', 'plank'].includes(r)).map(r => { const n = q[r] || 0, m = rate(r); return `<div class="deal"><button data-good="${r}" title="About ${low(GOODS[r])}"><img src="${goodPic[r]}" alt=""></button><span><b>${GOODS[r]}</b><small>${s[r] || 0} in store. Sell ${sellAt(r)}, buy ${buyAt(r)} <em class="${m > 1.08 ? 'up' : m < .92 ? 'down' : ''}">${m > 1.08 ? 'high' : m < .92 ? 'low' : ''}</em></small></span><button data-sell="${r}" aria-label="Sell one more ${low(GOODS[r])}">Sell</button><output>${n < 0 ? 'sell ' + -n : n > 0 ? 'buy ' + n : '0'}</output><button data-buy="${r}" aria-label="Buy one more ${low(GOODS[r])}">Buy</button></div>`; }).join('')}</div>` : `<p>Build a trading hoist on the river bank and a river barge will call every four minutes. Sell what you have too much of, and buy what your ground doesn’t give you.</p><button class="btn go" data-place="dock">Place a trading hoist</button><h3>What it needs</h3><div class="chips">${chips(TYPES.dock.cost)}</div>`; }
  h = `<h2>${t}</h2>${trail.length ? '<button class="back" data-a="back">Back</button>' : ''}<button class="x" aria-label="Close">×</button>` + h; if (h !== pageAt) { const f = document.activeElement, k = f && $('#alm').contains(f) ? Object.entries(f.dataset)[0] : null, y = $('#alm').scrollTop; $('#alm').innerHTML = pageAt = h; $('#alm').scrollTop = y; if (k) { const n = $(`#alm [data-${k[0]}="${k[1]}"]`); n && n.focus({ preventScroll: true }); } }
}
function follow(b) { const d = b.dataset; if (d.good) openPage('good', d.good); else if (d.type) openPage('type', d.type); else if (d.page === 'folk') openPeople(); else if (d.page) openPage(d.page); else return false; return true; }
$('#alm').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (b.className === 'x') return closePage(); if (d.a === 'back') { const p = trail.pop(); return openPage(p.kind, p.id, true); } if (follow(b)) return;
  if (d.make) { stationFor(d.make).queue.push(d.make); ping(440, .12, .03); } if (d.place) { closePage(); if (tool !== d.place) pickTool(d.place); goLook(86, 84, 24); return; }
  const k = builds.find(b => b.type === 'dock' && b.done), r = d.sell || d.buy; if (r && k) { const n = (k.orders[r] || 0) + (d.sell ? -1 : 1); if (n) k.orders[r] = n; else delete k.orders[r]; ping(d.sell ? 330 : 390, .1, .03); } almanac();
};
$('#goods').onclick = e => { const b = e.target.closest('button'); if (b) { trail = []; page = null; follow(b); } };

/* ---------- panels ---------- */
let shown = '';
let changing = false, hiring = false, lastPick = null; const meter = (n, v, warn) => `<div class="meter"><span>${n}</span><i><b style="width:${Math.round(v * 100)}%" class="${v < warn ? 'bad' : ''}"></b></i></div>`;
function panel() {
  const p = $('#panel'), o = picked && picked.o; if (o !== lastPick) { lastPick = o; changing = hiring = false; } if (o && (o.gone || (o.type && !builds.includes(o)))) picked = null; const plan = !picked && BUILDABLE.includes(tool); p.classList.toggle('plan', plan); document.body.classList.toggle('busy', plan || !!picked); if (!picked && !plan) { p.hidden = true; shown = ''; return; }
  let h = '<button class="x" data-a="close" aria-label="Close">×</button>';
  if (plan) { const T = TYPES[tool]; h += `<h2>${T.name}</h2><p>${T.text}</p><div class="chips">${chips(T.cost, hearth().stock)}</div>`; if (T.in || T.out) h += `<div class="chips flow">${T.in ? chips(T.in) : ''}<span>→</span>${chips({ [T.out]: T.n || 2 })}</div>`; if (T.out) h += `<p>${GOODS[T.out]}: ${low(purpose(T.out))}</p>`; h += `<button class="btn" data-type="${tool}">More about it</button>`; }
  else if (picked.kind === 'folk') {
    const gear = []; if (o.pick) gear.push(`${PICK[o.pick.t].n} (${Math.max(1, Math.round(o.pick.n / PICK[o.pick.t].uses * 100))}% left)`); if (o.axe > 0) gear.push('axe'); if (o.hammer > 0) gear.push('hammer'); if (o.scythe > 0) gear.push('scythe'); if (o.barrow) gear.push('barrow');
    h += `<div class="who"><img src="${facePic(o)}" alt=""><span><h2>${o.name}</h2><b>${jobLine(o)}</b><small>${o.task ? o.task.says : 'Resting'}</small></span></div>`; if (changing) h += `<h3>Choose a job for ${o.name}</h3>${jobCards(o)}<button class="btn" data-a="nochange">Keep the job</button>`; else { h += `<p>${whyLine(o)}</p><button class="btn go" data-a="change">Change job</button>${o.food < .08 ? '<p><strong>Hungry, so a third slower.</strong></p>' : ''}${o.rest < .08 ? '<p><strong>Exhausted.</strong></p>' : ''}${o.dim ? '<p>Working slowly in the dark. A lamp post would help.</p>' : ''}${meter('Food', o.food, .15)}${meter('Rest', o.rest, .15)}`;
      const sk = Object.keys(o.skill).filter(k => o.skill[k] >= 1).sort((a, b) => o.skill[b] - o.skill[a]).slice(0, 3); if (sk.length) h += `<p class="skills">${sk.map(k => `<span>${TRADES[k]}: <b>${RANKS[rank(o, k)]}</b></span>`).join('')}</p>`; if (gear.length) h += `<p>Carries ${listing(gear)}.</p>`; }
  } else {
    const t = TYPES[o.type], st = o.type === 'pile' || o.type === 'hearth' ? null : status(o); h += `<h2>${t.name}</h2>`; if (st) h += `<p class="st ${st[0]}">${st[1]}</p>`; h += `<p>${t.text}</p>`;
    if (!o.done && t.cost) h += `<div class="chips">${chips(o.need, o.stock)}</div>`;
    if (o.done && t.in) h += `<div class="chips flow">${chips(t.in, o.stock)}<span>→</span>${chips({ [t.out]: t.n })}</div>`;
    if (o.done && t.out) { const [a, b] = perDay(t.out); h += `<p>${GOODS[t.out]}: ${a} made and ${b} used in the last day. ${purpose(t.out)}</p>`; }
    if (o.left) { const m = Math.max(...Object.values(o.veins)); h += '<h3>Left in the ground</h3>' + Object.keys(o.veins).filter(k => o.veins[k] / m > .04).sort((a, b) => o.veins[b] - o.veins[a]).map(k => { const g = veinGood(k), T = veinTier(k); return `<button class="vein" data-good="${g}"><img src="${goodPic[g]}" alt=""><span>${k === 'glow' ? 'Glowstone' : MATS[k].n[0].toUpperCase() + MATS[k].n.slice(1)}${T ? `, ${PICK[T].n}` : ', by hand'}</span><b>${o.left[k]}</b></button>`; }).join(''); }
    if (t.beds) h += `<p>${folk.filter(f => bedOf(f) === o).length} of ${t.beds} beds taken. ${folk.filter(f => f.inside === o).length} asleep.</p>`;
    if (o.type === 'hearth') h += `<p>Food for ${(meals() / folk.length).toFixed(1)} days. ${hearth().stock.firewood || 0} firewood for the nights.</p>`;
    if (o.type === 'hearth' || (t.station && o.done)) h += '<button class="btn go" data-a="book">Order something</button> '; if (o.type === 'dock' && o.done) h += `<p>${coins} coins. ${boat.on > 0 ? 'The barge is here.' : `Next barge in ${Math.max(0, Math.ceil(boat.t / 5) * 5)} seconds.`}</p><button class="btn go" data-page="trade">Trade</button> `;
    if (o.done && (t.station || o.type === 'hearth')) { const l = making().filter(m => m.b === o); h += `<h3>Being made here</h3>${l.length ? l.map(m => `<div class="job ${m.state}"><i class="ring" ${ring(Math.round(m.part * 20) / 20)}><img src="${goodPic[m.id]}" alt=""></i><span><b>${oneName(recipe(m.id))}</b><small>${m.text}</small></span></div>`).join('') : '<p>Nothing at the moment.</p>'}`; }
    if (o.done && t.job) { const crew = crewOf(o); h += `<h3>Who works here</h3>${crew.map(f => `<div class="job"><img class="fc" src="${facePic(f)}" alt=""><span><b>${f.name}</b><small>${f.pin ? 'You chose them' : 'Came by themselves'}${skillAt(f, t.trade) ? '. ' + skillAt(f, t.trade) : ''}</small></span><button data-free="${f.id}" aria-label="Free ${f.name} from this job">Free</button></div>`).join('')}`; if (hiring) h += `<p>Who should work here?</p>${folk.filter(f => f.job !== o).sort((a, b) => (b.skill[t.trade] || 0) - (a.skill[t.trade] || 0)).map(f => `<button class="jobc" data-hire="${f.id}"><img src="${facePic(f)}" alt=""><span><b>${f.name}</b><small>Now: ${jobLine(f)}</small><small class="who">${skillAt(f, t.trade) || 'New to this work'}</small></span></button>`).join('')}`; else { if (crew.length < 2) h += `<button class="btn go" data-a="hire">${crew.length ? 'Add a second worker' : 'Choose a worker'}</button> `; h += o.want ? '<button class="btn" data-a="shutdown">Close it for now</button>' : '<button class="btn" data-a="reopen">Open it again</button>'; if (!crew.length && o.want) h += '<p>If you choose nobody, a free helper will come when there is work.</p>'; } }
    if (o.type === 'pile') h += `<div class="chips">${chips(Object.fromEntries(Object.entries(o.stock).filter(x => x[1])))}</div>`;
    if (toolPic[o.type] || o.type === 'hearth') h += `<button class="btn" data-type="${o.type}">About it</button> `; if (t.cost && o.type !== 'lantern') h += '<button class="btn" data-a="remove">Take down</button>';
  }
  if (h !== shown) { const y = p.scrollTop; p.innerHTML = shown = h; p.scrollTop = y; } p.hidden = false;
}
$('#panel').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; if (follow(b)) return; if (!picked) { if (b.dataset.a === 'close' && tool) pickTool(tool); return; } const o = picked.o, d = b.dataset, a = d.a;
  if (a === 'close') picked = null; if (a === 'book') return openBook(true); if (a === 'change') changing = true; if (a === 'nochange') changing = false; if (a === 'hire') hiring = true; if (a === 'shutdown') { o.want = 0; for (const f of crewOf(o)) assign(f, 'any'); } if (a === 'reopen') o.want = 1; if (a === 'remove') { removeBuilding(o); picked = null; }
  if (d.job) { changing = false; giveJob(d.who, d.job); } if (d.hire) { hiring = false; giveJob(d.hire, o.id); } if (d.free) giveJob(d.free, 'any'); if (a === 'change' || a === 'hire') { panel(); $('#panel').scrollTop = 0; }
  panel();
};
function pickTool(t) { tool = tool === t ? null : t; plan = ghost = null; if (tool) picked = null; for (const b of $('#tools').querySelectorAll('button')) b.classList.toggle('on', b.dataset.t === tool); view.classList.toggle('aim', !!tool); if (tool) say(tool === 'trail' ? 'Drag from where your folk can walk. Water gets a bridge, cliffs get ladders' : 'Tap a flat spot to place it'); else $('#tip').hidden = true; toastT = tool ? 1e9 : 0; panel(); }
$('#tabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (tool && tool !== 'trail') pickTool(tool); group = b.dataset.g; drawBar(); if (tool) pickTool(tool), pickTool('trail'); listeners.tick(); $(`#tabs [data-g=${group}]`).focus(); };
$('#tools').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.t === 'craft') return openBook($('#book').hidden); if (b.dataset.t === 'people') return $('#ppl').hidden ? openPeople() : shut(); shut(); pickTool(b.dataset.t); };
const setSpeed = () => { $('#speed').textContent = speed + '×'; $('#pause').classList.toggle('on', paused); };
$('#pause').onclick = () => { paused = !paused; setSpeed(); }; $('#speed').onclick = () => { speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; setSpeed(); };
$('#sound').onclick = () => { muted = !muted; $('#sound').style.opacity = muted ? .35 : 1; };
let sure = 0; $('#again').onclick = () => { if (T - sure < 4) { sure = -9; newWorld(); picked = null; store(); say('A fresh valley'); for (const f of folk) f.body = null; folkLayer.clear(); goLook(60, 81, startH()); } else { sure = T; say('Tap again to start over with a new world'); } };

$('#turn').onclick = () => { spinTo += Math.PI / 2; };
let spinTo = 0; const startH = () => clamp(26 * Math.min(1, 640 / vw * 1.15) + (vw < 640 ? -3 : 0), 17, 23);

/* ---------- pointer ---------- */
const pts = new Map(); let drag = null, pinch = null;
const tells = p => { const n = Object.keys(p.need).map(k => `${p.need[k]} ${GOODS[k].toLowerCase().replace(/s$/, p.need[k] > 1 ? 's' : '')}`); if (p.tier) n.push(`${p.tier === 3 ? 'an' : 'a'} ${PICK[p.tier].n}`); return n.length ? 'Needs ' + n.join(', ') : 'Hands are enough'; };
function aim(x, y) { if (!BUILDABLE.includes(tool)) return; const w = toLand(x, y); ghost = canBuild(tool, w.x, w.z); const m = ghost.error || ghost.note || 'Good spot'; if ($('#tip').textContent !== m) { say(m); toastT = 1e9; } }
const mid2 = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
function zoomAt(x, y, h) { const u = (x - vw / 2), v = (y - vh / 2), k0 = 1 / zoom(); cam.h = h; hold(); const k = 1 - (1 / zoom()) / k0; pan(-u * k * k0 * zoom(), -v * k * k0 * zoom()); }
view.addEventListener('pointerdown', e => {
  if (!ac) { try { ac = new AudioContext(); } catch (_) { } } view.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); fly = null;
  if (pts.size === 2) { pinch = mid2(); drag = null; plan = null; return; }
  drag = { x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, w: toLand(e.clientX, e.clientY), far: false, pan: tool !== 'trail' || e.button > 0 }; aim(e.clientX, e.clientY);
});
view.addEventListener('pointermove', e => {
  if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && pts.size >= 2) { const m = mid2(); pan(m.x - pinch.x, m.y - pinch.y); zoomAt(m.x, m.y, cam.h * pinch.d / Math.max(20, m.d)); pinch = m; return; }
  aim(e.clientX, e.clientY); if (!drag) return; if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 7) drag.far = true; if (!drag.far) return;
  if (drag.pan) { pan(e.clientX - drag.px, e.clientY - drag.py); drag.px = e.clientX; drag.py = e.clientY; }
  else { const w = toLand(e.clientX, e.clientY); plan = planTrail(drag.w.x, drag.w.z, w.x, w.z, field(hearth().c, hearth().r)); }
});
function pickAt(x, y) { // the person under the finger, or else the building
  let best = null, bd = Math.max(20, zoom() * .75); for (const f of folk) if (!f.inside && f.body) { const q = toScreen(f.body.x, f.body.y + .9, f.body.z), d = Math.hypot(q[0] - x, (q[1] - y) * .7); if (d < bd) { bd = d; best = f; } } if (best) return { kind: 'folk', o: best };
  _v.set(x / vw * 2 - 1, 1 - y / vh * 2, -1).unproject(eye); const o = _v.clone(), d = away().clone().multiplyScalar(-1); let hit = null, near0 = 1e9; for (const b of builds) { const h = b.done || b.type === 'lantern' ? TALL[b.type] * .85 : 1.2, lo = [b.cx - b.w / 2, b.y - .4, b.cz - b.d / 2], hi = [b.cx + b.w / 2, b.y + h, b.cz + b.d / 2 + .6]; let t0 = -1e9, t1 = 1e9; [[o.x, d.x], [o.y, d.y], [o.z, d.z]].forEach(([p, v], i) => { const a = (lo[i] - p) / v, c = (hi[i] - p) / v; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); }); if (t0 < t1 && t0 < near0) { near0 = t0; hit = b; } } return hit ? { kind: 'build', o: hit } : null;
}
function lift(e) {
  if (!pts.delete(e.pointerId)) return; if (pinch) { if (!pts.size) pinch = null; drag = null; return; } if (!drag) return; const d = drag; drag = null; if (e.type === 'pointercancel') { plan = null; return; }
  if (d.pan && d.far) return;
  if (tool === 'trail') { if (!plan) return; const p = plan; plan = null; if (p.error) { say(p.error); toastT = 1e9; return; } const t = addTrail(p); pickTool(null); say('Trail planned. ' + tells(p), () => cancelTrail(t)); ping(440, .15); return; }
  if (tool) { aim(e.clientX, e.clientY); const p = ghost; if (p.error) { say(p.error); toastT = 1e9; return; } const k = tool, b = placeBuilding(k, p); pickTool(null); ghost = null; say(TYPES[k].name + (isHome(b) ? ' planned' : ' planned, but there is no trail to it yet'), () => { if (!b.done && !b.gone) removeBuilding(b); }); ping(440, .15); return; }
  picked = pickAt(e.clientX, e.clientY); if (picked && picked.kind === 'folk') { picked.o.love = 1.6; chirp(picked.o); } panel();
}
view.addEventListener('pointerup', lift); view.addEventListener('pointercancel', lift); view.addEventListener('contextmenu', e => e.preventDefault());
view.addEventListener('wheel', e => { e.preventDefault(); fly = null; zoomAt(e.clientX, e.clientY, cam.h * Math.exp(clamp(e.deltaY, -120, 120) * .0016)); }, { passive: false });
const keys = {}; addEventListener('keydown', e => { keys[e.key] = 1; if (e.key === 'Escape') { if (tool) pickTool(tool); shut(); picked = null; panel(); } if (e.key === 'q') spinTo -= Math.PI / 2; if (e.key === 'e') spinTo += Math.PI / 2; if (e.key === ' ' && document.activeElement.tagName !== 'BUTTON') $('#pause').click(); const n = +e.key; if (n >= 1 && n <= 8) { const b = $('#tools').querySelectorAll('button')[n - 1]; b && b.click(); } }); addEventListener('keyup', e => { delete keys[e.key]; }); addEventListener('blur', () => { for (const k in keys) delete keys[k]; });

/* ---------- signs over the valley ---------- */
function sign(x, y, good, part, bad) { const g = O2; rr(g, x - 17, y - 40, 34, 34, 7, 'rgba(30,27,24,.9)'); poly(g, [[x - 5, y - 7], [x + 5, y - 7], [x, y]], 'rgba(30,27,24,.9)'); if (part !== undefined) { g.lineWidth = 3; g.strokeStyle = '#4b4338'; g.beginPath(); g.arc(x, y - 23, 14, 0, TAU); g.stroke(); g.strokeStyle = '#d9a14a'; g.lineCap = 'round'; g.beginPath(); g.arc(x, y - 23, 14, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(.001, part)); g.stroke(); } if (typeof good === 'string') item(g, good, x, y - 23, part !== undefined ? .82 : 1); else good(x, y - 23); if (bad) { el(g, x + 14, y - 37, 6, 6, '#c4513a'); g.fillStyle = '#fff'; g.font = '800 10px "Alegreya Sans",sans-serif'; g.textAlign = 'center'; g.fillText('!', x + 14, y - 33.5); } }
const word = (t, c, s) => (x, y) => { O2.fillStyle = c; O2.font = `800 ${s}px "Alegreya Sans",sans-serif`; O2.textAlign = 'center'; O2.fillText(t, x, y + s * .34); };
function tag(x, y, a, b) { const g = O2; g.font = '700 14px "Alegreya Sans",sans-serif'; const w = Math.max(g.measureText(a).width, (g.font = '500 13px "Alegreya Sans",sans-serif', b ? g.measureText(b).width : 0)) + 14, h = b ? 36 : 21; rr(g, x - w / 2, y, w, h, 5, 'rgba(30,27,24,.8)'); g.textAlign = 'center'; g.fillStyle = '#f3e9d6'; g.font = '700 14px "Alegreya Sans",sans-serif'; g.fillText(a, x, y + 15); if (b) { g.fillStyle = '#d8c79f'; g.font = '500 13px "Alegreya Sans",sans-serif'; g.fillText(b, x, y + 30); } }
function drawTrail(cells, from, good) { const g = O2; for (let i = from; i < cells.length; i++) { const [c, r, y, kind] = cells[i]; if (!sees(c, y, r, 2)) continue; const q = [[.08, .08], [.92, .08], [.92, .92], [.08, .92]].map(([a, b]) => toScreen(c + a, y + .05, r + b)); g.globalAlpha = .82; poly(g, q, good ? { plank: '#e2b878', rung: '#f6e7bd', dig: '#e9a45c' }[kind] || '#efe0b4' : '#e0644a'); g.globalAlpha = 1; if (kind === 'rung' && good) { const p = toScreen(c + .5, y, r + .5); g.strokeStyle = '#5a4532'; g.lineWidth = 1.5; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(p[0] - 5, p[1] - 4 + k * 4); g.lineTo(p[0] + 5, p[1] - 4 + k * 4); g.stroke(); } } } }
function overlay() {
  O2.clearRect(0, 0, vw, vh); for (const t of trails) drawTrail(t.cells, t.i, true); if (plan) { drawTrail(plan.cells, 0, !plan.error); const m = plan.error || tells(plan); if ($('#tip').textContent !== m) { say(m); toastT = 1e9; } }
  if (ghost && tool && TYPES[tool]) { const { w, d } = TYPES[tool], x = ghost.x - (w % 2 ? w / 2 : w / 2 + .5), z = ghost.r - d, y = ghost.y + .06, q = [[x, z], [x + w, z], [x + w, z + d], [x, z + d]].map(([a, b]) => toScreen(a, y, b)); O2.strokeStyle = ghost.error ? '#e0644a' : '#f3e3b8'; O2.lineWidth = 2; O2.beginPath(); q.forEach((p, i) => i ? O2.lineTo(p[0], p[1]) : O2.moveTo(p[0], p[1])); O2.closePath(); O2.stroke(); }
  const busy = new Map(); for (const m of making()) if (!busy.has(m.b)) busy.set(m.b, m);
  for (const b of builds) { if (!sees(b.cx, b.y, b.cz, 5)) continue; const p = toScreen(b.cx, b.y + (b.done ? TALL[b.type] + .2 : b.prog > 0 ? TALL[b.type] * .8 : 1.2), b.cz), m = busy.get(b);
    if (m && b.type !== 'hearth') sign(p[0], p[1], m.id, m.part, m.state === 'short'); else if (m && m.state === 'work') sign(p[0], p[1], m.id, m.part);
    else if (!b.done && b.type !== 'chest' && b.type !== 'lantern') { const miss = Object.keys(b.need).find(r => (b.stock[r] || 0) < b.need[r]); if (!isHome(b)) sign(p[0], p[1], word('?', '#ef8f74', 22), undefined, true); else if (miss && !(hearth().stock[miss] > 0)) sign(p[0], p[1], miss, undefined, true); }
    else if (b.done && b.type === 'mine' && b.lack) sign(p[0], p[1], 'pick' + Math.max(1, Math.min(...Object.keys(b.veins).filter(k => b.left[k] > 0).map(veinTier))), undefined, true);
    if (picked && picked.o === b) { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => toScreen(b.cx + s * (b.w / 2 + .1), b.y + .08, b.cz + t * (b.d / 2 + .1))); O2.strokeStyle = 'rgba(243,210,138,.9)'; O2.lineWidth = 2; O2.beginPath(); q.forEach((v, i) => i ? O2.lineTo(v[0], v[1]) : O2.moveTo(v[0], v[1])); O2.closePath(); O2.stroke(); } }
  for (const t of trails) { const k = lacks(t); if (k && (k.startsWith('pick') || !(hearth().stock[k] > 0)) && !folk.some(f => f.task && f.task.refs.includes(t) && f.pick && 'pick' + f.pick.t >= k)) { const q = tip(t), p = toScreen(q.c + .5, topOf(ix(q.c, q.r)) + 1.6, q.r + .5); sign(p[0], p[1], k, undefined, true); } }
  for (const f of folk) { if (f.inside || !f.body || !sees(f.x, f.y, f.z)) continue; const B = f.body, me = picked && picked.o === f; if (me || cam.h < 11.5) { const p = toScreen(B.x, B.y - .18, B.z); tag(p[0], p[1], f.name, me || cam.h < 9.5 ? jobName(f) : ''); } if (me) { const p = toScreen(B.x, B.y + 2.15, B.z), y = p[1] + Math.sin(T * 3) * 2; poly(O2, [[p[0] - 8, y - 11], [p[0] + 8, y - 11], [p[0], y]], 'rgba(20,16,12,.7)'); poly(O2, [[p[0] - 6, y - 10], [p[0] + 6, y - 10], [p[0], y - 2]], '#f3d28a'); } if (f.food < .08 || f.rest < .05) { const p = toScreen(B.x, B.y + 2, B.z); sign(p[0], p[1], f.food < .08 ? 'bread' : word('zz', '#c3cfe6', 15)); } }
}

/* ---------- the loop ---------- */
let last = 0, acc = 0, slowT = 0, frames = 0;
function tickFrame(ms) {
  const real = (ms - last) / 1000 || 0, dt = Math.min(.1, real); last = ms; T += dt;
  const v = 620 * dt; for (const [k, x, y] of [['ArrowLeft', 1, 0], ['ArrowRight', -1, 0], ['ArrowUp', 0, 1], ['ArrowDown', 0, -1]]) if (keys[k]) { fly = null; pan(x * v, y * v); }
  if (Math.abs(spinTo - spin) > .001) { spin += (spinTo - spin) * (calm ? 1 : 1 - Math.exp(-dt * 7)); hold(); } else spin = spinTo;
  if (fly) { const k = 1 - Math.exp(-dt * 4); cam.x += (fly.x - cam.x) * k; cam.z += (fly.z - cam.z) * k; cam.h += (fly.h - cam.h) * k; const d = Math.abs(fly.x - cam.x) + Math.abs(fly.z - cam.z), was = [cam.x, cam.z]; hold(); if (d < .06 || Math.abs(was[0] - cam.x) + Math.abs(was[1] - cam.z) > 0) fly = null; }
  if (toastT < 1e8 && (toastT -= dt) <= 0 && !$('#tip').hidden) $('#tip').hidden = true;
  if (!paused) { acc += dt * speed; while (acc > 1 / 30) { update(1 / 30); acc -= 1 / 30; } }
  // on a slow machine, draw fewer pixels rather than fewer steps
  if (!document.hidden && real < 1) { slowT += real; if (++frames >= 45) { const f = slowT / frames; frames = slowT = 0; if (f > .036 && quality > .5) { quality = Math.max(.5, quality * .82); size(); } } }
  render(paused ? 0 : dt * speed, dt); requestAnimationFrame(tickFrame);
}
function start(d) {
  let s = d && d.v ? d : null, note = ''; if (!s) try { s = JSON.parse(localStorage.getItem(KEY)) || JSON.parse(localStorage.getItem(OLDKEY)); } catch (e) { }
  try { if (s && s.v === 4) load(s); else if (s && s.v >= 2) { moveIn(s); note = 'Your folk moved to a new valley and brought their goods, coins and skills'; } else newWorld(); } catch (e) { console.error(e); newWorld(); }
  new ResizeObserver(() => document.documentElement.style.setProperty('--under', $('#top').offsetHeight + 18 + 'px')).observe($('#top'));
  addEventListener('resize', size); size(); cam.h = startH(); const F = fire0(); { const a = away(), t = (5 - landAt(F.x, F.z)) / a.y; cam.x = F.x + 2.5 + a.x * t; cam.z = F.z + a.z * t; } hold(); setSpeed(); update(1 / 30); listeners.tick(); if (note) { say(note); toastT = 9; } for (const m of chunks) shapeChunk(m); reshaped.length = 0; requestAnimationFrame(tickFrame);
}
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => save()); if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
addEventListener('visibilitychange', () => { if (document.hidden) store(); });
