import { holdCamera, pan, resize, viewDirection } from './render/camera.js';
import { cam, view } from './render/view.js';
import { chunks, shapeChunk } from './render/ground.js';
import { render } from './render/render.js';
import { calm } from './render/screen.js';
import { emit } from './sim/events.js';
import { campfire } from './sim/needs.js';
import { newWorld } from './sim/new-world.js';
import { freshSeed } from './sim/random.js';
import { importOldSave } from './sim/old-save.js';
import { loadSave, makeSave } from './sim/save.js';
import { updateWorld } from './sim/update.js';
import { setSpeed, startH } from './ui/controls.js';
import { keys } from './ui/keyboard.js';
import { say } from './ui/messages.js';
import { overlay } from './ui/overlay.js';
import { KEY, OLDKEY, storeGame } from './ui/storage.js';
import './ui/pointer.js';
import './ui/tick.js';
import { ui } from './ui/ui-state.js';
import { $ } from './util/dom.js';
import { landAt, reshaped } from './world/grid.js';

/* ---------- the loop ---------- */
let lastFrame = 0;
let acc = 0;
let slowT = 0;
let frames = 0;

function tickFrame(ms) {
  const real = (ms - lastFrame) / 1000 || 0,
    dt = Math.min(0.1, real);
  lastFrame = ms;
  view.time += dt;
  const v = 620 * dt;
  for (const [k, x, y] of /** @type {[string, number, number][]} */ ([
    ['ArrowLeft', 1, 0],
    ['ArrowRight', -1, 0],
    ['ArrowUp', 0, 1],
    ['ArrowDown', 0, -1],
  ]))
    if (keys[k]) {
      view.fly = null;
      pan(x * v, y * v);
    }
  if (Math.abs(ui.spinTo - view.turn) > 0.001) {
    view.turn += (ui.spinTo - view.turn) * (calm ? 1 : 1 - Math.exp(-dt * 7));
    holdCamera();
  } else view.turn = ui.spinTo;
  if (view.fly) {
    const k = 1 - Math.exp(-dt * 4);
    cam.x += (view.fly.x - cam.x) * k;
    cam.z += (view.fly.z - cam.z) * k;
    cam.h += (view.fly.h - cam.h) * k;
    const d = Math.abs(view.fly.x - cam.x) + Math.abs(view.fly.z - cam.z),
      was = [cam.x, cam.z];
    holdCamera();
    if (d < 0.06 || Math.abs(was[0] - cam.x) + Math.abs(was[1] - cam.z) > 0) view.fly = null;
  }
  if (ui.toastT < 1e8 && (ui.toastT -= dt) <= 0 && !$('#tip').hidden) $('#tip').hidden = true;
  if (!ui.paused) {
    acc += dt * ui.speed;
    while (acc > 1 / 30) {
      updateWorld(1 / 30);
      acc -= 1 / 30;
    }
  }
  // on a slow machine, draw fewer pixels rather than fewer steps
  if (!document.hidden && real < 1) {
    slowT += real;
    if (++frames >= 45) {
      const f = slowT / frames;
      frames = slowT = 0;
      if (f > 0.036 && view.quality > 0.5) {
        view.quality = Math.max(0.5, view.quality * 0.82);
        resize();
      }
    }
  }
  render(ui.paused ? 0 : dt * ui.speed, ui.tool, ui.ghost);
  overlay();
  requestAnimationFrame(tickFrame);
}

function start(d) {
  let s = d && d.v ? d : null,
    note = '';
  if (!s)
    try {
      s = JSON.parse(localStorage.getItem(KEY)) || JSON.parse(localStorage.getItem(OLDKEY));
    } catch {
      // no saved game, or storage is blocked
    }
  try {
    if (s && s.v === 4) loadSave(s);
    else if (s && s.v >= 2) {
      importOldSave(s);
      note = 'Your folk moved to a new valley and brought their goods, coins and skills';
    } else newWorld(freshSeed());
  } catch (e) {
    console.error(e);
    newWorld(freshSeed());
  }
  new ResizeObserver(() =>
    document.documentElement.style.setProperty('--under', $('#top').offsetHeight + 18 + 'px'),
  ).observe($('#top'));
  addEventListener('resize', resize);
  resize();
  cam.h = startH();
  const F = campfire();
  {
    const a = viewDirection(),
      t = (5 - landAt(F.x, F.z)) / a.y;
    cam.x = F.x + 2.5 + a.x * t;
    cam.z = F.z + a.z * t;
  }
  holdCamera();
  setSpeed();
  updateWorld(1 / 30);
  emit('tick');
  if (note) {
    say(note);
    ui.toastT = 9;
  }
  for (const m of chunks) shapeChunk(m);
  reshaped.length = 0;
  requestAnimationFrame(tickFrame);
}

// Set when the game runs as a Claude artifact: it hands the saved game over between versions
const hot = /** @type {any} */ (window).claude?.hot;

if (hot && hot.snapshot) hot.snapshot(() => makeSave());

if (hot && hot.ready) hot.ready(start);
else start(hot && hot.data);

addEventListener('visibilitychange', () => {
  if (document.hidden) storeGame();
});
