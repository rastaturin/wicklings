import { BUILDINGS } from '../data/buildings.js';
import { CHOICES } from '../data/finds.js';
import { TRADES } from '../data/people.js';
import { GOODS, PICK } from '../data/goods.js';
import { RECIPES } from '../data/recipes.js';
import { addonOf, addonsFor, whyNotFit } from '../sim/addons.js';
import { isFind, lacksFor, tradeAt } from '../sim/finds.js';
import { isHome } from '../sim/geometry.js';
import { craftList } from '../sim/craft-list.js';
import { makesThings } from '../sim/crafting.js';
import { crewOf } from '../sim/jobs.js';
import { homeOf } from '../sim/needs.js';
import { requirementsLeft, requirementsOf } from '../sim/requirements.js';
import { hearth, state } from '../sim/state.js';
import { buildingStatus } from '../sim/status.js';
import { flowPerDay, mealsInStore } from '../sim/stock.js';
import { veinGood, veinName, veinTier } from '../sim/veins.js';
import { chips } from './chips.js';
import { jobLine, skillAt } from './job-cards.js';
import { makingHTML } from './making.js';
import { facePic, goodPic, toolPic } from './pictures.js';
import { requiresHTML } from './requires.js';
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
    building.done ? machine(building) : '',
    isFind(building) ? choices(building) : '',
    building.left ? ground(building) : '',
    residents(building),
    building.type === 'hearth' ? larder() : '',
    building.done ? madeHere(building) : '',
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
  BUILDINGS[building.type].cost
    ? `<div class="chips">${chips(building.need, building.stock)}</div>${requiresHTML(requirementsLeft(building))}`
    : '';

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

/* ---------- the machine on it, or those to choose from ---------- */

function machine(host) {
  const choices = addonsFor(host.type);
  if (!choices.length) return '';
  const addon = addonOf(host);
  if (addon) return `<h3>Add-on</h3>${standing(addon)}`;
  return `<h3>${choices.length > 1 ? 'Room for one add-on. Choose' : 'Room for an add-on'}</h3>${choices.map((type) => choice(host, type)).join('')}`;
}

function standing(addon) {
  const { name, text } = BUILDINGS[addon.type],
    status = addon.done ? null : buildingStatus(addon);
  return `<div class="rec addon"><div class="rh"><img src="${toolPic[addon.type]}" alt=""><span><b>${name}</b><small>${text}</small></span></div>${addon.done ? opens(addon.type) : `<p class="st ${status[0]}">${status[1]}</p><div class="chips">${chips(addon.need, addon.stock)}</div>${requiresHTML(requirementsLeft(addon))}`}<div class="acts"><button data-a="unfit">${addon.done ? 'Take it off, and get everything back' : 'Cancel'}</button></div></div>`;
}

function choice(host, type) {
  const { name, text, cost } = BUILDINGS[type],
    why = whyNotFit(host, type),
    first = why ? [] : requirementsOf(type);
  return `<div class="rec addon"><div class="rh"><img src="${toolPic[type]}" alt=""><span><b>${name}</b><small>${text}</small></span></div>${opens(type)}<div class="chips">${chips(cost, hearth().stock)}</div>${requiresHTML(first)}${why ? `<small class="for">${why}</small>` : ''}<div class="acts"><button class="go" data-fit="${type}" ${why || first.length ? 'disabled' : ''}>Add ${name.toLowerCase()}</button></div></div>`;
}

/** The goods a machine makes possible */
function opens(type) {
  const goods = RECIPES.filter((recipe) => recipe.with === type).map((recipe) => recipe.id);
  if (type === 'pump') goods.push('copperore');
  return goods.length
    ? `<small>Opens</small><div class="chips">${goods.map((good) => `<button class="chip" data-good="${good}"><img src="${goodPic[good]}" alt="">${GOODS[good]}</button>`).join('')}</div>`
    : '';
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
    name = veinName(vein);
  return `<button class="vein" data-good="${good}"><img src="${goodPic[good]}" alt=""><span>${name[0].toUpperCase() + name.slice(1)}, ${tier ? PICK[tier].n : 'by hand'}</span><b>${left}</b></button>`;
}

/* ---------- finds ---------- */

function choices(find) {
  const known = find.type === 'camp' ? `<p>They know ${TRADES[tradeAt(find)].toLowerCase()} well.</p>` : '',
    far = isHome(find) ? '' : '<p><strong>There is no way there yet. Draw a trail.</strong></p>';
  if (find.choice !== undefined)
    return `${known}<p><b>${CHOICES[find.type][find.choice].name}.</b> ${far ? 'Somebody goes as soon as there is a way.' : 'Somebody is on the way.'}</p>${far}`;
  return `${known}<h3>Choose one. The other is lost.</h3>${CHOICES[find.type].map(choiceHTML).join('')}${far}`;
}

function choiceHTML({ name, text, cost, gives, coins }, i) {
  const no = lacksFor(cost).length > 0;
  return `<button class="choice" data-choose="${i}" ${no ? 'disabled' : ''}><b>${name}</b><small>${text}</small>${gives ? `<span>Gives ${chipsOf(gives)}${coins ? ` and ${coins} coins` : ''}</span>` : ''}${cost ? `<span>Needs ${chipsOf(cost)}${no ? ', and there is not enough yet' : ''}</span>` : ''}</button>`;
}

/** Goods inside a button, so they are no buttons themselves */
const chipsOf = (goods) =>
  Object.keys(goods)
    .map((good) => `<img src="${goodPic[good]}" alt="">${goods[good]} ${GOODS[good].toLowerCase()}`)
    .join(' ');

/* ---------- homes ---------- */

function residents(building) {
  const { homes } = BUILDINGS[building.type];
  if (!homes) return '';
  const here = state.folk.filter((person) => homeOf(person) === building).length;
  return `<p>${here} of ${homes} places taken.</p>`;
}

const larder = () => `<p>Food for ${(mealsInStore() / state.folk.length).toFixed(1)} days.</p>`;

/* ---------- where things are made or traded ---------- */

function madeHere(building) {
  if (!makesThings(building)) return '';
  const here = craftList().filter((entry) => entry.building === building);
  return `<h3>Being made here</h3>${here.map((entry) => makingHTML(entry)).join('') || '<p>Nothing at the moment. Your folk make here whatever your buildings need.</p>'}`;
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
