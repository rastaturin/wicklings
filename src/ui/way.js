// What stands between the player and something they want, in steps with a button on each that can be taken now
import { ADDONS, BUILDINGS } from '../data/buildings.js';
import { GOODS } from '../data/goods.js';
import { hearth } from '../sim/state.js';
import { wayTo } from '../sim/way.js';
import { chips } from './chips.js';
import { goodPic, toolPic } from './pictures.js';
import { listWords, lower } from './text.js';
import { ui } from './ui-state.js';

const GROUND = {
  stone: 'on grey ground',
  clay: 'on red ground',
  coal: 'on black ground',
  sand: 'on the beach',
  ore: 'on rusty ground',
  glow: 'in the crystal hollow',
};

const TRAILS = {
  ore: 'Draw a trail to the iron ore',
  glow: 'Cut a trail into the crystal hollow',
  lantern: 'Draw a trail up the cliff to the lantern',
};

const SOUGHT = {
  stone: 'limestone',
  clay: 'clay',
  coal: 'coal',
  sand: 'a beach in the south',
  ore: 'iron ore across the river',
  glow: 'the crystal hollow across the river',
  lantern: 'the Old Lantern on the northern cliff',
};

const article = (name) => (/^[AEIOU]/.test(name) ? 'an ' : 'a ') + lower(name);
const withArticle = (type) => (BUILDINGS[type].name.endsWith('s') ? lower(BUILDINGS[type].name) : article(BUILDINGS[type].name)); // prettier-ignore

/** What to do, as an order: 'Build a kiln' */
export function stepTitle({ kind, id, river }) {
  if (kind === 'build')
    return id === 'lantern'
      ? 'Restore the Old Lantern'
      : `Build ${withArticle(id)}${river ? ' on the river bank' : ''}`;
  if (kind === 'host')
    return `Build another ${lower(BUILDINGS[id].name)}${river ? ' on the river bank' : ''}`;
  if (kind === 'fit') return `Add ${withArticle(id)} to a ${lower(BUILDINGS[BUILDINGS[id].fits].name)}`;
  if (kind === 'mine') return `Build a quarry ${GROUND[id]}`;
  if (kind === 'scout') return `Scout for ${SOUGHT[id]}`;
  if (kind === 'trail') return TRAILS[id] || 'Draw a trail to it';
  return `Order ${id === 'lens' ? 'the great lens' : lower(GOODS[id])}`;
}

const pictureOf = ({ kind, id }) =>
  kind === 'order'
    ? goodPic[id]
    : kind === 'mine'
      ? toolPic.mine
      : kind === 'trail' || kind === 'scout'
        ? toolPic[kind]
        : toolPic[id];

/** The name of what a way leads to */
export const targetName = (target) =>
  target.startsWith('g:') ? GOODS[target.slice(2)] : BUILDINGS[target].name;

const targetPicture = (target) => (target.startsWith('g:') ? goodPic[target.slice(2)] : toolPic[target]);

/* ---------- one step ---------- */

function buttonOf(step) {
  const { kind, id, host, at } = step;
  if (kind === 'order') return `<button class="btn go" data-do="order:${id}">Order it</button>`;
  if (kind === 'fit') return `<button class="btn go" data-do="host:${host}">Choose it</button>`;
  if (kind === 'trail') return `<button class="btn go" data-do="trail:${at.x},${at.z}">Draw it</button>`;
  if (kind === 'scout') return '<button class="btn go" data-do="scout">Send a scout</button>';
  if (kind === 'mine') return `<button class="btn go" data-do="mine:${at.x},${at.z}">Place it</button>`;
  return `<button class="btn go" data-do="build:${id}">Place it</button>`;
}

/** What is short for a step although nothing stands in its way: the village sees to that */
function stillToMake(step) {
  const short = Object.keys(step.cost).filter((good) => (hearth().stock[good] || 0) < step.cost[good]);
  if (!Object.keys(step.cost).length) return '';
  return short.length
    ? `Once you place it, the village makes the missing ${listWords(short.map((good) => lower(GOODS[good])))}`
    : 'Everything for it is in store';
}

function stepHTML(step, i, numbers) {
  const { state, gives, after, cost } = step,
    text = [];
  if (gives.length) text.push(`Gives ${listWords(gives.map((good) => lower(GOODS[good])))}`);
  if (state === 'now') text.push(stillToMake(step));
  if (state === 'later') text.push(`After step ${listWords(after.map((key) => String(numbers.get(key))))}`);
  if (state === 'going') text.push('Under way');
  const showCost = state !== 'done' && Object.keys(cost).length;
  return `<li class="${state}"><i>${state === 'done' ? '✓' : i + 1}</i><img src="${pictureOf(step)}" alt=""><span><b>${stepTitle(step)}</b><small>${text.filter(Boolean).join('. ')}</small>${showCost ? `<div class="chips">${chips(cost, hearth().stock)}</div>` : ''}</span>${state === 'now' ? buttonOf(step) : ''}</li>`;
}

/** Every step, in order */
export function stepsHTML(target) {
  const { steps } = wayTo(target),
    numbers = new Map(steps.map((step, i) => [step.key, i + 1]));
  return `<ol class="way">${steps.map((step, i) => stepHTML(step, i, numbers)).join('')}</ol>`;
}

/* ---------- short, for the other panels ---------- */

/** One line that says how far it is, what comes next, and leads to all the steps */
export function wayLine(target) {
  const { left, now, steps } = wayTo(target),
    before = left - 1;
  if (before <= 0) {
    const last = steps[steps.length - 1];
    return `<div class="wayline ok"><span>${last.state === 'going' ? 'Under way' : 'Nothing stands in the way. ' + stillToMake(last)}</span></div>`;
  }
  const next = now[0] ? `Next: ${lower(stepTitle(now[0]))}` : 'The next step is under way';
  return `<div class="wayline"><span><b>${before} ${before > 1 ? 'steps' : 'step'} first.</b> ${next}</span><button class="btn" data-plan="${target}">Show the way</button></div>`;
}

/** How many steps come before something can be made or built */
export const stepsBefore = (target) => Math.max(0, wayTo(target).left - 1);

/* ---------- the page ---------- */

export function planPage(target) {
  const { left, steps, now } = wayTo(target),
    followed = ui.target === target,
    done = steps.length - left,
    about = target.startsWith('g:') ? '' : `<p>${BUILDINGS[target].text}</p>`;
  const summary = !left
    ? 'It stands already.'
    : `${left} ${left > 1 ? 'steps' : 'step'} to go${done ? `, ${done} done` : ''}. ${now.length ? `You can take ${now.length > 1 ? now.length + ' of them' : 'one'} now.` : 'The next one is under way.'}`;
  return {
    picture: targetPicture(target),
    title:
      target === 'lantern'
        ? 'The way to the Old Lantern'
        : `The way to ${ADDONS.includes(target) || !target.startsWith('g:') ? withArticle(target) : lower(targetName(target))}`,
    body: `${about}<p><b>${summary}</b></p><button class="btn ${followed ? '' : 'go'}" data-follow="${target}">${followed ? 'Stop following' : 'Make this my goal'}</button>${stepsHTML(target)}`,
  };
}
