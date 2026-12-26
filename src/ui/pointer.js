import { BUILDABLE, BUILDINGS } from '../data/buildings.js';
import { GOODS, PICK } from '../data/goods.js';
import { TALL } from '../render/building-plans.js';
import { _v, cam, holdCamera, pan, toLand, toScreen, view, viewDirection, zoom } from '../render/camera.js';
import { camera } from '../render/scene.js';
import { canvas } from '../render/screen.js';
import { canBuild, placeBuilding, removeBuilding } from '../sim/buildings.js';
import { isHome } from '../sim/geometry.js';
import { hearth, state } from '../sim/state.js';
import { addTrail, cancelTrail } from '../sim/trails.js';
import { $ } from '../util/dom.js';
import { clamp } from '../util/math.js';
import { distancesFrom } from '../world/paths.js';
import { planTrail } from '../world/trail-plan.js';
import { say } from './messages.js';
import { drawPanel } from './panel.js';
import { chirp, ping, startAudio } from './sound.js';
import { pickTool } from './toolbar.js';
import { ui } from './ui-state.js';

/* ---------- pointer ---------- */
const pts = new Map();
let drag = null;
let pinch = null;

export const trailNeeds = (p) => {
  const n = Object.keys(p.need).map(
    (good) => `${p.need[good]} ${GOODS[good].toLowerCase().replace(/s$/, p.need[good] > 1 ? 's' : '')}`,
  );
  if (p.tier) n.push(`${p.tier === 3 ? 'an' : 'a'} ${PICK[p.tier].n}`);
  return n.length ? 'Needs ' + n.join(', ') : 'Hands are enough';
};

function aimAt(x, y) {
  if (!BUILDABLE.includes(ui.tool)) return;
  const w = toLand(x, y);
  ui.ghost = canBuild(ui.tool, w.x, w.z);
  const m = ui.ghost.error || ui.ghost.note || 'Good spot';
  if ($('#tip').textContent !== m) {
    say(m);
    ui.toastT = 1e9;
  }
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

function pickAt(x, y) {
  // the person under the finger, or else the building
  let best = null,
    bd = Math.max(20, zoom() * 0.75);
  for (const person of state.folk)
    if (!person.inside && person.body) {
      const q = toScreen(person.body.x, person.body.y + 0.9, person.body.z),
        d = Math.hypot(q[0] - x, (q[1] - y) * 0.7);
      if (d < bd) {
        bd = d;
        best = person;
      }
    }
  if (best) return { kind: 'folk', o: best };
  _v.set((x / view.width) * 2 - 1, 1 - (y / view.height) * 2, -1).unproject(camera);
  const o = _v.clone(),
    d = viewDirection().clone().multiplyScalar(-1);
  let hit = null,
    near0 = 1e9;
  for (const building of state.buildings) {
    const h = building.done || building.type === 'lantern' ? TALL[building.type] * 0.85 : 1.2,
      lo = [building.cx - building.w / 2, building.y - 0.4, building.cz - building.d / 2],
      hi = [building.cx + building.w / 2, building.y + h, building.cz + building.d / 2 + 0.6];
    let t0 = -1e9,
      t1 = 1e9;
    [
      [o.x, d.x],
      [o.y, d.y],
      [o.z, d.z],
    ].forEach(([p, v], i) => {
      const a = (lo[i] - p) / v,
        c = (hi[i] - p) / v;
      t0 = Math.max(t0, Math.min(a, c));
      t1 = Math.min(t1, Math.max(a, c));
    });
    if (t0 < t1 && t0 < near0) {
      near0 = t0;
      hit = building;
    }
  }
  return hit ? { kind: 'build', o: hit } : null;
}

function pointerUp(e) {
  if (!pts.delete(e.pointerId)) return;
  if (pinch) {
    if (!pts.size) pinch = null;
    drag = null;
    return;
  }
  if (!drag) return;
  const d = drag;
  drag = null;
  if (e.type === 'pointercancel') {
    ui.plan = null;
    return;
  }
  if (d.pan && d.far) return;
  if (ui.tool === 'trail') {
    if (!ui.plan) return;
    const p = ui.plan;
    ui.plan = null;
    if (p.error) {
      say(p.error);
      ui.toastT = 1e9;
      return;
    }
    const trail = addTrail(p);
    pickTool(null);
    say('Trail planned. ' + trailNeeds(p), () => cancelTrail(trail));
    ping(440, 0.15);
    return;
  }
  if (ui.tool) {
    aimAt(e.clientX, e.clientY);
    const p = ui.ghost;
    if (p.error) {
      say(p.error);
      ui.toastT = 1e9;
      return;
    }
    const k = ui.tool,
      building = placeBuilding(k, p);
    pickTool(null);
    ui.ghost = null;
    say(
      BUILDINGS[k].name + (isHome(building) ? ' planned' : ' planned, but there is no trail to it yet'),
      () => {
        if (!building.done && !building.gone) removeBuilding(building);
      },
    );
    ping(440, 0.15);
    return;
  }
  ui.picked = pickAt(e.clientX, e.clientY);
  if (ui.picked && ui.picked.kind === 'folk') {
    ui.picked.o.love = 1.6;
    chirp(ui.picked.o);
  }
  drawPanel();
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
