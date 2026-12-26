import { GOODS } from '../data/goods.js';
import { recipeFor } from '../data/recipes.js';
import { craftList } from '../sim/craft-list.js';
import { $ } from '../util/dom.js';
import { openBook } from './navigate.js';
import { goodPic } from './pictures.js';
import { onChange } from './ui-state.js';

/* ---------- what is being made ---------- */

const SHORT_LIST = 3;

/** What one round makes: 'Planks', but 'Axe' */
export const oneName = (recipe) =>
  recipe.id === 'coal'
    ? 'Charcoal'
    : recipe.makes > 1
      ? GOODS[recipe.id]
      : GOODS[recipe.id].replace(/([^n])s$/, '$1');

const ringColours = (part) => `conic-gradient(var(--sun) ${Math.round(part * 100)}%,#15130f 0)`;

/** The picture of a good in a ring that fills up while it is made */
const ringHTML = (entry, part) =>
  `<i class="ring" style="background:${ringColours(part)}"><img src="${goodPic[entry.id]}" alt=""></i>`;

/**
 * One order in a panel
 * @param {CraftEntry} entry
 * @param {{ text?: string, button?: string }} [more]
 */
export const orderHTML = (entry, { text = entry.text, button = '' } = {}) =>
  `<div class="job ${entry.state}">${ringHTML(entry, Math.round(entry.part * 20) / 20)}<span><b>${oneName(recipeFor(entry.id))}</b><small>${text}</small></span>${button}</div>`;

let shown = '';

/** The short list that is always on screen */
export function makeList() {
  const list = craftList(),
    key = list.map((m) => m.building.id + m.id + m.place + m.state + m.text).join('|'),
    element = $('#make');
  if (key !== shown) {
    shown = key;
    element.innerHTML = list.length
      ? shortList(list)
      : '<b>Nothing is being made</b><small>Open Craft to order something</small>';
  }
  // the rings move all the time, so they change in place
  element.querySelectorAll('.ring').forEach((ring, i) => {
    ring.style.background = ringColours(list[i].part);
  });
  element.classList.toggle('none', !list.length);
}

const shortList = (list) =>
  '<b>Being made</b>' +
  list
    .slice(0, SHORT_LIST)
    .map(
      (m) =>
        `<span class="mk ${m.state}">${ringHTML(m, m.part)}<span>${oneName(recipeFor(m.id))}<small>${m.text}</small></span></span>`,
    )
    .join('') +
  (list.length > SHORT_LIST ? `<small>and ${list.length - SHORT_LIST} more</small>` : '');

onChange(makeList);

$('#make').onclick = openBook;
