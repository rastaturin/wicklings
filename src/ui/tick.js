import { BUILDINGS } from '../data/buildings.js';
import { GOODS } from '../data/goods.js';
import { on } from '../sim/events.js';
import { hasBuilding } from '../sim/goals.js';
import { bedCount } from '../sim/needs.js';
import { hearth, state } from '../sim/state.js';
import { mealsInStore } from '../sim/stock.js';
import { $, setText } from '../util/dom.js';
import { drawBook } from './craft-book.js';
import { showGoal } from './goals.js';
import { makeList } from './making.js';
import { drawPanel } from './panel.js';
import { drawPeople } from './people.js';
import { storeGame } from './storage.js';
import { costHTML } from './toolbar.js';

let saveT = 0;

on('tick', () => {
  const store = hearth().stock;
  for (const k in GOODS) {
    setText($('#g-' + k), store[k] || 0);
    $('#s-' + k).hidden = !(state.made[k] || store[k]);
  }
  setText($('#g-coin'), state.coins);
  $('#s-coin').hidden = !(state.coins || hasBuilding('dock'));
  const days = mealsInStore() / state.folk.length;
  setText($('#g-food'), days < 9.5 ? days.toFixed(1) + (days === 1 ? ' day' : ' days') : '9+ days');
  $('#g-food').parentNode.classList.toggle('low', days < 1);
  setText($('#g-folk'), state.folk.length + '/' + bedCount());
  showGoal();
  drawPanel();
  makeList();
  drawPeople();
  for (const b of $('#tools').querySelectorAll('button')) {
    const c = BUILDINGS[b.dataset.t] && BUILDINGS[b.dataset.t].cost;
    if (!c) continue;
    b.classList.toggle(
      'poor',
      Object.keys(c).some((r) => (store[r] || 0) < c[r]),
    );
    const h = costHTML(c, store),
      e = b.lastElementChild;
    if (e.dataset.h !== h) {
      e.innerHTML = h;
      e.dataset.h = h;
    }
  }
  const q = state.buildings.reduce((n, building) => n + building.queue.length + (building.making ? 1 : 0), 0);
  setText($('#busy'), q ? q + ' going' : 'Tools, parts');
  drawBook();
  if (++saveT % 10 === 0) storeGame();
});
