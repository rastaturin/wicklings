import { BUILDINGS } from '../data/buildings.js';
import { bodies } from '../render/bodies.js';
import { TALL } from '../render/building-plans.js';
import { sees, toScreen } from '../render/camera.js';
import { cam, view } from '../render/view.js';
import { pen } from '../render/screen.js';
import { craftList } from '../sim/craft-list.js';
import { requirementsOfTrail } from '../sim/requirements.js';
import { isHome } from '../sim/geometry.js';
import { jobName } from '../sim/jobs.js';
import { hearth, state } from '../sim/state.js';
import { trailLacks, trailTip } from '../sim/trails.js';
import { veinTier } from '../sim/veins.js';
import { isFind } from '../sim/finds.js';
import { isSeen } from '../world/fog.js';
import { topOf } from '../world/grid.js';
import { ix } from '../world/map.js';
import { keepSaying } from './messages.js';
import { drawArrow, drawNameTag, drawSign, drawTrail, outline, words } from './signs.js';
import { requiresText } from './requires.js';
import { signSpot } from './pick.js';
import { signsInFog } from '../sim/signs-in-fog.js';
import { trailNeeds } from './text.js';
import { ui } from './ui-state.js';

/* ---------- signs over the valley, drawn anew in every frame ---------- */

export function overlay() {
  pen.clearRect(0, 0, view.width, view.height);
  for (const trail of state.trails) drawTrail(trail.cells.slice(trail.i), true);
  if (ui.plan) {
    const first = ui.plan.error ? [] : requirementsOfTrail(ui.plan);
    drawTrail(ui.plan.cells, !ui.plan.error && !first.length);
    keepSaying(ui.plan.error || (first.length ? requiresText(first) : trailNeeds(ui.plan)));
  }
  if (ui.ghost && BUILDINGS[ui.tool]) outlineGhost(BUILDINGS[ui.tool], ui.ghost);
  fogSigns();
  buildingSigns();
  guestSign();
  for (const trail of state.trails) trailSign(trail);
  for (const person of state.folk)
    if (bodies.has(person) && sees(person.x, person.y, person.z)) personSigns(person);
}

/** The corners of a plot on the screen */
const plotCorners = (x0, z0, x1, z1, y) =>
  [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ].map(([x, z]) => toScreen(x, y, z));

/**
 * @param {BuildingType} spec
 * @param {Placement} ghost
 */
function outlineGhost({ w, d }, { x, y, r, error }) {
  const west = x - (w % 2 ? w / 2 : w / 2 + 0.5);
  outline(plotCorners(west, r - d, west + w, r, y + 0.06), error ? '#e0644a' : '#f3e3b8');
}

/* ---------- buildings ---------- */

function buildingSigns() {
  const makes = new Map(craftList().map((entry) => [entry.building, entry]));
  for (const building of state.buildings) {
    const { cx, y, cz, w, d } = building;
    if (!sees(cx, y, cz, 5) || !isSeen(building.c, building.r)) continue;
    const [mx, sy] = toScreen(cx, y + signHeight(building), cz),
      sx = BUILDINGS[building.type].fits ? mx - 38 : mx, // beside the sign of its host
      sign = signOf(building, makes.get(building));
    if (sign) drawSign(sx, sy, sign.content, sign);
    if (ui.picked?.o === building) {
      const half = w / 2 + 0.1,
        deep = d / 2 + 0.1;
      outline(plotCorners(cx - half, cz - deep, cx + half, cz + deep, y + 0.08), 'rgba(243,210,138,.9)');
    }
  }
}

function signHeight({ type, done, progress }) {
  if (done) return TALL[type] + 0.2;
  return progress > 0 ? TALL[type] * 0.8 : 1.2;
}

/**
 * What is being made here, or what holds the building up
 * @param {Building} building
 * @param {CraftEntry} [entry]
 */
function signOf(building, entry) {
  if (isFind(building)) return building.choice === undefined ? { content: words('?', '#f3d28a', 24) } : null;
  if (entry && (building.type !== 'hearth' || entry.state === 'work'))
    return { content: entry.id, part: entry.part };
  if (building.done) return building.lack ? { content: 'pick' + pickNeeded(building), alarm: true } : null;
  if (building.type === 'chest' || building.type === 'lantern') return null;
  if (!isHome(building)) return { content: words('?', '#ef8f74', 22), alarm: true };
  const missing = Object.keys(building.need).find(
    (good) => (building.stock[good] || 0) < building.need[good],
  );
  return missing && !(hearth().stock[missing] > 0) ? { content: missing, alarm: true } : null;
}

/** The simplest pick that gets a worked-out quarry going again */
const pickNeeded = ({ veins, left }) =>
  Math.max(
    1,
    Math.min(
      ...Object.keys(veins)
        .filter((vein) => left[vein] > 0)
        .map(veinTier),
    ),
  );

/* ---------- what shows through the fog, and who waits by the fire ---------- */

function fogSigns() {
  for (const sign of signsInFog()) {
    const spot = signSpot(sign);
    if (!sees(...spot, 4)) continue;
    const [x, y] = toScreen(...spot);
    drawSign(x, y + Math.sin(view.time * 1.4 + sign.x) * 2, sign.icon);
    if (ui.picked?.o === sign || cam.h < 45) drawNameTag(x, y + 3, sign.name);
  }
}

function guestSign() {
  const { guest } = state,
    body = guest && bodies.get(guest);
  if (!body || state.world.guest?.leaving) return;
  const [x, y] = toScreen(body.x, body.y + 2.1, body.z);
  drawSign(x, y + Math.sin(view.time * 3) * 2, words('?', '#f3d28a', 24));
}

/* ---------- trails ---------- */

/** What a trail waits for, when the village has none */
function trailSign(trail) {
  const lack = trailLacks(trail);
  if (!lack) return;
  if (lack.startsWith('pick') ? somebodyHas(lack, trail) : hearth().stock[lack] > 0) return;
  const { c, r } = trailTip(trail);
  const [x, y] = toScreen(c + 0.5, topOf(ix(c, r)) + 1.6, r + 0.5);
  drawSign(x, y, lack, { alarm: true });
}

const somebodyHas = (pick, trail) =>
  state.folk.some(
    (person) => person.task?.refs.includes(trail) && person.pick && 'pick' + person.pick.t >= pick,
  );

/* ---------- people ---------- */

/**
 * @param {Folk} person
 */
function personSigns(person) {
  const { x, y, z } = bodies.get(person),
    picked = ui.picked?.o === person;
  if (picked || cam.h < 11.5) {
    const [sx, sy] = toScreen(x, y - 0.18, z);
    drawNameTag(sx, sy, person.name, picked || cam.h < 9.5 ? jobName(person) : '');
  }
  if (picked) {
    const [sx, sy] = toScreen(x, y + 2.15, z);
    drawArrow(sx, sy + Math.sin(view.time * 3) * 2);
  }
  const [sx, sy] = toScreen(x, y + 2, z);
  if (person.food < 0.08) drawSign(sx, sy, 'bread');
}
