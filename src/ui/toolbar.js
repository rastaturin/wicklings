import { BUILDINGS, GROUPS } from '../data/buildings.js';
import { GOODS } from '../data/goods.js';
import { emit } from '../sim/events.js';
import { requirementsOf } from '../sim/requirements.js';
import { hearth } from '../sim/state.js';
import { undecided } from '../sim/world.js';
import { $, setText } from '../util/dom.js';
import { showHTML } from './html.js';
import { closeAll, dropTool, openPeople, openWorld, pickTool } from './navigate.js';
import { goodPic, hatPic, toolPic } from './pictures.js';
import { requiresShort } from './requires.js';
import { ui } from './ui-state.js';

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

const ALWAYS = `<button data-t="trail"><img src="${toolPic.trail}" alt="">Trail<span class="cost">Dig, bridge</span></button><button data-t="world"><img src="${toolPic.world}" alt=""><em class="lock call" id="call"></em>World<span class="cost">Rebuild roads</span></button><button data-t="people"><span class="trio"><img src="${hatPic.carrier}" alt=""><img src="${hatPic.mine}" alt=""><img src="${hatPic.builder}" alt=""></span>People<span class="cost">Jobs</span></button><i></i>`;

function drawBar() {
  $('#tabs').innerHTML = Object.keys(GROUPS).map(tabHTML).join('');
  $('#tools').innerHTML = ALWAYS + GROUPS[ui.group].map(toolHTML).join('');
}

/** Marks what the village cannot build or pay for yet */
export function drawCosts() {
  const { stock } = hearth();
  for (const type of GROUPS[ui.group]) {
    const { cost } = BUILDINGS[type],
      poor = Object.keys(cost).some((good) => (stock[good] || 0) < cost[good]);
    const button = $(`#tools [data-t="${type}"]`);
    button.classList.toggle('poor', poor);
    showHTML($('#cost-' + type), costHTML(cost, stock));
    const first = requirementsOf(type);
    showHTML($('#lock-' + type), requiresShort(first));
    button.classList.toggle('locked', first.length > 0);
  }
  setText($('#call'), undecided() ? 'Choose' : '');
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
  const open = { people: '#ppl', world: '#world' }[tool],
    wasOpen = open && !$(open).hidden;
  closeAll();
  if (wasOpen) return;
  if (tool === 'people') openPeople();
  else if (tool === 'world') openWorld();
  else pickTool(tool);
};
