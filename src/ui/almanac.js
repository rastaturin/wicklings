import { BUILDINGS } from '../data/buildings.js';
import { ABOUT, GOODS, PRICE } from '../data/goods.js';
import { TRADES } from '../data/people.js';
import { RECIPES } from '../data/recipes.js';
import { goLook } from '../render/camera.js';
import { buyAt, marketRate, sellAt } from '../sim/barge.js';
import { stationFor } from '../sim/crafting.js';
import { hearth, state } from '../sim/state.js';
import { flowPerDay, mealsInStore } from '../sim/stock.js';
import { $ } from '../util/dom.js';
import { chips, rows } from './chips.js';
import { openPeople } from './people.js';
import { coinPic, goodPic, hatPic, toolPic } from './pictures.js';
import { ping } from './sound.js';
import { lower } from './text.js';
import { pickTool } from './toolbar.js';
import { ui } from './ui-state.js';
import { purpose, sourcesOf, usesOf } from './uses.js';

const flowText = (r) => {
  const [a, b] = flowPerDay(r);
  return `<div class="figs"><span><b>${hearth().stock[r] || 0}</b>in store</span><span><b>${a}</b>made in the last day</span><span><b>${b}</b>used in the last day</span>${PRICE[r] ? `<span><b>${sellAt(r)}</b>coins each when sold</span>` : ''}</div>`;
};

function typeText(k) {
  // a building in full
  const spec = BUILDINGS[k];
  let h = `<p>${spec.text}</p>`;
  if (spec.cost) h += `<h3>Needs to be built</h3><div class="chips">${chips(spec.cost)}</div>`;
  if (spec.in)
    h += `<h3>Each round, about ${spec.sec} seconds</h3><div class="chips">${chips(spec.in)}<span>→</span>${chips({ [spec.out]: spec.makes })}</div>`;
  else if (spec.out)
    h += `<h3>${k === 'field' ? 'Each harvest' : k === 'wood' ? 'Each tree' : `Each round, about ${spec.sec} seconds`}</h3><div class="chips">${chips({ [spec.out]: spec.makes || 2 })}</div>`;
  if (spec.job)
    h += `<h3>Who works here</h3><p>One ${lower(spec.job)}, or two for twice the output. Practice in ${lower(TRADES[spec.trade])} makes them faster.${{ wood: ' They pick up an axe if there is one in store.', mine: ' They pick up the best pick in store. A stone pick reaches limestone, coal and ore; iron reaches glowstone; steel reaches granite.', field: ' They pick up a scythe if there is one in store.' }[k] || ''}</p>`;
  if (spec.out)
    h +=
      `<h3>What ${lower(GOODS[spec.out])} are for</h3>`.replace(/(bread|flour|grain) are/, '$1 is') +
      rows(usesOf(spec.out));
  if (spec.station)
    h +=
      '<h3>What it can make</h3>' +
      rows(
        RECIPES.filter((recipe) => recipe.at === k).map((recipe) => [
          goodPic[recipe.id],
          GOODS[recipe.id],
          purpose(recipe.id),
          'g:' + recipe.id,
        ]),
      );
  if (k === 'mine')
    h +=
      '<h3>What it can dig up</h3>' +
      rows(
        ['clay', 'stone', 'coal', 'ore', 'sand', 'glow'].map((r) => [
          goodPic[r],
          GOODS[r],
          purpose(r),
          'g:' + r,
        ]),
      );
  return h;
}

let pageAt = '';

export function openPage(kind, id, back) {
  if (ui.page && !back) ui.trail.push(ui.page);
  ui.page = { kind, id };
  pageAt = '';
  $('#book').hidden = true;
  $('#ppl').hidden = true;
  $('#alm').hidden = false;
  drawAlmanac();
  $('#alm').scrollTop = 0;
}

export function closePage() {
  ui.page = null;
  ui.trail = [];
  $('#alm').hidden = true;
}

function drawAlmanac() {
  if (!ui.page) return;
  const { kind, id } = ui.page,
    store = hearth().stock;
  let t = '',
    h = '';
  if (kind === 'good') {
    t = `<img src="${goodPic[id]}" alt="">${GOODS[id]}`;
    const recipe = RECIPES.find((recipe) => recipe.id === id),
      building = recipe && stationFor(id);
    h =
      `<p>${ABOUT[id]}</p>${flowText(id)}` +
      (recipe
        ? `<button class="btn go" data-make="${id}" ${building ? '' : 'disabled'}>${building ? `Craft ${recipe.makes > 1 ? recipe.makes : 'one'}` : `Build a ${lower(BUILDINGS[recipe.at].name)} to craft this`}</button>${building && building.queue.includes(id) ? ` ${building.queue.filter((x) => x === id).length} waiting` : ''}`
        : '') +
      `<div class="two"><section><h3>What it is used for</h3>${rows(usesOf(id))}</section><section><h3>Where it comes from</h3>${rows(sourcesOf(id))}</section></div>`;
  }
  if (kind === 'type') {
    t = `<img src="${id === 'hearth' ? hatPic.any : toolPic[id]}" alt="">${BUILDINGS[id].name}`;
    h = typeText(id);
    if (id === 'hearth')
      h +=
        '<h3>Made by hand here</h3>' +
        rows(
          RECIPES.filter((recipe) => recipe.at === 'hearth').map((recipe) => [
            goodPic[recipe.id],
            GOODS[recipe.id],
            purpose(recipe.id),
            'g:' + recipe.id,
          ]),
        );
  }
  if (kind === 'food') {
    const d = mealsInStore() / state.folk.length,
      [b1, b2] = flowPerDay('bread'),
      [c1, c2] = flowPerDay('berry');
    t = `<img src="${goodPic.bread}" alt="">Food`;
    h =
      `<p>Everybody eats about one full meal a day. Hungry people keep working, but a third slower. Nobody starves.</p><div class="figs"><span><b>${d.toFixed(1)}</b>days in store</span><span><b>${b1 + c1 * 0.5}</b>meals made in the last day</span><span><b>${b2 + c2 * 0.5}</b>eaten in the last day</span><span><b>${state.folk.filter((person) => person.food < 0.08).length}</b>hungry now</span></div><h3>From field to table</h3>` +
      rows(
        [
          ['berry', 'Half a meal each. Quick to start'],
          ['grain', 'The field gives nine at each harvest'],
          ['flour', 'Ground at the windmill'],
          ['bread', 'A full meal. Four loaves from two flour'],
        ].map(([r, d]) => [goodPic[r], GOODS[r], d, 'g:' + r]),
      );
  }
  if (kind === 'trade') {
    const building = state.buildings.find((building) => building.type === 'dock' && building.done),
      q = building ? building.orders : {};
    t = `<img src="${coinPic}" alt="">River trade`;
    h = building
      ? `<div class="figs"><span><b>${state.coins}</b>coins</span><span><b>${state.boat.on > 0 ? 'Here now' : Math.max(0, Math.ceil(state.boat.t / 5) * 5) + ' s'}</b>${state.boat.on > 0 ? 'taking on goods' : 'until the next barge'}</span></div><p>${state.boat.note || 'Set how many to sell or buy. Goods for sale are carried to the hoist first, and the barge trades when it lands.'} Prices drop as you sell and rise as you buy.</p><div class="trade">${Object.keys(
          PRICE,
        )
          .filter(
            (r) =>
              state.made[r] ||
              store[r] ||
              ['iron', 'glass', 'grain', 'coal', 'sand', 'clay', 'stone', 'plank'].includes(r),
          )
          .map((r) => {
            const n = q[r] || 0,
              m = marketRate(r);
            return `<div class="deal"><button data-good="${r}" title="About ${lower(GOODS[r])}"><img src="${goodPic[r]}" alt=""></button><span><b>${GOODS[r]}</b><small>${store[r] || 0} in store. Sell ${sellAt(r)}, buy ${buyAt(r)} <em class="${m > 1.08 ? 'up' : m < 0.92 ? 'down' : ''}">${m > 1.08 ? 'high' : m < 0.92 ? 'low' : ''}</em></small></span><button data-sell="${r}" aria-label="Sell one more ${lower(GOODS[r])}">Sell</button><output>${n < 0 ? 'sell ' + -n : n > 0 ? 'buy ' + n : '0'}</output><button data-buy="${r}" aria-label="Buy one more ${lower(GOODS[r])}">Buy</button></div>`;
          })
          .join('')}</div>`
      : `<p>Build a trading hoist on the river bank and a river barge will call every four minutes. Sell what you have too much of, and buy what your ground doesn’t give you.</p><button class="btn go" data-place="dock">Place a trading hoist</button><h3>What it needs</h3><div class="chips">${chips(BUILDINGS.dock.cost)}</div>`;
  }
  h =
    `<h2>${t}</h2>${ui.trail.length ? '<button class="back" data-a="back">Back</button>' : ''}<button class="x" aria-label="Close">×</button>` +
    h;
  if (h !== pageAt) {
    const f = /** @type {HTMLElement | null} */ (document.activeElement),
      k = f && $('#alm').contains(f) ? Object.entries(f.dataset)[0] : null,
      y = $('#alm').scrollTop;
    $('#alm').innerHTML = pageAt = h;
    $('#alm').scrollTop = y;
    if (k) {
      const n = $(`#alm [data-${k[0]}="${k[1]}"]`);
      n && n.focus({ preventScroll: true });
    }
  }
}

export function follow(b) {
  const d = b.dataset;
  if (d.good) openPage('good', d.good);
  else if (d.type) openPage('type', d.type);
  else if (d.page === 'folk') openPeople();
  else if (d.page) openPage(d.page);
  else return false;
  return true;
}

$('#alm').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (b.className === 'x') return closePage();
  if (d.a === 'back') {
    const p = ui.trail.pop();
    return openPage(p.kind, p.id, true);
  }
  if (follow(b)) return;
  if (d.make) {
    stationFor(d.make).queue.push(d.make);
    ping(440, 0.12, 0.03);
  }
  if (d.place) {
    closePage();
    if (ui.tool !== d.place) pickTool(d.place);
    goLook(86, 84, 24);
    return;
  }
  const building = state.buildings.find((building) => building.type === 'dock' && building.done),
    r = d.sell || d.buy;
  if (r && building) {
    const n = (building.orders[r] || 0) + (d.sell ? -1 : 1);
    if (n) building.orders[r] = n;
    else delete building.orders[r];
    ping(d.sell ? 330 : 390, 0.1, 0.03);
  }
  drawAlmanac();
};

$('#goods').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) {
    ui.trail = [];
    ui.page = null;
    follow(b);
  }
};
