import { BUILDINGS } from '../data/buildings.js';
import { GOODS } from '../data/goods.js';
import { goodPic } from './pictures.js';
import { lower } from './text.js';

/** Rows with a picture that may lead somewhere: [picture, name, detail, link] */
export const rows = (a) =>
  a.length
    ? '<div class="rows">' +
      a
        .map(
          ([p, n, d, l]) =>
            `<${l ? 'button' : 'div'} class="row" ${l ? (l.startsWith('g:') ? `data-good="${l.slice(2)}"` : BUILDINGS[l] ? `data-type="${l}"` : `data-page="${l}"`) : ''}><img src="${p}" alt=""><span><b>${n}</b><small>${d}</small></span></${l ? 'button' : 'div'}>`,
        )
        .join('') +
      '</div>'
    : '<p>Nothing yet.</p>';

const singular = (r) =>
  lower(GOODS[r])
    .replace(/ies$/, 'y')
    .replace(/ches$/, 'ch')
    .replace(/([^sn])s$/, '$1');

/** '1 gear', '3 gears' */
export const countOf = (good, n) => `${n} ${n === 1 ? singular(good) : lower(GOODS[good])}`;

/** Goods as buttons, each with how many. With what is at hand, it says where that is too few. */
export const chips = (o, s) =>
  Object.entries(o)
    .map(
      ([r, n]) =>
        `<button class="chip" data-good="${r}"><img src="${goodPic[r]}" alt="">${countOf(r, n)}${s && (s[r] || 0) < n ? `<em>have ${s[r] || 0}</em>` : ''}</button>`,
    )
    .join('');

/** Large numbers side by side: [number, what it counts] */
export const figures = (...list) =>
  `<div class="figs">${list.map(([n, text]) => `<span><b>${n}</b>${text}</span>`).join('')}</div>`;
