import { BUILDINGS, GROUPS } from '../data/buildings.js';
import { GOODS } from '../data/goods.js';
import { canvas } from '../render/screen.js';
import { emit } from '../sim/events.js';
import { $ } from '../util/dom.js';
import { closeAll, openBook } from './craft-book.js';
import { say } from './messages.js';
import { drawPanel } from './panel.js';
import { openPeople } from './people.js';
import { coinPic, goodPic, hatPic, toolPic } from './pictures.js';
import { ui } from './ui-state.js';

export const costHTML = (c, s) =>
  Object.entries(c)
    .map(
      ([r, n]) =>
        `<span class="${s && (s[r] || 0) < n ? 'no' : ''}"><img src="${goodPic[r]}" alt="${GOODS[r]}">${n}</span>`,
    )
    .join('');

$('#goods').innerHTML =
  `<button data-page="folk" title="People"><img src="${hatPic.any}" alt="People"><em id="g-folk"></em></button><button data-page="food" title="Days of food in store"><img src="${goodPic.bread}" alt="Food"><em id="g-food"></em></button><button data-page="trade" id="s-coin" title="Coins" hidden><img src="${coinPic}" alt="Coins"><em id="g-coin">0</em></button><i></i>` +
  Object.keys(GOODS)
    .map(
      (k) =>
        `<button data-good="${k}" id="s-${k}" title="${GOODS[k]}: tap to see what it is for" hidden><img src="${goodPic[k]}" alt="${GOODS[k]}"><em id="g-${k}">0</em></button>`,
    )
    .join('');

function drawBar() {
  $('#tabs').innerHTML = Object.keys(GROUPS)
    .map(
      (k) =>
        `<button data-g="${k}" class="${k === ui.group ? 'on' : ''}" aria-pressed="${k === ui.group}">${k}</button>`,
    )
    .join('');
  $('#tools').innerHTML =
    `<button data-t="trail"><img src="${toolPic.trail}" alt="">Trail<span class="cost">Dig, bridge</span></button><button data-t="craft"><img src="${toolPic.craft}" alt="">Craft<span class="cost" id="busy">Tools, parts</span></button><button data-t="people"><span class="trio"><img src="${hatPic.carrier}" alt=""><img src="${hatPic.mine}" alt=""><img src="${hatPic.builder}" alt=""></span>People<span class="cost">Jobs</span></button><i></i>` +
    GROUPS[ui.group]
      .map(
        (k) =>
          `<button data-t="${k}"><img src="${toolPic[k]}" alt="">${BUILDINGS[k].name}<span class="cost">${costHTML(BUILDINGS[k].cost)}</span></button>`,
      )
      .join('');
}

drawBar();

export function pickTool(t) {
  ui.tool = ui.tool === t ? null : t;
  ui.plan = ui.ghost = null;
  if (ui.tool) ui.picked = null;
  for (const b of $('#tools').querySelectorAll('button')) b.classList.toggle('on', b.dataset.t === ui.tool);
  canvas.classList.toggle('aim', !!ui.tool);
  if (ui.tool)
    say(
      ui.tool === 'trail'
        ? 'Drag from where your folk can walk. Water gets a bridge, cliffs get ladders'
        : 'Tap a flat spot to place it',
    );
  else $('#tip').hidden = true;
  ui.toastT = ui.tool ? 1e9 : 0;
  drawPanel();
}

$('#tabs').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (ui.tool && ui.tool !== 'trail') pickTool(ui.tool);
  ui.group = b.dataset.g;
  drawBar();
  if (ui.tool) (pickTool(ui.tool), pickTool('trail'));
  emit('tick');
  $(`#tabs [data-g=${ui.group}]`).focus();
};

$('#tools').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.t === 'craft') return openBook($('#book').hidden);
  if (b.dataset.t === 'people') return $('#ppl').hidden ? openPeople() : closeAll();
  closeAll();
  pickTool(b.dataset.t);
};
