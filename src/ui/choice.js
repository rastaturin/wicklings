import { GOODS } from '../data/goods.js';
import { LORE } from '../data/world.js';
import { lacksOf } from '../sim/deals.js';
import { countOf } from './chips.js';
import { goodPic } from './pictures.js';
import { lower } from './text.js';

/** One of the ways to settle something: what it does, what it brings, and what is missing for it */
export function choiceHTML(option, i) {
  const { name, text, cost, pays, gives, coins, daily, later, lore } = option,
    lacks = lacksOf(option),
    line = (word, goods, money) =>
      goods || money
        ? `<span>${word} ${[goods && goodsHTML(goods), money && `${money} coins`].filter(Boolean).join(' and ')}</span>`
        : '';
  return `<button class="choice" data-choose="${i}" ${lacks.length ? 'disabled' : ''}><b>${name}</b><small>${text}</small>${line('Gives', gives, coins)}${line('Brings again and again:', daily)}${line('Later', later)}${lore && !text ? `<span>${LORE[lore]}</span>` : ''}${line('Costs', cost, pays)}${lacks.length ? `<em>Not enough ${lacks.map((good) => (good === 'coins' ? good : lower(GOODS[good]))).join(' and ')}</em>` : ''}</button>`;
}

/** Goods inside a button, so they are no buttons themselves */
const goodsHTML = (goods) =>
  Object.keys(goods)
    .map((good) => `<img src="${goodPic[good]}" alt="">${countOf(good, goods[good])}`)
    .join(' ');
