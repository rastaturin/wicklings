import { GOODS } from '../data/goods.js';
import { recipeFor } from '../data/recipes.js';
import { craftList } from '../sim/craft-list.js';
import { $ } from '../util/dom.js';
import { openBook } from './craft-book.js';
import { goodPic } from './pictures.js';

/* ---------- what is being made ---------- */
export const oneName = (r) =>
  r.id === 'coal' ? 'Charcoal' : r.makes > 1 ? GOODS[r.id] : GOODS[r.id].replace(/([^n])s$/, '$1');

let makeAt = '';
export const ring = (p) => `style="background:conic-gradient(var(--sun) ${Math.round(p * 100)}%,#15130f 0)"`;

export function makeList() {
  // the short list that is always on screen
  const l = craftList(),
    key = l.map((m) => m.building.id + m.id + m.place + m.state + m.text).join('|'),
    e = $('#make');
  if (key !== makeAt) {
    makeAt = key;
    e.innerHTML = l.length
      ? `<b>Being made</b>` +
        l
          .slice(0, 3)
          .map(
            (m) =>
              `<span class="mk ${m.state}"><i class="ring" ${ring(m.part)}><img src="${goodPic[m.id]}" alt=""></i><span>${oneName(recipeFor(m.id))}<small>${m.text}</small></span></span>`,
          )
          .join('') +
        (l.length > 3 ? `<small>and ${l.length - 3} more</small>` : '')
      : '<b>Nothing is being made</b><small>Open Craft to order something</small>';
  }
  e.querySelectorAll('.ring').forEach((r, i) => {
    r.style.background = `conic-gradient(var(--sun) ${Math.round(l[i].part * 100)}%,#15130f 0)`;
  });
  e.classList.toggle('none', !l.length);
}

$('#make').onclick = () => openBook(true);
