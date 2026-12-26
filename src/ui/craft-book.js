import { BUILDINGS } from '../data/buildings.js';
import { GOODS } from '../data/goods.js';
import { RECIPES, recipeFor } from '../data/recipes.js';
import { craftList } from '../sim/craft-list.js';
import { cancelCraft, stationFor } from '../sim/crafting.js';
import { planMissingParts } from '../sim/missing-parts.js';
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
  const store = hearth().stock,
    l = craftList();
  let h = `<section class="now"><h3>Being made now</h3>${l.length ? l.map((m) => `<div class="job ${m.state}"><i class="ring" ${ring(Math.round(m.part * 20) / 20)}><img src="${goodPic[m.id]}" alt=""></i><span><b>${oneName(recipeFor(m.id))}</b><small>${BUILDINGS[m.building.type].name}. ${m.text}</small></span><button data-stop="${m.building.id}:${m.place}" aria-label="Cancel ${oneName(recipeFor(m.id))}">Cancel</button></div>`).join('') : '<p>Nothing yet. Tap Make on anything below and a free helper will start on it.</p>'}</section>`;
  for (const [at, title] of [
    ['hearth', 'By hand, at the hearth'],
    ['bench', 'Workbench'],
    ['kiln', 'Kiln'],
    ['forge', 'Smithy'],
  ]) {
    const building = state.buildings.find((other) => other.type === at && other.done),
      soon = state.buildings.some((other) => other.type === at);
    h +=
      `<section><h3>${title}${building ? '' : soon ? '<small>Being built</small>' : `<button class="btn" data-build="${at}">Build one first</button>`}</h3><div class="cards">` +
      RECIPES.filter((recipe) => recipe.at === at)
        .map((recipe) => {
          const n = building
              ? building.queue.filter((q) => q === recipe.id).length + (building.making === recipe.id ? 1 : 0)
              : 0,
            no = Object.keys(recipe.in).filter((good) => (store[good] || 0) < recipe.in[good]),
            keep = (building && building.auto[recipe.id]) || 0;
          return `<div class="rec"><div class="rh"><img src="${goodPic[recipe.id]}" alt=""><span><b>${oneName(recipe)}</b><small>${store[recipe.id] || 0} in store. ${purpose(recipe.id)}</small></span></div><div class="chips flow">${chips(recipe.in, store)}<span>→</span>${chips({ [recipe.id]: recipe.makes })}</div>${building ? `<small class="${no.length ? 'for' : 'can'}">${n ? `${n} ordered` : no.length ? (no.every((k) => recipeFor(k) && stationFor(k)) ? 'The missing parts will be made first' : `Short of ${listWords(no.map((k) => lower(GOODS[k])))}`) : 'You have everything for this'}</small>` : ''}<div class="acts"><button class="go" data-make="${recipe.id}" ${building ? '' : 'disabled'}>Make ${recipe.makes}</button><span class="keep">Always keep<button data-keep="${recipe.id}" data-by="-1" aria-label="Keep fewer" ${keep ? '' : 'disabled'}>−</button><output>${keep}</output><button data-keep="${recipe.id}" data-by="1" aria-label="Keep more" ${building ? '' : 'disabled'}>+</button></span></div></div>`;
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
      building = state.buildings.find((each) => each.id === +id);
    if (building) cancelCraft(building, i === 'now' ? 'now' : +i);
  }
  const other = stationFor(d.make || d.keep || 'plank');
  if (d.make && other) {
    other.queue.push(d.make);
    planMissingParts();
    ping(440, 0.12, 0.03);
  }
  if (d.keep && other) {
    const recipe = recipeFor(d.keep),
      n = Math.max(0, (other.auto[d.keep] || 0) + d.by * recipe.makes);
    if (n) other.auto[d.keep] = n;
    else delete other.auto[d.keep];
    ping(d.by > 0 ? 390 : 330, 0.1, 0.03);
  }
  drawBook();
  makeList();
};
