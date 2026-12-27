import { GOODS } from '../data/goods.js';
import { hasBuilding } from '../sim/goals.js';
import { roomCount } from '../sim/needs.js';
import { hearth, state } from '../sim/state.js';
import { mealsInStore } from '../sim/stock.js';
import { $, setText } from '../util/dom.js';
import { coinPic, goodPic, hatPic } from './pictures.js';

/* ---------- the bar along the top: people, food, coins and goods ---------- */

$('#goods').innerHTML =
  `<button data-page="folk" title="People"><img src="${hatPic.any}" alt="People"><em id="g-folk"></em></button><button data-page="food" title="Days of food in store"><img src="${goodPic.bread}" alt="Food"><em id="g-food"></em></button><button data-page="trade" id="s-coin" title="Coins" hidden><img src="${coinPic}" alt="Coins"><em id="g-coin">0</em></button><i></i>` +
  Object.keys(GOODS)
    .map(
      (good) =>
        `<button data-good="${good}" id="s-${good}" title="${GOODS[good]}: tap to see what it is for" hidden><img src="${goodPic[good]}" alt="${GOODS[good]}"><em id="g-${good}">0</em></button>`,
    )
    .join('');

export function drawGoods() {
  const { stock } = hearth();
  for (const good in GOODS) {
    setText($('#g-' + good), stock[good] || 0);
    $('#s-' + good).hidden = !(state.made[good] || stock[good]);
  }
  setText($('#g-coin'), state.coins);
  $('#s-coin').hidden = !(state.coins || hasBuilding('dock'));
  const days = mealsInStore() / state.folk.length;
  setText($('#g-food'), days < 9.5 ? days.toFixed(1) + (days === 1 ? ' day' : ' days') : '9+ days');
  $('#g-food').parentNode.classList.toggle('low', days < 1);
  setText($('#g-folk'), state.folk.length + '/' + roomCount());
}
