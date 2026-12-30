import { ADDONS, BUILDINGS, GROUPS } from '../data/buildings.js';
import { GOODS } from '../data/goods.js';
import { emit } from '../sim/events.js';
import { hearth, state } from '../sim/state.js';
import { knownShare } from '../world/fog.js';
import { $, setText } from '../util/dom.js';
import { showHTML } from './html.js';
import { closeAll, dropTool, openBook, openPage, openPeople, pickTool } from './navigate.js';
import { goodPic, hatPic, toolPic } from './pictures.js';
import { ui } from './ui-state.js';
import { stepsBefore } from './way.js';

const TABS = { ...GROUPS, 'Add-ons': ADDONS };

/* ---------- the bar along the bottom: what to build ---------- */

/** What a building costs, with what is missing in red when the stock is given */
const costHTML = (cost, stock) =>
  Object.entries(cost)
    .map(
      ([good, n]) =>
        `<span class="${stock && (stock[good] || 0) < n ? 'no' : ''}"><img src="${goodPic[good]}" alt="${GOODS[good]}">${n}</span>`,
    )
    .join('');

const tabHTML = (group) =>
  `<button data-g="${group}" class="${group === ui.group ? 'on' : ''}" aria-pressed="${group === ui.group}">${group}</button>`;

const toolHTML = (type) =>
  `<button data-t="${type}"><img src="${toolPic[type]}" alt=""><em class="lock" id="lock-${type}"></em>${BUILDINGS[type].name}<span class="cost" id="cost-${type}">${costHTML(BUILDINGS[type].cost)}</span></button>`;

const ALWAYS = `<button data-t="trail"><img src="${toolPic.trail}" alt="">Trail<span class="cost">Dig, bridge</span></button><button data-t="scout"><img src="${toolPic.scout}" alt="">Scout<span class="cost" id="known">Lift the fog</span></button><button data-t="craft"><img src="${toolPic.craft}" alt="">Craft<span class="cost" id="busy">Tools, parts</span></button><button data-t="people"><span class="trio"><img src="${hatPic.carrier}" alt=""><img src="${hatPic.mine}" alt=""><img src="${hatPic.builder}" alt=""></span>People<span class="cost">Jobs</span></button><i></i>`;

function drawBar() {
  $('#tabs').innerHTML = Object.keys(TABS).map(tabHTML).join('');
  $('#tools').innerHTML = ALWAYS + TABS[ui.group].map(toolHTML).join('');
}

/** Marks what the village cannot pay for yet, and counts the orders */
export function drawCosts() {
  const { stock } = hearth();
  for (const type of TABS[ui.group]) {
    const { cost } = BUILDINGS[type],
      poor = Object.keys(cost).some((good) => (stock[good] || 0) < cost[good]);
    $(`#tools [data-t="${type}"]`).classList.toggle('poor', poor);
    showHTML($('#cost-' + type), costHTML(cost, stock));
    const before = stepsBefore(type);
    showHTML($('#lock-' + type), before ? `${before} ${before > 1 ? 'steps' : 'step'} first` : '');
  }
  setText($('#known'), state.valley === null ? 'All known' : Math.round(knownShare() * 100) + '% known');
  const orders = state.buildings.reduce((sum, b) => sum + b.queue.length + (b.making ? 1 : 0), 0);
  setText($('#busy'), orders ? orders + ' going' : 'Tools, parts');
}

drawBar();

$('#tabs').onclick = (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  if (ui.tool !== 'trail') dropTool();
  ui.group = button.dataset.g;
  drawBar();
  if (ui.tool) $('#tools [data-t="trail"]').classList.add('on');
  emit('tick');
  $(`#tabs [data-g="${ui.group}"]`).focus();
};

$('#tools').onclick = (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  const { t: tool } = button.dataset;
  const open = { craft: '#book', people: '#ppl' }[tool],
    wasOpen = open && !$(open).hidden;
  closeAll();
  if (wasOpen) return;
  if (tool === 'craft') openBook();
  else if (tool === 'people') openPeople();
  else if (ADDONS.includes(tool)) openPage('plan', tool);
  else pickTool(tool);
};
