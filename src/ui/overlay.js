import { BUILDINGS } from '../data/buildings.js';
import { TALL } from '../render/building-plans.js';
import { cam, sees, toScreen, view } from '../render/camera.js';
import { ellipse, poly, roundRect } from '../render/canvas.js';
import { drawGood } from '../render/good-icons.js';
import { pen } from '../render/screen.js';
import { craftList } from '../sim/craft-list.js';
import { isHome } from '../sim/geometry.js';
import { jobName } from '../sim/jobs.js';
import { veinTier } from '../sim/veins.js';
import { hearth, state } from '../sim/state.js';
import { trailLacks, trailTip } from '../sim/trails.js';
import { $ } from '../util/dom.js';
import { TAU } from '../util/math.js';
import { topOf } from '../world/grid.js';
import { ix } from '../world/map.js';
import { say } from './messages.js';
import { trailNeeds } from './pointer.js';
import { ui } from './ui-state.js';

/* ---------- signs over the valley ---------- */
function drawSign(x, y, good, part, bad) {
  const g = pen;
  roundRect(g, x - 17, y - 40, 34, 34, 7, 'rgba(30,27,24,.9)');
  poly(
    g,
    [
      [x - 5, y - 7],
      [x + 5, y - 7],
      [x, y],
    ],
    'rgba(30,27,24,.9)',
  );
  if (part !== undefined) {
    g.lineWidth = 3;
    g.strokeStyle = '#4b4338';
    g.beginPath();
    g.arc(x, y - 23, 14, 0, TAU);
    g.stroke();
    g.strokeStyle = '#d9a14a';
    g.lineCap = 'round';
    g.beginPath();
    g.arc(x, y - 23, 14, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.001, part));
    g.stroke();
  }
  if (typeof good === 'string') drawGood(g, good, x, y - 23, part !== undefined ? 0.82 : 1);
  else good(x, y - 23);
  if (bad) {
    ellipse(g, x + 14, y - 37, 6, 6, '#c4513a');
    g.fillStyle = '#fff';
    g.font = '800 10px "Alegreya Sans",sans-serif';
    g.textAlign = 'center';
    g.fillText('!', x + 14, y - 33.5);
  }
}

const textSign = (t, c, s) => (x, y) => {
  pen.fillStyle = c;
  pen.font = `800 ${s}px "Alegreya Sans",sans-serif`;
  pen.textAlign = 'center';
  pen.fillText(t, x, y + s * 0.34);
};

function drawNameTag(x, y, a, b) {
  const g = pen;
  g.font = '700 14px "Alegreya Sans",sans-serif';
  const w =
      Math.max(
        g.measureText(a).width,
        ((g.font = '500 13px "Alegreya Sans",sans-serif'), b ? g.measureText(b).width : 0),
      ) + 14,
    h = b ? 36 : 21;
  roundRect(g, x - w / 2, y, w, h, 5, 'rgba(30,27,24,.8)');
  g.textAlign = 'center';
  g.fillStyle = '#f3e9d6';
  g.font = '700 14px "Alegreya Sans",sans-serif';
  g.fillText(a, x, y + 15);
  if (b) {
    g.fillStyle = '#d8c79f';
    g.font = '500 13px "Alegreya Sans",sans-serif';
    g.fillText(b, x, y + 30);
  }
}

function drawTrail(cells, from, good) {
  const g = pen;
  for (let i = from; i < cells.length; i++) {
    const [c, r, y, kind] = cells[i];
    if (!sees(c, y, r, 2)) continue;
    const q = [
      [0.08, 0.08],
      [0.92, 0.08],
      [0.92, 0.92],
      [0.08, 0.92],
    ].map(([a, b]) => toScreen(c + a, y + 0.05, r + b));
    g.globalAlpha = 0.82;
    poly(g, q, good ? { plank: '#e2b878', rung: '#f6e7bd', dig: '#e9a45c' }[kind] || '#efe0b4' : '#e0644a');
    g.globalAlpha = 1;
    if (kind === 'rung' && good) {
      const p = toScreen(c + 0.5, y, r + 0.5);
      g.strokeStyle = '#5a4532';
      g.lineWidth = 1.5;
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        g.moveTo(p[0] - 5, p[1] - 4 + k * 4);
        g.lineTo(p[0] + 5, p[1] - 4 + k * 4);
        g.stroke();
      }
    }
  }
}

export function overlay() {
  pen.clearRect(0, 0, view.width, view.height);
  for (const trail of state.trails) drawTrail(trail.cells, trail.i, true);
  if (ui.plan) {
    drawTrail(ui.plan.cells, 0, !ui.plan.error);
    const m = ui.plan.error || trailNeeds(ui.plan);
    if ($('#tip').textContent !== m) {
      say(m);
      ui.toastT = 1e9;
    }
  }
  if (ui.ghost && ui.tool && BUILDINGS[ui.tool]) {
    const { w, d } = BUILDINGS[ui.tool],
      x = ui.ghost.x - (w % 2 ? w / 2 : w / 2 + 0.5),
      z = ui.ghost.r - d,
      y = ui.ghost.y + 0.06,
      q = [
        [x, z],
        [x + w, z],
        [x + w, z + d],
        [x, z + d],
      ].map(([a, b]) => toScreen(a, y, b));
    pen.strokeStyle = ui.ghost.error ? '#e0644a' : '#f3e3b8';
    pen.lineWidth = 2;
    pen.beginPath();
    q.forEach((p, i) => (i ? pen.lineTo(p[0], p[1]) : pen.moveTo(p[0], p[1])));
    pen.closePath();
    pen.stroke();
  }
  const busy = new Map();
  for (const m of craftList()) if (!busy.has(m.building)) busy.set(m.building, m);
  for (const building of state.buildings) {
    if (!sees(building.cx, building.y, building.cz, 5)) continue;
    const p = toScreen(
        building.cx,
        building.y +
          (building.done
            ? TALL[building.type] + 0.2
            : building.progress > 0
              ? TALL[building.type] * 0.8
              : 1.2),
        building.cz,
      ),
      m = busy.get(building);
    if (m && building.type !== 'hearth') drawSign(p[0], p[1], m.id, m.part, m.state === 'short');
    else if (m && m.state === 'work') drawSign(p[0], p[1], m.id, m.part);
    else if (!building.done && building.type !== 'chest' && building.type !== 'lantern') {
      const miss = Object.keys(building.need).find(
        (good) => (building.stock[good] || 0) < building.need[good],
      );
      if (!isHome(building)) drawSign(p[0], p[1], textSign('?', '#ef8f74', 22), undefined, true);
      else if (miss && !(hearth().stock[miss] > 0)) drawSign(p[0], p[1], miss, undefined, true);
    } else if (building.done && building.type === 'mine' && building.lack)
      drawSign(
        p[0],
        p[1],
        'pick' +
          Math.max(
            1,
            Math.min(
              ...Object.keys(building.veins)
                .filter((k) => building.left[k] > 0)
                .map(veinTier),
            ),
          ),
        undefined,
        true,
      );
    if (ui.picked && ui.picked.o === building) {
      const q = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([s, t]) =>
        toScreen(
          building.cx + s * (building.w / 2 + 0.1),
          building.y + 0.08,
          building.cz + t * (building.d / 2 + 0.1),
        ),
      );
      pen.strokeStyle = 'rgba(243,210,138,.9)';
      pen.lineWidth = 2;
      pen.beginPath();
      q.forEach((v, i) => (i ? pen.lineTo(v[0], v[1]) : pen.moveTo(v[0], v[1])));
      pen.closePath();
      pen.stroke();
    }
  }
  for (const trail of state.trails) {
    const k = trailLacks(trail);
    if (
      k &&
      (k.startsWith('pick') || !(hearth().stock[k] > 0)) &&
      !state.folk.some(
        (person) =>
          person.task && person.task.refs.includes(trail) && person.pick && 'pick' + person.pick.t >= k,
      )
    ) {
      const q = trailTip(trail),
        p = toScreen(q.c + 0.5, topOf(ix(q.c, q.r)) + 1.6, q.r + 0.5);
      drawSign(p[0], p[1], k, undefined, true);
    }
  }
  for (const person of state.folk) {
    if (person.inside || !person.body || !sees(person.x, person.y, person.z)) continue;
    const B = person.body,
      me = ui.picked && ui.picked.o === person;
    if (me || cam.h < 11.5) {
      const p = toScreen(B.x, B.y - 0.18, B.z);
      drawNameTag(p[0], p[1], person.name, me || cam.h < 9.5 ? jobName(person) : '');
    }
    if (me) {
      const p = toScreen(B.x, B.y + 2.15, B.z),
        y = p[1] + Math.sin(view.time * 3) * 2;
      poly(
        pen,
        [
          [p[0] - 8, y - 11],
          [p[0] + 8, y - 11],
          [p[0], y],
        ],
        'rgba(20,16,12,.7)',
      );
      poly(
        pen,
        [
          [p[0] - 6, y - 10],
          [p[0] + 6, y - 10],
          [p[0], y - 2],
        ],
        '#f3d28a',
      );
    }
    if (person.food < 0.08 || person.rest < 0.05) {
      const p = toScreen(B.x, B.y + 2, B.z);
      drawSign(p[0], p[1], person.food < 0.08 ? 'bread' : textSign('zz', '#c3cfe6', 15));
    }
  }
}
