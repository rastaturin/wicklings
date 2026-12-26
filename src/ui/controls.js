import { goLook } from '../render/camera.js';
import { view } from '../render/view.js';
import { folkLayer } from '../render/scene.js';
import { newWorld } from '../sim/new-world.js';
import { freshSeed } from '../sim/random.js';
import { state } from '../sim/state.js';
import { $ } from '../util/dom.js';
import { clamp } from '../util/math.js';
import { say } from './messages.js';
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

$('#again').onclick = () => {
  if (view.time - ui.sure < 4) {
    ui.sure = -9;
    newWorld(freshSeed());
    ui.picked = null;
    storeGame();
    say('A fresh valley');
    for (const person of state.folk) person.body = null;
    folkLayer.clear();
    goLook(60, 81, startH());
  } else {
    ui.sure = view.time;
    say('Tap again to start over with a new world');
  }
};

$('#turn').onclick = () => {
  ui.spinTo += Math.PI / 2;
};

export const startH = () =>
  clamp(26 * Math.min(1, (640 / view.width) * 1.15) + (view.width < 640 ? -3 : 0), 17, 23);
