import { BUILDINGS } from '../data/buildings.js';
import { GOODS } from '../data/goods.js';
import { RECIPES, recipeFor } from '../data/recipes.js';
import { craftList } from '../sim/craft-list.js';
import { cancelCraft, stationFor } from '../sim/crafting.js';
import { planMissingParts } from '../sim/missing-parts.js';
import { hearth, state } from '../sim/state.js';
import { $ } from '../util/dom.js';
import { chips } from './chips.js';
import { showHTML } from './html.js';
import { oneName, orderHTML } from './making.js';
import { closeAll, openPage, pickTool } from './navigate.js';
import { goodPic } from './pictures.js';
import { ping } from './sound.js';
import { listWords, lower } from './text.js';
import { changed, onChange } from './ui-state.js';
import { purpose } from './uses.js';

/* ---------- the crafting panel ---------- */

const PLACES = [
  ['hearth', 'By hand, at the hearth'],
  ['bench', 'Workbench'],
  ['kiln', 'Kiln'],
  ['forge', 'Smithy'],
];

export function drawBook() {
  if ($('#book').hidden) return;
  showHTML($('#recipes'), ordersHTML() + PLACES.map(placeHTML).join(''), $('#book'));
}

function ordersHTML() {
  const orders = craftList().map((entry) =>
    orderHTML(entry, {
      text: `${BUILDINGS[entry.building.type].name}. ${entry.text}`,
      button: `<button data-stop="${entry.building.id}:${entry.place}" aria-label="Cancel ${oneName(recipeFor(entry.id))}">Cancel</button>`,
    }),
  );
  return `<section class="now"><h3>Being made now</h3>${orders.join('') || '<p>Nothing yet. Tap Make on anything below and a free helper will start on it.</p>'}</section>`;
}

/** Everything that can be made at one kind of building */
function placeHTML([type, title]) {
  const station = state.buildings.find((building) => building.type === type && building.done),
    planned = state.buildings.some((building) => building.type === type),
    missing = planned
      ? '<small>Being built</small>'
      : `<button class="btn" data-build="${type}">Build one first</button>`,
    cards = RECIPES.filter((recipe) => recipe.at === type).map((recipe) => recipeHTML(recipe, station));
  return `<section><h3>${title}${station ? '' : missing}</h3><div class="cards">${cards.join('')}</div></section>`;
}

/**
 * @param {Recipe} recipe
 * @param {Building} [station] where it can be made, when that is built
 */
function recipeHTML(recipe, station) {
  const { id, makes } = recipe,
    store = hearth().stock,
    keep = (station && station.auto[id]) || 0,
    off = station ? '' : 'disabled';
  return `<div class="rec"><div class="rh"><img src="${goodPic[id]}" alt=""><span><b>${oneName(recipe)}</b><small>${store[id] || 0} in store. ${purpose(id)}</small></span></div><div class="chips flow">${chips(recipe.in, store)}<span>→</span>${chips({ [id]: makes })}</div>${station ? readyHTML(recipe, station) : ''}<div class="acts"><button class="go" data-make="${id}" ${off}>Make ${makes}</button><span class="keep">Always keep<button data-keep="${id}" data-by="-1" aria-label="Keep fewer" ${keep ? '' : 'disabled'}>−</button><output>${keep}</output><button data-keep="${id}" data-by="1" aria-label="Keep more" ${off}>+</button></span></div></div>`;
}

/** Whether it is ordered already, and what is missing for it */
function readyHTML(recipe, station) {
  const missing = Object.keys(recipe.in).filter((good) => (hearth().stock[good] || 0) < recipe.in[good]),
    ordered = station.queue.filter((id) => id === recipe.id).length + (station.making === recipe.id ? 1 : 0);
  let text = 'You have everything for this';
  if (ordered) text = `${ordered} ordered`;
  else if (missing.length)
    text = missing.every((good) => recipeFor(good) && stationFor(good))
      ? 'The missing parts will be made first'
      : `Short of ${listWords(missing.map((good) => lower(GOODS[good])))}`;
  return `<small class="${missing.length ? 'for' : 'can'}">${text}</small>`;
}

onChange(drawBook);

$('#book').onclick = (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  const { good, build, stop, make, keep, by } = button.dataset;
  if (button.className === 'x') return closeAll();
  if (good) return openPage('good', good);
  if (build) {
    closeAll();
    return pickTool(build);
  }
  if (stop) cancelOrder(stop);
  if (make) order(make);
  if (keep) keepInStore(keep, +by);
  changed();
};

function cancelOrder(stop) {
  const [id, place] = stop.split(':'),
    building = state.buildings.find((other) => other.id === +id);
  if (building) cancelCraft(building, place === 'now' ? 'now' : +place);
}

function order(id) {
  const station = stationFor(id);
  if (!station) return;
  station.queue.push(id);
  planMissingParts();
  ping(440, 0.12, 0.03);
}

function keepInStore(id, by) {
  const station = stationFor(id);
  if (!station) return;
  const n = Math.max(0, (station.auto[id] || 0) + by * recipeFor(id).makes);
  if (n) station.auto[id] = n;
  else delete station.auto[id];
  ping(by > 0 ? 390 : 330, 0.1, 0.03);
}
