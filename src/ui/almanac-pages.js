import { BUILDINGS } from '../data/buildings.js';
import { ABOUT, GOODS, PRICE } from '../data/goods.js';
import { TRADES } from '../data/people.js';
import { RECIPES } from '../data/recipes.js';
import { sellAt } from '../sim/barge.js';
import { stationFor } from '../sim/crafting.js';
import { hearth, state } from '../sim/state.js';
import { flowPerDay, mealsInStore } from '../sim/stock.js';
import { addonsFor } from '../sim/addons.js';
import { chips, figures, rows } from './chips.js';
import { goodPic, hatPic, toolPic } from './pictures.js';
import { lower } from './text.js';
import { wayLine } from './way.js';
import { purpose, sourcesOf, usesOf } from './uses.js';

const goodRow = (good, text = purpose(good)) => [goodPic[good], GOODS[good], text, 'g:' + good];

/* ---------- a good ---------- */

export const goodPage = (good) => ({
  picture: goodPic[good],
  title: GOODS[good],
  body: `<p>${ABOUT[good]}</p>${flowFigures(good)}${craftButton(good)}${RECIPES.some((r) => r.id === good) ? wayLine('g:' + good) : ''}<div class="two"><section><h3>What it is used for</h3>${rows(usesOf(good))}</section><section><h3>Where it comes from</h3>${rows(sourcesOf(good))}</section></div>`,
});

function flowFigures(good) {
  const [made, used] = flowPerDay(good),
    list = [
      [hearth().stock[good] || 0, 'in store'],
      [made, 'made in the last day'],
      [used, 'used in the last day'],
    ];
  if (PRICE[good]) list.push([sellAt(good), 'coins each when sold']);
  return figures(...list);
}

function craftButton(good) {
  const recipe = RECIPES.find((r) => r.id === good);
  if (!recipe) return '';
  const station = stationFor(good);
  if (!station && recipe.with)
    return `<button class="btn go" disabled>Needs ${lower(BUILDINGS[recipe.with].name)} on a ${lower(BUILDINGS[recipe.at].name)}</button>`;
  if (!station)
    return `<button class="btn go" data-make="${good}" disabled>Build a ${lower(BUILDINGS[recipe.at].name)} to craft this</button>`;
  const waiting = station.queue.filter((id) => id === good).length;
  return `<button class="btn go" data-make="${good}">Craft ${recipe.makes > 1 ? recipe.makes : 'one'}</button>${waiting ? ` ${waiting} waiting` : ''}`;
}

/* ---------- a building ---------- */

const DUG_UP = ['clay', 'stone', 'coal', 'ore', 'sand', 'copperore', 'glow'];

/** What a worker takes from the store by themselves */
const WORKER_TOOLS = {
  wood: ' They pick up an axe if there is one in store.',
  mine: ' They pick up the best pick in store. A stone pick reaches limestone, coal and ore; iron reaches glowstone; steel reaches granite.',
  field: ' They pick up a scythe if there is one in store.',
};

export function typePage(type) {
  const spec = BUILDINGS[type],
    makesTitle = type === 'hearth' ? 'Made by hand here' : 'What it can make';
  let h = `<p>${spec.text}</p>`;
  if (spec.cost) h += `<h3>Needs to be built</h3><div class="chips">${chips(spec.cost)}</div>`;
  if (spec.cost) h += wayLine(type);
  h += roundHTML(type);
  const opens = RECIPES.filter((r) => r.with === type);
  if (opens.length) h += `<h3>What it lets you make</h3>${rows(opens.map((r) => goodRow(r.id)))}`;
  const machines = addonsFor(type);
  if (machines.length)
    h += `<h3>Room for one of these</h3>${rows(machines.map((m) => [toolPic[m], BUILDINGS[m].name, BUILDINGS[m].text, m]))}`;
  if (spec.job)
    h += `<h3>Who works here</h3><p>One ${lower(spec.job)}, or two for twice the output. Practice in ${lower(TRADES[spec.trade])} makes them faster.${WORKER_TOOLS[type] || ''}</p>`;
  if (spec.out) h += `<h3>What ${areFor(spec.out)} for</h3>${rows(usesOf(spec.out))}`;
  if (spec.station || type === 'hearth')
    h += `<h3>${makesTitle}</h3>${rows(RECIPES.filter((r) => r.at === type).map((r) => goodRow(r.id)))}`;
  if (type === 'mine') h += `<h3>What it can dig up</h3>${rows(DUG_UP.map((good) => goodRow(good)))}`;
  return { picture: type === 'hearth' ? hatPic.any : toolPic[type], title: spec.name, body: h };
}

/** What one round of work uses and makes */
function roundHTML(type) {
  const { in: uses, out, makes = 2, sec } = BUILDINGS[type];
  if (!out) return '';
  const title = { field: 'Each harvest', wood: 'Each tree' }[type] || `Each round, about ${sec} seconds`;
  return `<h3>${title}</h3><div class="chips">${uses ? `${chips(uses)}<span>→</span>` : ''}${chips({ [out]: makes })}</div>`;
}

const areFor = (good) => `${lower(GOODS[good])} ${['bread', 'flour', 'grain'].includes(good) ? 'is' : 'are'}`;

/* ---------- food ---------- */

export function foodPage() {
  const [loaves, eatenLoaves] = flowPerDay('bread'),
    [berries, eatenBerries] = flowPerDay('berry'),
    hungry = state.folk.filter((person) => person.food < 0.08).length;
  return {
    picture: goodPic.bread,
    title: 'Food',
    body: `<p>Everybody eats about one full meal a day. Hungry people keep working, but a third slower. Nobody starves.</p>${figures(
      [(mealsInStore() / state.folk.length).toFixed(1), 'days in store'],
      [loaves + berries * 0.5, 'meals made in the last day'],
      [eatenLoaves + eatenBerries * 0.5, 'eaten in the last day'],
      [hungry, 'hungry now'],
    )}<h3>From field to table</h3>${rows([
      goodRow('berry', 'Half a meal each. Quick to start'),
      goodRow('grain', 'The field gives nine at each harvest'),
      goodRow('flour', 'Ground at the windmill'),
      goodRow('bread', 'A full meal. Four loaves from two flour'),
    ])}`,
  };
}
