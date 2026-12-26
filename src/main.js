import { holdCamera, resize, viewDirection } from './render/camera.js';
import { cam, view } from './render/view.js';
import { chunks, shapeChunk } from './render/ground.js';
import { render } from './render/render.js';
import { emit } from './sim/events.js';
import { campfire } from './sim/needs.js';
import { newWorld } from './sim/new-world.js';
import { freshSeed } from './sim/random.js';
import { importOldSave } from './sim/old-save.js';
import { loadSave, makeSave } from './sim/save.js';
import { updateWorld } from './sim/update.js';
import { setSpeed, startH } from './ui/controls.js';
import './ui/keyboard.js';
import { fadeMessage, say } from './ui/messages.js';
import { overlay } from './ui/overlay.js';
import { storeGame, storedGame } from './ui/storage.js';
import './ui/pointer.js';
import { steerCamera } from './ui/steer.js';
import './ui/tick.js';
import { ui } from './ui/ui-state.js';
import { $ } from './util/dom.js';
import { landAt, reshaped } from './world/grid.js';

/* ---------- the loop ---------- */

const STEP = 1 / 30; // the rules always move on by this many seconds

let lastFrame = 0;
let owed = 0; // seconds of play that the rules still have to catch up with

function nextFrame(ms) {
  const real = (ms - lastFrame) / 1000 || 0,
    dt = Math.min(0.1, real);
  lastFrame = ms;
  view.time += dt;
  steerCamera(dt);
  fadeMessage(dt);
  if (!ui.paused) play(dt * ui.speed);
  if (!document.hidden && real < 1) keepSmooth(real);
  render(ui.paused ? 0 : dt * ui.speed, ui.tool, ui.ghost);
  overlay();
  requestAnimationFrame(nextFrame);
}

function play(seconds) {
  owed += seconds;
  while (owed > STEP) {
    updateWorld(STEP);
    owed -= STEP;
  }
}

const slow = { frames: 0, seconds: 0 };

/** On a slow machine, draw fewer pixels rather than fewer steps */
function keepSmooth(seconds) {
  slow.seconds += seconds;
  if (++slow.frames < 45) return;
  const each = slow.seconds / slow.frames;
  slow.frames = slow.seconds = 0;
  if (each <= 0.036 || view.quality <= 0.5) return;
  view.quality = Math.max(0.5, view.quality * 0.82);
  resize();
}

/* ---------- the start ---------- */

/** @param {any} [handed] a game handed over by the page around this one */
function start(handed) {
  const note = loadGame(handed && handed.v ? handed : storedGame());
  new ResizeObserver(() =>
    document.documentElement.style.setProperty('--under', $('#top').offsetHeight + 18 + 'px'),
  ).observe($('#top'));
  addEventListener('resize', resize);
  resize();
  lookAtFire();
  setSpeed();
  updateWorld(STEP);
  emit('tick');
  if (note) {
    say(note);
    ui.toastT = 9;
  }
  for (const chunk of chunks) shapeChunk(chunk);
  reshaped.length = 0;
  requestAnimationFrame(nextFrame);
}

/** Goes on with a saved game, or starts a new one. Returns what the player should know about it. */
function loadGame(save) {
  try {
    if (save && save.v === 4) {
      loadSave(save);
      return '';
    }
    if (save && save.v >= 2) {
      importOldSave(save);
      return 'Your folk moved to a new valley and brought their goods, coins and skills';
    }
  } catch (e) {
    console.error(e);
  }
  newWorld(freshSeed());
  return '';
}

function lookAtFire() {
  const fire = campfire(),
    away = viewDirection(),
    t = (5 - landAt(fire.x, fire.z)) / away.y;
  cam.h = startH();
  cam.x = fire.x + 2.5 + away.x * t;
  cam.z = fire.z + away.z * t;
  holdCamera();
}

// Set when the game runs as a Claude artifact: it hands the saved game over between versions
const hot = /** @type {any} */ (window).claude?.hot;

if (hot && hot.snapshot) hot.snapshot(() => makeSave());

if (hot && hot.ready) hot.ready(start);
else start(hot && hot.data);

addEventListener('visibilitychange', () => {
  if (document.hidden) storeGame();
});
