import { BUILDABLE, BUILDINGS } from '../data/buildings.js';
import { GOODS } from '../data/goods.js';
import { chooseFind, closeWorkplace, fitAddon, openWorkplace, removeBuilding } from '../sim/commands.js';
import { addonOf } from '../sim/addons.js';
import { requirementsOf } from '../sim/requirements.js';
import { hearth, state } from '../sim/state.js';
import { $ } from '../util/dom.js';
import { chips } from './chips.js';
import { showHTML } from './html.js';
import { giveJob } from './job-cards.js';
import { dropTool, follow, pick } from './navigate.js';
import { buildingHTML } from './panel-building.js';
import { personHTML } from './panel-person.js';
import { requiresHTML } from './requires.js';
import { ping } from './sound.js';
import { lower } from './text.js';
import { changed, onChange, ui } from './ui-state.js';
import { purpose } from './uses.js';

/* ---------- the panel about one person, one building, or what is about to be placed ---------- */

let choosing = false; // a job for this person, or a worker for this building
let last = null;

export function drawPanel() {
  if (isGone(ui.picked?.o)) ui.picked = null;
  if (ui.picked?.o !== last) {
    last = ui.picked?.o;
    choosing = false;
  }
  const planning = !ui.picked && BUILDABLE.includes(ui.tool);
  $('#panel').classList.toggle('plan', planning);
  document.body.classList.toggle('busy', planning || !!ui.picked);
  $('#panel').hidden = !ui.picked && !planning;
  if ($('#panel').hidden) return;
  showHTML(
    $('#panel'),
    `<button class="x" data-a="close" aria-label="Close">×</button>${planning ? planHTML(ui.tool) : pickedHTML(ui.picked)}`,
  );
}

const isGone = (picked) => picked && (picked.gone || ('type' in picked && !state.buildings.includes(picked)));

const pickedHTML = ({ kind, o }) => (kind === 'folk' ? personHTML(o, choosing) : buildingHTML(o, choosing));

/** What is about to be placed */
function planHTML(type) {
  const spec = BUILDINGS[type];
  let h = `<h2>${spec.name}</h2><p>${spec.text}</p><div class="chips">${chips(spec.cost, hearth().stock)}</div>${requiresHTML(requirementsOf(type))}`;
  if (spec.in || spec.out)
    h += `<div class="chips flow">${spec.in ? chips(spec.in) : ''}<span>→</span>${chips({ [spec.out]: spec.makes || 2 })}</div>`;
  if (spec.out) h += `<p>${GOODS[spec.out]}: ${lower(purpose(spec.out))}</p>`;
  return h + `<button class="btn" data-type="${type}">More about it</button>`;
}

onChange(drawPanel);

/** What the buttons with data-a do to the picked person or building */
const ACTIONS = {
  close: () => pick(null),
  change: () => choose(true),
  nochange: () => choose(false),
  hire: () => choose(true),
  shutdown: closeWorkplace,
  reopen: openWorkplace,
  unfit(building) {
    removeBuilding(addonOf(building));
  },
  remove(building) {
    removeBuilding(building);
    pick(null);
  },
};

function choose(on) {
  choosing = on;
  drawPanel();
  if (on) $('#panel').scrollTop = 0;
}

$('#panel').onclick = (e) => {
  const button = e.target.closest('button');
  if (!button || follow(button)) return;
  const { a: action, job, who, hire, free, fit, choose: choice } = button.dataset;
  if (!ui.picked) {
    if (action === 'close') dropTool();
    return;
  }
  const { o: picked } = ui.picked;
  if (job || hire) choosing = false;
  if (action) ACTIONS[action](picked);
  if (job) giveJob(who, job);
  if (hire) giveJob(hire, picked.id);
  if (fit && fitAddon(picked, fit)) ping(440, 0.15);
  if (free) giveJob(free, 'any');
  if (choice && chooseFind(picked, +choice)) ping(440, 0.15);
  changed();
};
