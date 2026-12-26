// Jobs in words, and the cards to choose one from. Both the people list and a person's panel show them.
import { BUILDINGS } from '../data/buildings.js';
import { RANKS, TRADES } from '../data/people.js';
import { emit } from '../sim/events.js';
import { rank } from '../sim/folk.js';
import { assign, crewOf, jobName } from '../sim/jobs.js';
import { state } from '../sim/state.js';
import { veinNames } from '../sim/veins.js';
import { say } from './messages.js';
import { hatPic } from './pictures.js';
import { chirp } from './sound.js';
import { listWords, lower } from './text.js';

/* ---------- in words ---------- */

/** 'quarry (clay, limestone)', or 'windmill 2' when there are several */
function placeName(place) {
  const name = lower(BUILDINGS[place.type].name);
  if (place.type === 'mine') return `${name} (${veinNames(place.veins).split(', ').slice(0, 2).join(', ')})`;
  const same = state.buildings.filter((building) => building.type === place.type && building.done);
  return same.length > 1 ? `${name} ${same.indexOf(place) + 1}` : name;
}

export const jobLine = (person) =>
  !person.job || person.job.type === 'wood'
    ? jobName(person)
    : `${jobName(person)} at the ${placeName(person.job)}`;

export function whyLine(person) {
  if (person.job)
    return person.pin
      ? 'You chose this. It stays until you change it.'
      : 'Found this work alone. Pick a job to settle it.';
  if (person.role === 'any') return 'Does whatever is needed, and fills empty workplaces.';
  return person.role === 'carrier'
    ? 'You chose this. Only moves goods.'
    : 'You chose this. Only builds, digs trails and crafts.';
}

export const skillAt = (person, trade) =>
  trade && rank(person, trade) ? `${RANKS[rank(person, trade)]} at ${lower(TRADES[trade])}` : '';

/* ---------- cards ---------- */

const ROLES = [
  { key: 'any', name: 'Helper', text: 'Does whatever is needed: building, carrying, crafting' },
  { key: 'carrier', name: 'Carrier', text: 'Only moves goods, and uses a barrow if there is one' },
  { key: 'builder', name: 'Builder', text: 'Only builds, digs trails and crafts', trade: 'building' },
];

const WORK_TEXT = {
  wood: 'Fells trees and brings back logs',
  mine: 'Digs stone, clay, coal and ore',
  saw: 'Saws logs into planks',
  farm: 'Grows berries',
  field: 'Sows and cuts wheat',
  mill: 'Grinds grain into flour',
  bake: 'Bakes bread',
};

/** Every job this person could take, with what it is and who has it */
export function jobCards(person) {
  const work = state.buildings.filter((building) => building.done && BUILDINGS[building.type].job),
    cards = [...ROLES.map((role) => roleCard(person, role)), ...work.map((place) => workCard(person, place))];
  return `<div class="jobcs">${cards.join('')}</div>${work.length ? '' : '<p>Build a woodcutter, quarry or garden and its job will show up here.</p>'}`;
}

/**
 * @param {Folk} person
 * @param {{ key: string, name: string, text: string, trade?: string }} role
 */
function roleCard(person, { key, name, text, trade }) {
  const others = state.folk.filter((other) => other.role === key && !other.job).length;
  return card(person, {
    key,
    name,
    text,
    trade,
    picture: hatPic[key],
    who: others && key !== 'any' ? `${others} already` : '',
    on: person.role === key && !person.job,
  });
}

function workCard(person, place) {
  const { job, trade } = BUILDINGS[place.type],
    crew = crewOf(place).map((other) => other.name);
  return card(person, {
    key: place.id,
    name: place.type === 'wood' ? placeName(place).replace(/^w/, 'W') : `${job}, ${placeName(place)}`,
    text: WORK_TEXT[place.type],
    trade,
    picture: hatPic[place.type],
    who: crew.length ? `${listWords(crew)} ${crew.length > 1 ? 'work' : 'works'} here` : 'Nobody here yet',
    on: person.job === place,
  });
}

function card(person, { key, picture, name, text, who, on, trade }) {
  const notes = [on ? 'Doing this now' : who, skillAt(person, trade)].filter(Boolean).join('. ');
  return `<button class="jobc ${on ? 'on' : ''}" data-job="${key}" data-who="${person.id}" aria-pressed="${!!on}"><img src="${picture}" alt=""><span><b>${name}</b><small>${text}</small><small class="who">${notes}</small></span></button>`;
}

/* ---------- choosing ---------- */

/** @param {string | number} key 'any', 'carrier', 'builder' or the id of a workplace */
export function giveJob(id, key) {
  const person = state.folk.find((other) => other.id === +id),
    place = state.buildings.find((building) => building.id === +key);
  if (!person) return;
  const before = place ? crewOf(place) : [];
  assign(person, place || String(key));
  person.hat = person.job ? person.job.type : person.role === 'any' ? null : person.role;
  const out = before.length > 1 && before.find((other) => other !== person && !other.job);
  chirp(person);
  say(`${person.name} is now ${newJob(place, key)}${out ? `. ${out.name} is free again` : ''}`);
  emit('tick');
}

function newJob(place, key) {
  if (!place) return key === 'any' ? 'a helper' : 'a ' + key;
  if (place.type === 'wood') return 'a woodcutter';
  return `the ${lower(BUILDINGS[place.type].job)} at the ${placeName(place)}`;
}
