import { goLook } from '../render/camera.js';
import { jobName } from '../sim/jobs.js';
import { roomCount } from '../sim/needs.js';
import { isContent, wantsNow } from '../sim/wants.js';
import { state } from '../sim/state.js';
import { $ } from '../util/dom.js';
import { showHTML } from './html.js';
import { giveJob, jobCards, jobLine } from './job-cards.js';
import { pick } from './navigate.js';
import { countOf } from './chips.js';
import { facePic, goodPic } from './pictures.js';
import { lower } from './text.js';
import { onChange, ui } from './ui-state.js';

/* ---------- the list of people and their jobs ---------- */

export function drawPeople() {
  if ($('#ppl').hidden) return;
  const people = state.folk.length,
    room = roomCount(),
    hint = !isContent()
      ? 'Nobody else moves in until people have what they want.'
      : people < room
        ? 'A newcomer arrives when there is food for them.'
        : 'Build a cottage or a brick house for more.';
  showHTML(
    $('#plist'),
    `<p>Tap a person to give them a job. ${people} people, room for ${room}. ${hint}</p>${wantsHTML()}<p class="tally">${tally()}</p>${state.folk.map(personHTML).join('')}`,
    $('#ppl'),
  );
}

/** What a village of this size wants, and whether it has it */
export const wantsHTML = () =>
  wantsNow().length
    ? `<p class="wants">People want ${wantsNow()
        .map(
          ({ good, n, met }) =>
            `<span class="${met ? '' : 'no'}"><img src="${goodPic[good]}" alt="">${countOf(good, n)}${met ? '' : ', missing'}</span>`,
        )
        .join('')} twice a day.</p>`
    : '';

/** How many people have each job */
function tally() {
  const counts = {};
  for (const person of state.folk) counts[jobName(person)] = (counts[jobName(person)] || 0) + 1;
  return Object.entries(counts)
    .map(([job, n]) => `<span>${n} ${lower(job)}${n > 1 ? 's' : ''}</span>`)
    .join('');
}

function personHTML(person) {
  const open = ui.open === person.id,
    cards = `${jobCards(person)}<button class="btn" data-find="${person.id}">Show on the map</button>`;
  return `<div class="man ${open ? 'open' : ''}"><button class="mh" data-open="${person.id}" aria-expanded="${open}"><img src="${facePic(person)}" alt=""><span><b>${person.name}</b><small class="jl">${jobLine(person)}${person.job && !person.pin ? ' (for now)' : ''}</small><small>${person.task ? person.task.says : 'Resting'}</small></span><em>${open ? 'Close' : 'Change job'}</em></button>${open ? cards : ''}</div>`;
}

onChange(drawPeople);

$('#ppl').onclick = (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  const { open, find, job, who } = button.dataset;
  if (button.className === 'x') $('#ppl').hidden = true;
  if (open) {
    ui.open = ui.open === +open ? null : +open;
    drawPeople();
  }
  if (find) {
    const person = state.folk.find((other) => other.id === +find);
    $('#ppl').hidden = true;
    goLook(person.x, person.z, 15);
    pick({ kind: 'folk', o: person });
  }
  if (job) {
    ui.open = null;
    giveJob(who, job);
  }
};
