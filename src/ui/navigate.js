// Opening and closing what the player looks at. The panels import this and never one another:
// each draws itself when changed() says so, see onChange() in ui-state.js.
import { goLook } from '../render/camera.js';
import { canvas } from '../render/screen.js';
import { orderGood } from '../sim/commands.js';
import { state } from '../sim/state.js';
import { $ } from '../util/dom.js';
import { say } from './messages.js';
import { changed, ui } from './ui-state.js';

/** Takes up a tool, or puts it down when it is in use already */
export function pickTool(tool) {
  ui.tool = ui.tool === tool ? null : tool;
  ui.plan = ui.ghost = null;
  if (ui.tool) ui.picked = null;
  for (const button of $('#tools').querySelectorAll('button'))
    button.classList.toggle('on', button.dataset.t === ui.tool);
  canvas.classList.toggle('aim', !!ui.tool);
  if (ui.tool)
    say(
      ui.tool === 'scout'
        ? 'Tap a place in the fog. A scout goes there and looks around'
        : ui.tool === 'trail'
          ? 'Drag from where your folk can walk. Water gets a bridge, cliffs get ladders'
          : 'Tap a flat spot to place it',
    );
  else $('#tip').hidden = true;
  ui.toastT = ui.tool ? 1e9 : 0;
  changed();
}

export function dropTool() {
  if (ui.tool) pickTool(ui.tool);
}

/** Shows a person or a building in the panel, or nothing */
export function pick(picked) {
  ui.picked = picked;
  changed();
}

/* ---------- the three large panels: crafting, people, almanac ---------- */

export function closeAll() {
  $('#book').hidden = $('#ppl').hidden = $('#alm').hidden = true;
  ui.page = null;
  ui.trail = [];
}

export function openBook() {
  closeAll();
  $('#book').hidden = false;
  dropTool();
  pick(null);
  $('#tip').hidden = true;
}

/** @param {number} [id] somebody to choose a job for */
export function openPeople(id) {
  closeAll();
  $('#ppl').hidden = false;
  ui.open = id || null;
  dropTool();
  pick(null);
  if (id) $('#ppl .open')?.scrollIntoView({ block: 'start' });
}

/**
 * @param {string} kind 'good', 'type' (a building), 'food' or 'trade'
 * @param {string} [id] which good or building
 */
export function openPage(kind, id) {
  if (ui.page) ui.trail.push(ui.page);
  showPage({ kind, id });
}

export const pageBack = () => showPage(ui.trail.pop());

function showPage(page) {
  ui.page = page;
  $('#book').hidden = $('#ppl').hidden = true;
  $('#alm').hidden = false;
  changed();
  $('#alm').scrollTop = 0;
}

/** Begins a step on the way to something: 'build:kiln', 'mine:73,90', 'trail:117,79', 'host:12' or 'order:lens' */
function takeStep(step) {
  const [kind, what] = step.split(':');
  if (kind === 'order') {
    orderGood(what);
    return changed();
  }
  closeAll();
  if (kind === 'host') {
    const host = state.buildings.find((building) => building.id === +what);
    if (!host) return;
    goLook(host.cx, host.cz, 24);
    return pick({ kind: 'build', o: host });
  }
  if (kind !== 'build' && kind !== 'scout') {
    const [x, z] = what.split(',').map(Number);
    goLook(x, z, 30);
  }
  dropTool();
  pickTool(kind === 'build' ? what : kind);
}

/** Sets out for something, or gives it up. The goal card then shows the next step. */
function setTarget(target) {
  ui.target = ui.target === target ? null : target;
  try {
    localStorage.setItem('wicklings-target', ui.target || '');
  } catch {
    // without storage the goal is forgotten with the page
  }
  changed();
}

/** Follows a button that leads somewhere. Says whether it did. */
export function follow(button) {
  const { good, type, page, plan, do: step, follow: target } = button.dataset;
  if (good) openPage('good', good);
  else if (type) openPage('type', type);
  else if (plan) openPage('plan', plan);
  else if (step) takeStep(step);
  else if (target) setTarget(target);
  else if (page === 'folk') openPeople();
  else if (page) openPage(page);
  else return false;
  return true;
}
