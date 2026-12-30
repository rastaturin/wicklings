import { orderGood } from '../sim/commands.js';
import { goLook } from '../render/camera.js';
import { $ } from '../util/dom.js';
import { foodPage, goodPage, typePage } from './almanac-pages.js';
import { showHTML } from './html.js';
import { closeAll, follow, pageBack, pickTool } from './navigate.js';
import { ping } from './sound.js';
import { planPage } from './way.js';
import { trade, tradePage } from './trade-page.js';
import { onChange, ui } from './ui-state.js';

/* ---------- the almanac: what everything is, where it comes from, what it is for ---------- */

/** Each gives the picture, the title and the body of a page */
const PAGES = { good: goodPage, type: typePage, food: foodPage, trade: tradePage, plan: planPage };

function drawAlmanac() {
  if (!ui.page) return;
  const { picture, title, body } = PAGES[ui.page.kind](ui.page.id),
    back = ui.trail.length ? '<button class="back" data-a="back">Back</button>' : '';
  showHTML(
    $('#alm'),
    `<h2><img src="${picture}" alt="">${title}</h2>${back}<button class="x" aria-label="Close">×</button>${body}`,
  );
}

onChange(drawAlmanac);

$('#alm').onclick = (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  const { a: action, make, place, sell, buy } = button.dataset;
  if (button.className === 'x') return closeAll();
  if (action === 'back') return pageBack();
  if (follow(button)) return;
  if (place) {
    closeAll();
    if (ui.tool !== place) pickTool(place);
    goLook(86, 84, 24);
    return;
  }
  if (make) {
    orderGood(make);
    ping(440, 0.12, 0.03);
  }
  if (sell) trade(sell, -1);
  if (buy) trade(buy, 1);
  drawAlmanac();
};

$('#goods').onclick = (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  ui.trail = [];
  ui.page = null;
  follow(button);
};
