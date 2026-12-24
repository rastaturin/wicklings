import { BUILDABLE, BUILDINGS } from '../data/buildings.js';
import { GOODS, PICK } from '../data/goods.js';
import { MATERIALS } from '../data/materials.js';
import { RANKS, TRADES } from '../data/people.js';
import { recipe } from '../data/recipes.js';
import { removeBuilding } from '../sim/buildings.js';
import { craftList } from '../sim/crafting.js';
import { rank } from '../sim/folk.js';
import { assign, crewOf } from '../sim/jobs.js';
import { bedOf } from '../sim/needs.js';
import { veinGood, veinTier } from '../sim/quarry.js';
import { hearth, state } from '../sim/state.js';
import { buildingStatus } from '../sim/status.js';
import { flowPerDay, mealsInStore } from '../sim/stock.js';
import { $ } from '../util/dom.js';
import { follow } from './almanac.js';
import { chips } from './chips.js';
import { openBook } from './craft-book.js';
import { oneName, ring } from './making.js';
import { giveJob, jobCards, jobLine, skillAt, whyLine } from './people.js';
import { facePic, goodPic, toolPic } from './pictures.js';
import { listWords, lower } from './text.js';
import { pickTool } from './toolbar.js';
import { ui } from './ui-state.js';
import { purpose } from './uses.js';

let changing = false;
let hiring = false;
let lastPick = null;

const meter = (n, v, warn) =>
  `<div class="meter"><span>${n}</span><i><b style="width:${Math.round(v * 100)}%" class="${v < warn ? 'bad' : ''}"></b></i></div>`;

export function drawPanel() {
  const p = $('#panel'),
    o = ui.picked && ui.picked.o;
  if (o !== lastPick) {
    lastPick = o;
    changing = hiring = false;
  }
  if (o && (o.gone || (o.type && !state.builds.includes(o)))) ui.picked = null;
  const plan = !ui.picked && BUILDABLE.includes(ui.tool);
  p.classList.toggle('plan', plan);
  document.body.classList.toggle('busy', plan || !!ui.picked);
  if (!ui.picked && !plan) {
    p.hidden = true;
    ui.shown = '';
    return;
  }
  let h = '<button class="x" data-a="close" aria-label="Close">×</button>';
  if (plan) {
    const T = BUILDINGS[ui.tool];
    h += `<h2>${T.name}</h2><p>${T.text}</p><div class="chips">${chips(T.cost, hearth().stock)}</div>`;
    if (T.in || T.out)
      h += `<div class="chips flow">${T.in ? chips(T.in) : ''}<span>→</span>${chips({ [T.out]: T.n || 2 })}</div>`;
    if (T.out) h += `<p>${GOODS[T.out]}: ${lower(purpose(T.out))}</p>`;
    h += `<button class="btn" data-type="${ui.tool}">More about it</button>`;
  } else if (ui.picked.kind === 'folk') {
    const gear = [];
    if (o.pick)
      gear.push(
        `${PICK[o.pick.t].n} (${Math.max(1, Math.round((o.pick.n / PICK[o.pick.t].uses) * 100))}% left)`,
      );
    if (o.axe > 0) gear.push('axe');
    if (o.hammer > 0) gear.push('hammer');
    if (o.scythe > 0) gear.push('scythe');
    if (o.barrow) gear.push('barrow');
    h += `<div class="who"><img src="${facePic(o)}" alt=""><span><h2>${o.name}</h2><b>${jobLine(o)}</b><small>${o.task ? o.task.says : 'Resting'}</small></span></div>`;
    if (changing)
      h += `<h3>Choose a job for ${o.name}</h3>${jobCards(o)}<button class="btn" data-a="nochange">Keep the job</button>`;
    else {
      h += `<p>${whyLine(o)}</p><button class="btn go" data-a="change">Change job</button>${o.food < 0.08 ? '<p><strong>Hungry, so a third slower.</strong></p>' : ''}${o.rest < 0.08 ? '<p><strong>Exhausted.</strong></p>' : ''}${o.dim ? '<p>Working slowly in the dark. A lamp post would help.</p>' : ''}${meter('Food', o.food, 0.15)}${meter('Rest', o.rest, 0.15)}`;
      const sk = Object.keys(o.skill)
        .filter((k) => o.skill[k] >= 1)
        .sort((a, b) => o.skill[b] - o.skill[a])
        .slice(0, 3);
      if (sk.length)
        h += `<p class="skills">${sk.map((k) => `<span>${TRADES[k]}: <b>${RANKS[rank(o, k)]}</b></span>`).join('')}</p>`;
      if (gear.length) h += `<p>Carries ${listWords(gear)}.</p>`;
    }
  } else {
    const t = BUILDINGS[o.type],
      st = o.type === 'pile' || o.type === 'hearth' ? null : buildingStatus(o);
    h += `<h2>${t.name}</h2>`;
    if (st) h += `<p class="st ${st[0]}">${st[1]}</p>`;
    h += `<p>${t.text}</p>`;
    if (!o.done && t.cost) h += `<div class="chips">${chips(o.need, o.stock)}</div>`;
    if (o.done && t.in)
      h += `<div class="chips flow">${chips(t.in, o.stock)}<span>→</span>${chips({ [t.out]: t.n })}</div>`;
    if (o.done && t.out) {
      const [a, b] = flowPerDay(t.out);
      h += `<p>${GOODS[t.out]}: ${a} made and ${b} used in the last day. ${purpose(t.out)}</p>`;
    }
    if (o.left) {
      const m = Math.max(...Object.values(o.veins));
      h +=
        '<h3>Left in the ground</h3>' +
        Object.keys(o.veins)
          .filter((k) => o.veins[k] / m > 0.04)
          .sort((a, b) => o.veins[b] - o.veins[a])
          .map((k) => {
            const g = veinGood(k),
              T = veinTier(k);
            return `<button class="vein" data-good="${g}"><img src="${goodPic[g]}" alt=""><span>${k === 'glow' ? 'Glowstone' : MATERIALS[k].n[0].toUpperCase() + MATERIALS[k].n.slice(1)}${T ? `, ${PICK[T].n}` : ', by hand'}</span><b>${o.left[k]}</b></button>`;
          })
          .join('');
    }
    if (t.beds)
      h += `<p>${state.folk.filter((f) => bedOf(f) === o).length} of ${t.beds} beds taken. ${state.folk.filter((f) => f.inside === o).length} asleep.</p>`;
    if (o.type === 'hearth')
      h += `<p>Food for ${(mealsInStore() / state.folk.length).toFixed(1)} days. ${hearth().stock.firewood || 0} firewood for the nights.</p>`;
    if (o.type === 'hearth' || (t.station && o.done))
      h += '<button class="btn go" data-a="book">Order something</button> ';
    if (o.type === 'dock' && o.done)
      h += `<p>${state.coins} coins. ${state.boat.on > 0 ? 'The barge is here.' : `Next barge in ${Math.max(0, Math.ceil(state.boat.t / 5) * 5)} seconds.`}</p><button class="btn go" data-page="trade">Trade</button> `;
    if (o.done && (t.station || o.type === 'hearth')) {
      const l = craftList().filter((m) => m.b === o);
      h += `<h3>Being made here</h3>${l.length ? l.map((m) => `<div class="job ${m.state}"><i class="ring" ${ring(Math.round(m.part * 20) / 20)}><img src="${goodPic[m.id]}" alt=""></i><span><b>${oneName(recipe(m.id))}</b><small>${m.text}</small></span></div>`).join('') : '<p>Nothing at the moment.</p>'}`;
    }
    if (o.done && t.job) {
      const crew = crewOf(o);
      h += `<h3>Who works here</h3>${crew.map((f) => `<div class="job"><img class="fc" src="${facePic(f)}" alt=""><span><b>${f.name}</b><small>${f.pin ? 'You chose them' : 'Came by themselves'}${skillAt(f, t.trade) ? '. ' + skillAt(f, t.trade) : ''}</small></span><button data-free="${f.id}" aria-label="Free ${f.name} from this job">Free</button></div>`).join('')}`;
      if (hiring)
        h += `<p>Who should work here?</p>${state.folk
          .filter((f) => f.job !== o)
          .sort((a, b) => (b.skill[t.trade] || 0) - (a.skill[t.trade] || 0))
          .map(
            (f) =>
              `<button class="jobc" data-hire="${f.id}"><img src="${facePic(f)}" alt=""><span><b>${f.name}</b><small>Now: ${jobLine(f)}</small><small class="who">${skillAt(f, t.trade) || 'New to this work'}</small></span></button>`,
          )
          .join('')}`;
      else {
        if (crew.length < 2)
          h += `<button class="btn go" data-a="hire">${crew.length ? 'Add a second worker' : 'Choose a worker'}</button> `;
        h += o.want
          ? '<button class="btn" data-a="shutdown">Close it for now</button>'
          : '<button class="btn" data-a="reopen">Open it again</button>';
        if (!crew.length && o.want)
          h += '<p>If you choose nobody, a free helper will come when there is work.</p>';
      }
    }
    if (o.type === 'pile')
      h += `<div class="chips">${chips(Object.fromEntries(Object.entries(o.stock).filter((x) => x[1])))}</div>`;
    if (toolPic[o.type] || o.type === 'hearth')
      h += `<button class="btn" data-type="${o.type}">About it</button> `;
    if (t.cost && o.type !== 'lantern') h += '<button class="btn" data-a="remove">Take down</button>';
  }
  if (h !== ui.shown) {
    const y = p.scrollTop;
    p.innerHTML = ui.shown = h;
    p.scrollTop = y;
  }
  p.hidden = false;
}

$('#panel').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (follow(b)) return;
  if (!ui.picked) {
    if (b.dataset.a === 'close' && ui.tool) pickTool(ui.tool);
    return;
  }
  const o = ui.picked.o,
    d = b.dataset,
    a = d.a;
  if (a === 'close') ui.picked = null;
  if (a === 'book') return openBook(true);
  if (a === 'change') changing = true;
  if (a === 'nochange') changing = false;
  if (a === 'hire') hiring = true;
  if (a === 'shutdown') {
    o.want = 0;
    for (const f of crewOf(o)) assign(f, 'any');
  }
  if (a === 'reopen') o.want = 1;
  if (a === 'remove') {
    removeBuilding(o);
    ui.picked = null;
  }
  if (d.job) {
    changing = false;
    giveJob(d.who, d.job);
  }
  if (d.hire) {
    hiring = false;
    giveJob(d.hire, o.id);
  }
  if (d.free) giveJob(d.free, 'any');
  if (a === 'change' || a === 'hire') {
    drawPanel();
    $('#panel').scrollTop = 0;
  }
  drawPanel();
};
