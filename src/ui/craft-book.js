import { BUILDINGS } from '../data/buildings.js';
import { GOODS } from '../data/goods.js';
import { RECIPES, recipe } from '../data/recipes.js';
import { cancelCraft, craftList, planMissingParts, stationFor } from '../sim/crafting.js';
import { hearth, state } from '../sim/state.js';
import { $ } from '../util/dom.js';
import { closePage, openPage } from './almanac.js';
import { chips } from './chips.js';
import { makeList, oneName, ring } from './making.js';
import { drawPanel } from './panel.js';
import { goodPic } from './pictures.js';
import { ping } from './sound.js';
import { listWords, lower } from './text.js';
import { pickTool } from './toolbar.js';
import { ui } from './ui-state.js';
import { purpose } from './uses.js';

export function drawBook() {
  if ($('#book').hidden) return;
  const s = hearth().stock,
    l = craftList();
  let h = `<section class="now"><h3>Being made now</h3>${l.length ? l.map((m) => `<div class="job ${m.state}"><i class="ring" ${ring(Math.round(m.part * 20) / 20)}><img src="${goodPic[m.id]}" alt=""></i><span><b>${oneName(recipe(m.id))}</b><small>${BUILDINGS[m.b.type].name}. ${m.text}</small></span><button data-stop="${m.b.id}:${m.i}" aria-label="Cancel ${oneName(recipe(m.id))}">Cancel</button></div>`).join('') : '<p>Nothing yet. Tap Make on anything below and a free helper will start on it.</p>'}</section>`;
  for (const [at, title] of [
    ['hearth', 'By hand, at the hearth'],
    ['bench', 'Workbench'],
    ['kiln', 'Kiln'],
    ['forge', 'Smithy'],
  ]) {
    const st = state.builds.find((b) => b.type === at && b.done),
      soon = state.builds.some((b) => b.type === at);
    h +=
      `<section><h3>${title}${st ? '' : soon ? '<small>Being built</small>' : `<button class="btn" data-build="${at}">Build one first</button>`}</h3><div class="cards">` +
      RECIPES.filter((r) => r.at === at)
        .map((r) => {
          const n = st ? st.queue.filter((q) => q === r.id).length + (st.now === r.id ? 1 : 0) : 0,
            no = Object.keys(r.in).filter((k) => (s[k] || 0) < r.in[k]),
            keep = (st && st.auto[r.id]) || 0;
          return `<div class="rec"><div class="rh"><img src="${goodPic[r.id]}" alt=""><span><b>${oneName(r)}</b><small>${s[r.id] || 0} in store. ${purpose(r.id)}</small></span></div><div class="chips flow">${chips(r.in, s)}<span>→</span>${chips({ [r.id]: r.n })}</div>${st ? `<small class="${no.length ? 'for' : 'can'}">${n ? `${n} ordered` : no.length ? (no.every((k) => recipe(k) && stationFor(k)) ? 'The missing parts will be made first' : `Short of ${listWords(no.map((k) => lower(GOODS[k])))}`) : 'You have everything for this'}</small>` : ''}<div class="acts"><button class="go" data-make="${r.id}" ${st ? '' : 'disabled'}>Make ${r.n}</button><span class="keep">Always keep<button data-keep="${r.id}" data-by="-1" aria-label="Keep fewer" ${keep ? '' : 'disabled'}>−</button><output>${keep}</output><button data-keep="${r.id}" data-by="1" aria-label="Keep more" ${st ? '' : 'disabled'}>+</button></span></div></div>`;
        })
        .join('') +
      '</div></section>';
  }
  if (h !== ui.bookAt) {
    const f = /** @type {HTMLElement | null} */ (document.activeElement),
      d = (f && f.dataset) || {},
      m = d.make ? `[data-make=${d.make}]` : d.keep ? `[data-keep=${d.keep}][data-by="${d.by}"]` : '',
      y = $('#book').scrollTop;
    $('#recipes').innerHTML = ui.bookAt = h;
    $('#book').scrollTop = y;
    if (m && $(`#book ${m}`)) $(`#book ${m}`).focus({ preventScroll: true });
  }
}

export function closeAll() {
  $('#book').hidden = true;
  closePage();
  $('#ppl').hidden = true;
}

export function openBook(on) {
  closeAll();
  $('#book').hidden = !on;
  if (on) {
    if (ui.tool) pickTool(ui.tool);
    ui.picked = null;
    drawPanel();
    $('#tip').hidden = true;
    ui.bookAt = '';
  }
  drawBook();
}

$('#book').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (b.className === 'x') return openBook(false);
  if (d.good) return openPage('good', d.good);
  if (d.build) {
    openBook(false);
    return pickTool(d.build);
  }
  if (d.stop) {
    const [id, i] = d.stop.split(':'),
      st = state.builds.find((b) => b.id === +id);
    if (st) cancelCraft(st, i === 'now' ? 'now' : +i);
  }
  const st = stationFor(d.make || d.keep || 'plank');
  if (d.make && st) {
    st.queue.push(d.make);
    planMissingParts();
    ping(440, 0.12, 0.03);
  }
  if (d.keep && st) {
    const r = recipe(d.keep),
      n = Math.max(0, (st.auto[d.keep] || 0) + d.by * r.n);
    if (n) st.auto[d.keep] = n;
    else delete st.auto[d.keep];
    ping(d.by > 0 ? 390 : 330, 0.1, 0.03);
  }
  drawBook();
  makeList();
};
