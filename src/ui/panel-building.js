import { BUILDINGS } from '../data/buildings.js';
import { GOODS, PICK } from '../data/goods.js';
import { MATERIALS } from '../data/materials.js';
import { craftList } from '../sim/craft-list.js';
import { takesOrders } from '../sim/crafting.js';
import { crewOf } from '../sim/jobs.js';
import { bedOf } from '../sim/needs.js';
import { hearth, state } from '../sim/state.js';
import { buildingStatus } from '../sim/status.js';
import { flowPerDay, mealsInStore } from '../sim/stock.js';
import { veinGood, veinTier } from '../sim/veins.js';
import { chips } from './chips.js';
import { jobLine, skillAt } from './job-cards.js';
import { orderHTML } from './making.js';
import { facePic, goodPic, toolPic } from './pictures.js';
import { purpose } from './uses.js';

/**
 * Everything about one building, part by part. Each part is empty where it does not apply.
 * @param {Building} building
 * @param {boolean} choosing whether the player is choosing a worker for it
 */
export const buildingHTML = (building, choosing) =>
  [
    heading(building),
    building.done ? production(building) : materials(building),
    building.left ? ground(building) : '',
    beds(building),
    building.type === 'hearth' ? larder() : '',
    building.done ? orders(building) : '',
    building.done && building.type === 'dock' ? trade() : '',
    building.done && BUILDINGS[building.type].job ? workers(building, choosing) : '',
    building.type === 'pile' ? heap(building) : '',
    buttons(building),
  ].join('');

function heading(building) {
  const { name, text } = BUILDINGS[building.type],
    status = building.type === 'pile' || building.type === 'hearth' ? null : buildingStatus(building);
  return `<h2>${name}</h2>${status ? `<p class="st ${status[0]}">${status[1]}</p>` : ''}<p>${text}</p>`;
}

const materials = (building) =>
  BUILDINGS[building.type].cost ? `<div class="chips">${chips(building.need, building.stock)}</div>` : '';

function production(building) {
  const { in: uses, out, makes } = BUILDINGS[building.type];
  let h = '';
  if (uses)
    h += `<div class="chips flow">${chips(uses, building.stock)}<span>→</span>${chips({ [out]: makes })}</div>`;
  if (out) {
    const [made, used] = flowPerDay(out);
    h += `<p>${GOODS[out]}: ${made} made and ${used} used in the last day. ${purpose(out)}</p>`;
  }
  return h;
}

/* ---------- a quarry ---------- */

function ground({ veins, left }) {
  const most = Math.max(...Object.values(veins)),
    rows = Object.keys(veins)
      .filter((vein) => veins[vein] / most > 0.04)
      .sort((a, b) => veins[b] - veins[a])
      .map((vein) => veinHTML(vein, left[vein]));
  return `<h3>Left in the ground</h3>${rows.join('')}`;
}

function veinHTML(vein, left) {
  const good = veinGood(vein),
    tier = veinTier(vein),
    name = vein === 'glow' ? 'glowstone' : MATERIALS[vein].name;
  return `<button class="vein" data-good="${good}"><img src="${goodPic[good]}" alt=""><span>${name[0].toUpperCase() + name.slice(1)}, ${tier ? PICK[tier].n : 'by hand'}</span><b>${left}</b></button>`;
}

/* ---------- homes ---------- */

function beds(building) {
  const { beds } = BUILDINGS[building.type];
  if (!beds) return '';
  const taken = state.folk.filter((person) => bedOf(person) === building).length,
    asleep = state.folk.filter((person) => person.inside === building).length;
  return `<p>${taken} of ${beds} beds taken. ${asleep} asleep.</p>`;
}

const larder = () =>
  `<p>Food for ${(mealsInStore() / state.folk.length).toFixed(1)} days. ${hearth().stock.firewood || 0} firewood for the nights.</p>`;

/* ---------- where things are made or traded ---------- */

function orders(building) {
  if (!takesOrders(building)) return '';
  const here = craftList().filter((entry) => entry.building === building);
  return `<button class="btn go" data-a="book">Order something</button> <h3>Being made here</h3>${here.map((entry) => orderHTML(entry)).join('') || '<p>Nothing at the moment.</p>'}`;
}

function trade() {
  const { on, t } = state.boat,
    barge = on > 0 ? 'The barge is here.' : `Next barge in ${Math.max(0, Math.ceil(t / 5) * 5)} seconds.`;
  return `<p>${state.coins} coins. ${barge}</p><button class="btn go" data-page="trade">Trade</button> `;
}

/* ---------- who works here ---------- */

function workers(building, choosing) {
  const { trade } = BUILDINGS[building.type],
    crew = crewOf(building);
  return `<h3>Who works here</h3>${crew.map((person) => workerHTML(person, trade)).join('')}${choosing ? candidates(building, trade) : staffButtons(building, crew.length)}`;
}

function workerHTML(person, trade) {
  const notes = [person.pin ? 'You chose them' : 'Came by themselves', skillAt(person, trade)];
  return `<div class="job"><img class="fc" src="${facePic(person)}" alt=""><span><b>${person.name}</b><small>${notes.filter(Boolean).join('. ')}</small></span><button data-free="${person.id}" aria-label="Free ${person.name} from this job">Free</button></div>`;
}

/** Everybody who could work here, the most skilled first */
function candidates(building, trade) {
  const people = state.folk
    .filter((person) => person.job !== building)
    .sort((a, b) => (b.skill[trade] || 0) - (a.skill[trade] || 0))
    .map(
      (person) =>
        `<button class="jobc" data-hire="${person.id}"><img src="${facePic(person)}" alt=""><span><b>${person.name}</b><small>Now: ${jobLine(person)}</small><small class="who">${skillAt(person, trade) || 'New to this work'}</small></span></button>`,
    );
  return `<p>Who should work here?</p>${people.join('')}`;
}

function staffButtons(building, crew) {
  let h = '';
  if (crew < 2)
    h += `<button class="btn go" data-a="hire">${crew ? 'Add a second worker' : 'Choose a worker'}</button> `;
  h += building.want
    ? '<button class="btn" data-a="shutdown">Close it for now</button>'
    : '<button class="btn" data-a="reopen">Open it again</button>';
  if (!crew && building.want) h += '<p>If you choose nobody, a free helper will come when there is work.</p>';
  return h;
}

/* ---------- the rest ---------- */

const heap = ({ stock }) =>
  `<div class="chips">${chips(Object.fromEntries(Object.entries(stock).filter(([, n]) => n)))}</div>`;

function buttons({ type }) {
  let h = '';
  if (toolPic[type]) h += `<button class="btn" data-type="${type}">About it</button> `;
  if (BUILDINGS[type].cost && type !== 'lantern')
    h += '<button class="btn" data-a="remove">Take down</button>';
  return h;
}
