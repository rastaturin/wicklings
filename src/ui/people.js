import { BUILDINGS } from '../data/buildings.js';
import { RANKS, TRADES } from '../data/people.js';
import { goLook } from '../render/camera.js';
import { emit } from '../sim/events.js';
import { rank } from '../sim/folk.js';
import { assign, crewOf, jobName } from '../sim/jobs.js';
import { bedCount } from '../sim/needs.js';
import { veinNames } from '../sim/quarry.js';
import { state } from '../sim/state.js';
import { $ } from '../util/dom.js';
import { closeAll } from './craft-book.js';
import { say } from './messages.js';
import { drawPanel } from './panel.js';
import { facePic, hatPic } from './pictures.js';
import { chirp } from './sound.js';
import { listWords, lower } from './text.js';
import { pickTool } from './toolbar.js';
import { ui } from './ui-state.js';

/* ---------- people and their jobs ---------- */
const placeName = (b) => {
  const same = state.builds.filter((o) => o.type === b.type && o.done);
  let n = lower(BUILDINGS[b.type].name);
  if (b.type === 'mine') n += ` (${veinNames(b.veins).split(', ').slice(0, 2).join(', ')})`;
  else if (same.length > 1) n += ' ' + (same.indexOf(b) + 1);
  return n;
};

export const jobLine = (f) =>
  f.job ? (f.job.type === 'wood' ? jobName(f) : `${jobName(f)} at the ${placeName(f.job)}`) : jobName(f);

export const whyLine = (f) =>
  f.job
    ? f.pin
      ? 'You chose this. It stays until you change it.'
      : 'Found this work alone. Pick a job to settle it.'
    : f.role === 'any'
      ? 'Does whatever is needed, and fills empty workplaces.'
      : f.role === 'carrier'
        ? 'You chose this. Only moves goods.'
        : 'You chose this. Only builds, digs trails and crafts.';

const JOBTRADE = {
  wood: 'forestry',
  mine: 'mining',
  saw: 'craft',
  farm: 'farming',
  field: 'farming',
  mill: 'baking',
  bake: 'baking',
  builder: 'building',
};

const JOBTEXT = {
  wood: 'Fells trees and brings back logs',
  mine: 'Digs stone, clay, coal and ore',
  saw: 'Saws logs into planks',
  farm: 'Grows berries',
  field: 'Sows and cuts wheat',
  mill: 'Grinds grain into flour',
  bake: 'Bakes bread',
};

export const skillAt = (f, k) => (k && rank(f, k) ? `${RANKS[rank(f, k)]} at ${lower(TRADES[k])}` : '');

export function jobCards(f) {
  // every job this person could take, with what it is and who has it
  const card = (key, pic, name, text, who, on, k) =>
      `<button class="jobc ${on ? 'on' : ''}" data-job="${key}" data-who="${f.id}" aria-pressed="${!!on}"><img src="${pic}" alt=""><span><b>${name}</b><small>${text}</small><small class="who">${on ? 'Doing this now' : who}${skillAt(f, k) ? `${on || who ? '. ' : ''}${skillAt(f, k)}` : ''}</small></span></button>`,
    work = state.builds.filter((b) => b.done && BUILDINGS[b.type].job),
    n = (r) => state.folk.filter((o) => o.role === r && !o.job).length;
  return `<div class="jobcs">${card('any', hatPic.any, 'Helper', 'Does whatever is needed: building, carrying, crafting', '', f.role === 'any' && !f.job)}${card('carrier', hatPic.carrier, 'Carrier', 'Only moves goods, and uses a barrow if there is one', n('carrier') ? `${n('carrier')} already` : '', f.role === 'carrier' && !f.job)}${card('builder', hatPic.builder, 'Builder', 'Only builds, digs trails and crafts', n('builder') ? `${n('builder')} already` : '', f.role === 'builder' && !f.job, 'building')}${work
    .map((b) => {
      const c = crewOf(b);
      return card(
        b.id,
        hatPic[b.type],
        b.type === 'wood'
          ? 'Woodcutter' + placeName(b).slice(10)
          : `${BUILDINGS[b.type].job}, ${placeName(b)}`,
        JOBTEXT[b.type],
        c.length
          ? listWords(c.map((o) => o.name)) + (c.length > 1 ? ' work here' : ' works here')
          : 'Nobody here yet',
        f.job === b,
        JOBTRADE[b.type],
      );
    })
    .join(
      '',
    )}</div>${work.length ? '' : '<p>Build a woodcutter, quarry or garden and its job will show up here.</p>'}`;
}

export function giveJob(id, key) {
  const f = state.folk.find((f) => f.id === +id),
    b = state.builds.find((b) => b.id === +key);
  if (!f) return;
  const before = b && crewOf(b).length > 1 ? crewOf(b).slice() : null;
  assign(f, b || key);
  f.hat = f.job ? f.job.type : f.role === 'any' ? null : f.role;
  const out = before && before.find((o) => o !== f && !o.job);
  chirp(f);
  say(
    `${f.name} is now ${b ? (b.type === 'wood' ? 'a woodcutter' : `the ${lower(BUILDINGS[b.type].job)} at the ${placeName(b)}`) : key === 'any' ? 'a helper' : 'a ' + key}${out ? `. ${out.name} is free again` : ''}`,
  );
  emit('tick');
}

export function drawPeople() {
  if ($('#ppl').hidden) return;
  const n = {};
  for (const f of state.folk) {
    const k = jobName(f);
    n[k] = (n[k] || 0) + 1;
  }
  const h = `<p>Tap a person to give them a job. ${state.folk.length} people, ${bedCount()} beds. ${state.folk.length < bedCount() ? 'A newcomer arrives when there is food for them.' : 'Build a cottage or a brick house for more.'}</p><p class="tally">${Object.entries(
    n,
  )
    .map(([k, v]) => `<span>${v} ${lower(k)}${v > 1 ? 's' : ''}</span>`)
    .join(
      '',
    )}</p>${state.folk.map((f) => `<div class="man ${ui.open === f.id ? 'open' : ''}"><button class="mh" data-open="${f.id}" aria-expanded="${ui.open === f.id}"><img src="${facePic(f)}" alt=""><span><b>${f.name}</b><small class="jl">${jobLine(f)}${f.job && !f.pin ? ' (for now)' : ''}</small><small>${f.task ? f.task.says : 'Resting'}</small></span><em>${ui.open === f.id ? 'Close' : 'Change job'}</em></button>${ui.open === f.id ? jobCards(f) + `<button class="btn" data-find="${f.id}">Show on the map</button>` : ''}</div>`).join('')}`;
  if (h !== ui.pplAt) {
    const a = /** @type {HTMLElement | null} */ (document.activeElement),
      d = (a && a.dataset) || {},
      k = d.open ? `[data-open="${d.open}"]` : d.job ? `[data-job="${d.job}"]` : '',
      y = $('#ppl').scrollTop;
    $('#plist').innerHTML = ui.pplAt = h;
    $('#ppl').scrollTop = y;
    if (k && $('#ppl ' + k)) $('#ppl ' + k).focus({ preventScroll: true });
  }
}

export function openPeople(id) {
  closeAll();
  ui.open = id || null;
  if (ui.tool) pickTool(ui.tool);
  ui.picked = null;
  drawPanel();
  $('#ppl').hidden = false;
  ui.pplAt = '';
  drawPeople();
  if (id) {
    const e = $('#ppl .open');
    e && e.scrollIntoView({ block: 'start' });
  }
}

$('#ppl').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (b.className === 'x') {
    $('#ppl').hidden = true;
    return;
  }
  if (d.open) {
    ui.open = ui.open === +d.open ? null : +d.open;
    drawPeople();
  }
  if (d.find) {
    const f = state.folk.find((f) => f.id === +d.find);
    $('#ppl').hidden = true;
    ui.picked = { kind: 'folk', o: f };
    goLook(f.x, f.z, 15);
    drawPanel();
  }
  if (d.job) {
    giveJob(d.who, d.job);
    ui.open = null;
    drawPeople();
  }
};
