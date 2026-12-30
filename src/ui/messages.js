import { BUILDINGS } from '../data/buildings.js';
import { goLook } from '../render/camera.js';
import { emit, on } from '../sim/events.js';
import { state } from '../sim/state.js';
import { $ } from '../util/dom.js';
import { openWorld } from './navigate.js';
import { changed, ui } from './ui-state.js';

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

// The player sees what was found, unless they are busy with something else
on('find', (building) => {
  emit('sound', 'win');
  say(`Found: ${BUILDINGS[building.type].name.toLowerCase()}`);
  if (ui.tool || ui.picked || ui.page) return;
  goLook(building.cx, building.cz, 24);
  ui.picked = { kind: 'build', o: building };
  changed();
});

on('look', ({ x, z }) => goLook(x, z, 45));

// A road is open: the player meets the people there, unless they are busy with something else
on('road', (place) => {
  say(`The road to ${place.name} is open`);
  if (!ui.tool && !ui.page) openWorld(place.id);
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
