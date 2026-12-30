// The map of the lands beyond the mountains: which roads to rebuild, and what to agree on with the people there
import { LACKS } from '../data/valleys.js';
import { LORE, VALLEY_SPOT } from '../data/world.js';
import { goLook } from '../render/camera.js';
import { rebuildRoad, sendFrom, settlePlace } from '../sim/commands.js';
import { requirementsFor, requirementsLeft } from '../sim/requirements.js';
import { hearth, state } from '../sim/state.js';
import { emit } from '../sim/events.js';
import { thisValley } from '../sim/realm.js';
import { buildingStatus } from '../sim/status.js';
import { beyond, friends, isKnown, isOpen, placeOf, places, roadNeed, roadWorks } from '../sim/world.js';
import { $ } from '../util/dom.js';
import { hash } from '../util/math.js';
import { chips, countOf } from './chips.js';
import { choiceHTML } from './choice.js';
import { showHTML } from './html.js';
import { say } from './messages.js';
import { closeAll, follow } from './navigate.js';
import { goodPic } from './pictures.js';
import { requiresHTML } from './requires.js';
import { ping } from './sound.js';
import { lower } from './text.js';
import { changed, onChange, ui } from './ui-state.js';

export function drawWorld() {
  if ($('#world').hidden) return;
  const works = roadWorks(),
    place = placeOf(ui.place) || placeOf(works?.place) || places().find((one) => !isOpen(one.id)),
    first = state.realm.valleys.length === 1;
  showHTML(
    $('#world'),
    `<h2>${first ? 'Beyond the mountains' : 'Your valleys'}</h2><button class="x" aria-label="Close">×</button>${first ? '' : valleysHTML()}<p>Rebuild a road, meet the people at its end, and choose one of two things they offer. New roads lead on from there, up to the next valley.</p>${mapSVG(place)}<div class="place">${isKnown(place) || isOpen(place.id) ? placeHTML(place, works) : ''}</div>${gained()}${first ? '<p class="trial">To try the later game at once: <button class="btn" data-a="grown">Start with a grown village</button></p>' : ''}`,
  );
}

onChange(drawWorld);

/* ---------- the valleys of this game ---------- */

function valleysHTML() {
  const { valleys, at } = state.realm;
  return `<p>No valley has everything. The others send you one good each, and the more workplaces make it there, the more comes. A wagon comes twice a day.</p><div class="valleys">${valleys.map((valley, i) => valleyHTML(valley, i, i === at)).join('')}</div><h3>Roads from ${valleys[at].name}</h3>`;
}

function valleyHTML({ name, lacks, sends, makes, lit, people }, i, here) {
  const without = lacks.length
      ? `No ${lacks.map((lack) => LACKS[lack].without).join(', no ')}`
      : 'Has everything',
    lights = here ? state.won : lit,
    goods = Object.keys(makes)
      .sort((a, b) => +(b === sends) - +(a === sends))
      .map(
        (good) =>
          `<button class="chip ${good === sends ? 'on' : ''}" data-send="${i}:${good}" aria-pressed="${good === sends}"><img src="${goodPic[good]}" alt="">${countOf(good, makes[good])}</button>`,
      );
  return `<div class="valley ${here ? 'here' : ''}"><b>${name}</b><small>${without}. ${here ? state.folk.length : people} people.${lights ? ' Its lantern is lit.' : ''}</small>${
    here
      ? '<p>You are here.</p>'
      : `<p>${sends ? 'It sends this with every wagon. Tap another good to change it.' : 'Choose what it sends.'}</p><div class="chips">${goods.join('') || 'It makes nothing yet.'}</div><button class="btn" data-visit="${i}">Go there</button>`
  }</div>`;
}

/* ---------- the picture ---------- */

/** @type {(x: number, y: number, s: number) => string} */
const peak = (x, y, s) =>
  `<path d="M${x - s} ${y}L${x} ${y - s * 1.3}L${x + s} ${y}Z" fill="#6f7a68"/><path d="M${x} ${y - s * 1.3}L${x + s} ${y}L${x + s * 0.2} ${y}Z" fill="#59634f"/><path d="M${x - s * 0.3} ${y - s * 0.91}L${x} ${y - s * 1.3}L${x + s * 0.3} ${y - s * 0.91}L${x} ${y - s * 0.78}Z" fill="#e9e4d6"/>`;

const LAND = (() => {
  let art = '<rect width="740" height="340" rx="10" fill="#8f9a6d"/>';
  for (let i = 0; i < 40; i++)
    art += `<circle cx="${hash(i) * 740}" cy="${hash(i + 50) * 340}" r="${14 + hash(i + 90) * 34}" fill="${i % 3 ? '#9aa577' : '#84905f'}" opacity=".5"/>`;
  art +=
    '<path d="M300 0C280 70 330 120 305 180S330 290 300 340" fill="none" stroke="#7fa3a8" stroke-width="9"/>';
  const peaks = [];
  for (let i = 0; i < 34; i++) {
    const band = [140, 465, 618][i % 3];
    peaks.push([band + hash(i * 3.1) * 40 - 20, 20 + (i / 34) * 330, 11 + hash(i * 1.7) * 11]);
  }
  for (const [x, y, s] of peaks.sort((a, b) => a[1] - b[1])) art += peak(x, y, s);
  return art;
})();

function mapSVG(chosen) {
  const works = roadWorks();
  let roads = '',
    spots = '';
  const road = (x0, y0, to) => {
    const kind = isOpen(to.id) ? 'open' : works?.place === to.id ? 'works' : 'broken';
    roads += `<path class="way ${kind}" d="M${x0} ${y0}Q${(x0 + to.x) / 2} ${(y0 + to.y) / 2 + 16} ${to.x} ${to.y}"/>`;
  };
  for (const place of places()) {
    if (place.ring === 0) road(VALLEY_SPOT[0], VALLEY_SPOT[1], place);
    if (isOpen(place.id)) for (const next of beyond(place)) road(place.x, place.y, next);
    spots += spotSVG(place, place === chosen);
  }
  const [x, y] = VALLEY_SPOT;
  return `<svg class="map" viewBox="0 0 740 340" role="group" aria-label="Map">${LAND}${roads}<circle cx="${x}" cy="${y}" r="17" fill="#d9a14a" stroke="#2a241b" stroke-width="3"/><path d="M${x - 9} ${y + 6}v-7l9-8 9 8v7z" fill="#2a241b"/><text x="${x}" y="${y + 36}">${thisValley().name}</text>${spots}</svg>`;
}

function spotSVG(place, chosen) {
  const { id, x, y, name, fame } = place,
    open = isOpen(id);
  if (!open && !isKnown(place))
    return `<g opacity=".9"><ellipse cx="${x}" cy="${y}" rx="50" ry="26" fill="#d3d8d2"/><ellipse cx="${x - 24}" cy="${y + 9}" rx="34" ry="18" fill="#dfe3dd"/><ellipse cx="${x + 26}" cy="${y + 7}" rx="32" ry="17" fill="#c9cfc8"/></g>`;
  const waits = open && state.world.places[id].choice === null,
    mark = open ? (waits ? '?' : '✓') : '';
  return `<g class="spot ${open ? 'open' : ''} ${waits ? 'waits' : ''} ${chosen ? 'on' : ''}" data-place="${id}" role="button" tabindex="0" aria-label="${open ? name : fame}"><circle cx="${x}" cy="${y}" r="24" fill="transparent"/><circle class="dot" cx="${x}" cy="${y}" r="13"/><text class="mark" x="${x}" y="${y + 6}">${mark}</text><text x="${x}" y="${y + 32}">${open ? name : fame}</text></g>`;
}

/* ---------- one place ---------- */

function placeHTML(place, works) {
  const { id, name, text, clue, fame, road, options } = place,
    open = state.world.places[id];
  if (open) {
    const chosen = open.choice === null ? null : options[open.choice];
    return `<h3>${name}</h3><p>${text}</p>${chosen ? `<p><b>${chosen.name}.</b> ${chosen.text}</p>` : `<p><b>Choose one. The other is lost.</b></p><div class="two">${options.map(choiceHTML).join('')}</div>`}`;
  }
  const head = `<h3>${clue}</h3><p>Known for: <b>${lower(fame)}</b>. ${road.name}</p>`;
  if (works?.place === id) {
    const [kind, words] = buildingStatus(works) || ['ok', ''];
    return `${head}<p class="st ${kind}">The road is being rebuilt. ${words}</p><div class="chips">${chips(works.need, works.stock)}</div>${requiresHTML(requirementsLeft(works))}<button class="btn" data-a="show">Show the road works</button>`;
  }
  const need = roadNeed(place),
    first = requirementsFor(need);
  return `${head}<div class="chips">${chips(need, hearth().stock)}</div><button class="btn go" data-a="build" ${works || first.length ? 'disabled' : ''}>Rebuild this road</button>${works ? '<p>Your folk rebuild one road at a time.</p>' : ''}${requiresHTML(first)}`;
}

/** What all the roads have brought so far */
function gained() {
  const lines = [
    ...friends().map(
      ({ place, goods }) =>
        `<span>${place.name} brings ${Object.keys(goods)
          .map((good) => countOf(good, goods[good]))
          .join(', ')}</span>`,
    ),
    ...Object.keys(state.realm.lore).map((lore) => `<span>${LORE[lore]}</span>`),
  ];
  return lines.length ? `<h3>What it has brought you</h3><p class="tally">${lines.join('')}</p>` : '';
}

/* ---------- taps ---------- */

$('#world').onclick = (e) => {
  const spot = e.target.closest('[data-place]');
  if (spot) {
    ui.place = spot.dataset.place;
    return drawWorld();
  }
  const button = e.target.closest('button');
  if (!button) return;
  const { send, visit } = button.dataset;
  if (visit) return emit('visit', +visit);
  if (send) {
    const [i, good] = send.split(':');
    sendFrom(+i, good);
    return changed();
  }
  if (button.className === 'x') return closeAll();
  if (follow(button)) return;
  const place = placeOf(ui.place) || placeOf(roadWorks()?.place) || places().find((one) => !isOpen(one.id)),
    { a: action, choose } = button.dataset;
  if (action === 'build') {
    ui.place = place.id;
    if (rebuildRoad(place.id)) ping(440, 0.15);
    else say('Clear some room beside the mountain gate first');
  }
  if (action === 'grown') return emit('grown');
  if (action === 'show') {
    closeAll();
    ui.picked = { kind: 'build', o: roadWorks() };
    goLook(roadWorks().cx, roadWorks().cz, 24);
  }
  if (choose && settlePlace(place.id, +choose)) ping(440, 0.15);
  changed();
};

$('#world').onkeydown = (e) => {
  if (e.key === 'Enter' && e.target.dataset.place)
    e.target.dispatchEvent(new Event('click', { bubbles: true }));
};
