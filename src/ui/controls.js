import { goLook } from '../render/camera.js';
import { view } from '../render/view.js';
import { loadSave, newWorld } from '../sim/commands.js';
import { freshSeed } from '../sim/random.js';
import { hearth } from '../sim/state.js';
import { makeSave } from '../sim/save.js';
import { $ } from '../util/dom.js';
import { clamp } from '../util/math.js';
import { say } from './messages.js';
import { pick } from './navigate.js';
import { storeGame } from './storage.js';
import { ui } from './ui-state.js';

export const setSpeed = () => {
  $('#speed').textContent = ui.speed + '×';
  $('#pause').classList.toggle('on', ui.paused);
};

$('#pause').onclick = () => {
  ui.paused = !ui.paused;
  setSpeed();
};

$('#speed').onclick = () => {
  ui.speed = ui.speed === 1 ? 2 : ui.speed === 2 ? 4 : 1;
  setSpeed();
};

$('#sound').onclick = () => {
  ui.muted = !ui.muted;
  $('#sound').style.opacity = ui.muted ? 0.35 : 1;
};

const SURE_FOR = 4; // seconds in which a second tap starts over

$('#again').onclick = () => {
  if (view.time - ui.sure >= SURE_FOR) {
    ui.sure = view.time;
    say('Tap again to start over with a new world');
    return;
  }
  ui.sure = -Infinity;
  const before = JSON.parse(JSON.stringify(makeSave()));
  showValley(() => newWorld(freshSeed()));
  say('A fresh valley', () => showValley(() => loadSave(before)));
};

/** Puts another valley on the screen, and in the store */
function showValley(enter) {
  enter();
  pick(null);
  storeGame();
  goLook(hearth().cx - 2, hearth().cz + 5, startH());
}

$('#turn').onclick = () => {
  ui.spinTo += Math.PI / 2;
};

export const startH = () =>
  clamp(26 * Math.min(1, (640 / view.width) * 1.15) + (view.width < 640 ? -3 : 0), 17, 23);
