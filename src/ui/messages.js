import { goLook } from '../render/camera.js';
import { emit, on } from '../sim/events.js';
import { state } from '../sim/state.js';
import { $ } from '../util/dom.js';
import { ui } from './ui-state.js';

/* ---------- messages ---------- */
export function say(m, act) {
  const t = $('#tip');
  t.textContent = m;
  ui.undo = act || null;
  if (act) {
    const button = document.createElement('button');
    button.textContent = 'Undo';
    button.onclick = () => {
      ui.undo && ui.undo();
      ui.undo = null;
      t.hidden = true;
    };
    t.append(button);
  }
  t.hidden = false;
  ui.toastT = act ? 7 : 4;
}

/** Says something for as long as the tool is in use */
export function keepSaying(text) {
  if ($('#tip').textContent !== text) say(text);
  ui.toastT = 1e9;
}

export function fadeMessage(dt) {
  if (ui.toastT > 1e8) return;
  ui.toastT -= dt;
  if (ui.toastT <= 0) $('#tip').hidden = true;
}

on('say', (m) => {
  if (!ui.tool) say(m);
});

on('win', () => {
  emit('sound', 'win');
  const building = state.buildings.find((other) => other.type === 'lantern');
  goLook(building.x, building.z, 34);
  setTimeout(() => {
    $('#win').hidden = false;
  }, 5000);
});

$('#win button').onclick = () => {
  $('#win').hidden = true;
};
