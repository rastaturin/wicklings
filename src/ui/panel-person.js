import { PICK } from '../data/goods.js';
import { RANKS, TRADES } from '../data/people.js';
import { rank } from '../sim/folk.js';
import { jobCards, jobLine, whyLine } from './job-cards.js';
import { facePic } from './pictures.js';
import { listWords } from './text.js';

/**
 * @param {Folk} person
 * @param {boolean} choosing whether the player is choosing another job for them
 */
export function personHTML(person, choosing) {
  const head = `<div class="who"><img src="${facePic(person)}" alt=""><span><h2>${person.name}</h2><b>${jobLine(person)}</b><small>${person.task ? person.task.says : 'Resting'}</small></span></div>`;
  if (choosing)
    return `${head}<h3>Choose a job for ${person.name}</h3>${jobCards(person)}<button class="btn" data-a="nochange">Keep the job</button>`;
  return `${head}<p>${whyLine(person)}</p><button class="btn go" data-a="change">Change job</button>${troubles(person)}${meter('Food', person.food)}${meter('Rest', person.rest)}${skills(person)}${gear(person)}`;
}

function troubles(person) {
  let h = '';
  if (person.food < 0.08) h += '<p><strong>Hungry, so a third slower.</strong></p>';
  if (person.rest < 0.08) h += '<p><strong>Exhausted.</strong></p>';
  if (person.dim) h += '<p>Working slowly in the dark. A lamp post would help.</p>';
  return h;
}

const meter = (name, part) =>
  `<div class="meter"><span>${name}</span><i><b style="width:${Math.round(part * 100)}%" class="${part < 0.15 ? 'bad' : ''}"></b></i></div>`;

/** The three things they are best at */
function skills(person) {
  const { skill } = person,
    best = Object.keys(skill)
      .filter((trade) => skill[trade] >= 1)
      .sort((a, b) => skill[b] - skill[a])
      .slice(0, 3)
      .map((trade) => `<span>${TRADES[trade]}: <b>${RANKS[rank(person, trade)]}</b></span>`);
  return best.length ? `<p class="skills">${best.join('')}</p>` : '';
}

function gear(person) {
  const carried = ['axe', 'hammer', 'scythe'].filter((tool) => person[tool] > 0);
  if (person.barrow) carried.push('barrow');
  if (person.pick) {
    const { n, uses } = PICK[person.pick.t],
      left = Math.max(1, Math.round((person.pick.n / uses) * 100));
    carried.unshift(`${n} (${left}% left)`);
  }
  return carried.length ? `<p>Carries ${listWords(carried)}.</p>` : '';
}
