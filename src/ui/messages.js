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
    const b = document.createElement('button');
    b.textContent = 'Undo';
    b.onclick = () => {
      ui.undo && ui.undo();
      ui.undo = null;
      t.hidden = true;
    };
    t.append(b);
  }
  t.hidden = false;
  ui.toastT = act ? 7 : 4;
}

on('say', (m) => {
  if (!ui.tool) say(m);
});

on('win', () => {
  emit('sound', 'win');
  state.clock = 0.9;
  const building = state.buildings.find((building) => building.type === 'lantern');
  goLook(building.x, building.z, 34);
  setTimeout(() => {
    $('#win').hidden = false;
  }, 5000);
});

$('#win button').onclick = () => {
  $('#win').hidden = true;
};
