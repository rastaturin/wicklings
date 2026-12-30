// Opening and closing what the player looks at. The panels import this and never one another:
// each draws itself when changed() says so, see onChange() in ui-state.js.
import { canvas } from '../render/screen.js';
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
      ui.tool === 'trail'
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

/* ---------- the two large panels: people, almanac ---------- */

export function closeAll() {
  $('#ppl').hidden = $('#alm').hidden = $('#world').hidden = true;
  ui.page = null;
  ui.trail = [];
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

/** The map of the lands beyond the mountains
 * @param {string} [id] a place to show */
export function openWorld(id) {
  closeAll();
  $('#world').hidden = false;
  if (id) ui.place = id;
  dropTool();
  pick(null);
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
  $('#ppl').hidden = $('#world').hidden = true;
  $('#alm').hidden = false;
  changed();
  $('#alm').scrollTop = 0;
}

/** Follows a button that leads somewhere. Says whether it did. */
export function follow(button) {
  const { good, type, page } = button.dataset;
  if (good) openPage('good', good);
  else if (type) openPage('type', type);
  else if (page === 'folk') openPeople();
  else if (page) openPage(page);
  else return false;
  return true;
}
