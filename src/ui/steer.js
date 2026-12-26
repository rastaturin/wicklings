import { holdCamera, pan } from '../render/camera.js';
import { calm } from '../render/screen.js';
import { cam, view } from '../render/view.js';
import { keys } from './keyboard.js';
import { ui } from './ui-state.js';

/* ---------- moving the camera from frame to frame ---------- */

const SPEED = 620; // pixels a second with the arrow keys

const ARROWS = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };

export function steerCamera(dt) {
  for (const key in ARROWS)
    if (keys[key]) {
      const [x, y] = ARROWS[key];
      view.fly = null;
      pan(x * SPEED * dt, y * SPEED * dt);
    }
  turn(dt);
  if (view.fly) fly(dt);
}

function turn(dt) {
  const rest = ui.spinTo - view.turn;
  if (Math.abs(rest) <= 0.001) {
    view.turn = ui.spinTo;
    return;
  }
  view.turn += rest * (calm ? 1 : 1 - Math.exp(-dt * 7));
  holdCamera();
}

/** Glides to view.fly, until it is there or the edge of the map stops it */
function fly(dt) {
  const part = 1 - Math.exp(-dt * 4),
    { x, z, h } = view.fly;
  cam.x += (x - cam.x) * part;
  cam.z += (z - cam.z) * part;
  cam.h += (h - cam.h) * part;
  const left = Math.abs(x - cam.x) + Math.abs(z - cam.z),
    was = { ...cam };
  holdCamera();
  if (left < 0.06 || was.x !== cam.x || was.z !== cam.z) view.fly = null;
}
