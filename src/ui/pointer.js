import { BUILDABLE, BUILDINGS } from '../data/buildings.js';
import { holdCamera, pan, toLand, zoom } from '../render/camera.js';
import { cam, view } from '../render/view.js';
import { canvas } from '../render/screen.js';
import { canBuild } from '../sim/buildings.js';
import { addTrail, cancelTrail, greet, placeBuilding, removeBuilding, sendScout } from '../sim/commands.js';
import { isHome } from '../sim/geometry.js';
import { requirementsOf, requirementsOfTrail } from '../sim/requirements.js';
import { hearth } from '../sim/state.js';
import { clamp } from '../util/math.js';
import { distancesFrom } from '../world/paths.js';
import { planTrail } from '../world/trail-plan.js';
import { keepSaying, say } from './messages.js';
import { dropTool, pick } from './navigate.js';
import { buildingAt, personAt } from './pick.js';
import { requiresText } from './requires.js';
import { chirp, ping, startAudio } from './sound.js';
import { trailNeeds } from './text.js';
import { ui } from './ui-state.js';

/* ---------- pointer ---------- */
const pts = new Map();
let drag = null;
let pinch = null;

function aimAt(x, y) {
  if (!BUILDABLE.includes(ui.tool)) return;
  const w = toLand(x, y);
  const first = requirementsOf(ui.tool);
  ui.ghost = canBuild(ui.tool, w.x, w.z);
  if (first.length) ui.ghost = { ...ui.ghost, error: requiresText(first) };
  keepSaying(ui.ghost.error || ui.ghost.note || 'Good spot');
}

const pinchCentre = () => {
  const [a, b] = [...pts.values()];
  return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
};

function zoomAt(x, y, h) {
  const u = x - view.width / 2,
    v = y - view.height / 2,
    k0 = 1 / zoom();
  cam.h = h;
  holdCamera();
  const k = 1 - 1 / zoom() / k0;
  pan(-u * k * k0 * zoom(), -v * k * k0 * zoom());
}

canvas.addEventListener('pointerdown', (e) => {
  startAudio();
  canvas.setPointerCapture(e.pointerId);
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  view.fly = null;
  if (pts.size === 2) {
    pinch = pinchCentre();
    drag = null;
    ui.plan = null;
    return;
  }
  drag = {
    x: e.clientX,
    y: e.clientY,
    px: e.clientX,
    py: e.clientY,
    w: toLand(e.clientX, e.clientY),
    far: false,
    pan: ui.tool !== 'trail' || e.button > 0,
  };
  aimAt(e.clientX, e.clientY);
});

canvas.addEventListener('pointermove', (e) => {
  if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && pts.size >= 2) {
    const m = pinchCentre();
    pan(m.x - pinch.x, m.y - pinch.y);
    zoomAt(m.x, m.y, (cam.h * pinch.d) / Math.max(20, m.d));
    pinch = m;
    return;
  }
  aimAt(e.clientX, e.clientY);
  if (!drag) return;
  if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 7) drag.far = true;
  if (!drag.far) return;
  if (drag.pan) {
    pan(e.clientX - drag.px, e.clientY - drag.py);
    drag.px = e.clientX;
    drag.py = e.clientY;
  } else {
    const w = toLand(e.clientX, e.clientY);
    ui.plan = planTrail(drag.w.x, drag.w.z, w.x, w.z, distancesFrom(hearth().c, hearth().r));
  }
});

function pointerUp(e) {
  if (!pts.delete(e.pointerId)) return;
  const was = drag;
  drag = null;
  if (pinch) {
    if (!pts.size) pinch = null;
    return;
  }
  if (!was) return;
  if (e.type === 'pointercancel') ui.plan = null;
  else if (was.pan && was.far) return;
  else if (ui.tool === 'trail') placeTrail(ui.plan);
  else if (ui.tool === 'scout') scoutAt(toLand(e.clientX, e.clientY));
  else if (ui.tool) {
    aimAt(e.clientX, e.clientY);
    place(ui.tool, ui.ghost);
  } else tapAt(e.clientX, e.clientY);
}

function placeTrail(plan) {
  if (!plan) return;
  ui.plan = null;
  if (plan.error) return keepSaying(plan.error);
  const first = requirementsOfTrail(plan);
  if (first.length) return keepSaying(requiresText(first));
  const trail = addTrail(plan);
  dropTool();
  say('Trail planned. ' + trailNeeds(plan), () => cancelTrail(trail));
  ping(440, 0.15);
}

function scoutAt({ x, z }) {
  const sent = sendScout(x, z);
  if (!sent) return keepSaying('Everybody has their hands full. Try again in a moment');
  dropTool();
  say(
    sent.short > 6
      ? `${sent.person.name} goes as near as they can. A trail would lead further`
      : `${sent.person.name} goes to have a look`,
  );
  ping(440, 0.15);
}

function place(type, spot) {
  if (spot.error) return keepSaying(spot.error);
  const building = placeBuilding(type, spot);
  dropTool();
  say(
    BUILDINGS[type].name + (isHome(building) ? ' planned' : ' planned, but there is no trail to it yet'),
    () => {
      if (!building.done && !building.gone) removeBuilding(building);
    },
  );
  ping(440, 0.15);
}

function tapAt(x, y) {
  const person = personAt(x, y),
    building = person ? null : buildingAt(x, y);
  if (person) {
    greet(person);
    chirp(person);
  }
  pick(person ? { kind: 'folk', o: person } : building ? { kind: 'build', o: building } : null);
}

canvas.addEventListener('pointerup', pointerUp);
canvas.addEventListener('pointercancel', pointerUp);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    view.fly = null;
    zoomAt(e.clientX, e.clientY, cam.h * Math.exp(clamp(e.deltaY, -120, 120) * 0.0016));
  },
  { passive: false },
);
