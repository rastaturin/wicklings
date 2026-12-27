import * as THREE from 'three';
import { BUILDINGS } from '../data/buildings.js';
import { state } from '../sim/state.js';
import { lerp } from '../util/math.js';
import { TALL } from './building-plans.js';
import { pegs, raise, scaffold } from './buildings.js';
import { sees } from './camera.js';
import { growCrop } from './crops.js';
import { sky } from './daylight.js';
import { shownB } from './land-sync.js';
import { matOf } from './materials.js';
import { buildLayer } from './scene.js';
import { V3, detach } from './three-helpers.js';
import { view } from './view.js';
import { yardLevel, yardPlan } from './yards.js';

const PLANNED = 0; // pegs in the ground
const RISING = 1; // cut off at the height it has reached
const STANDING = 2;

const FROM_THE_START = ['chest', 'lantern'];
const NO_SCAFFOLD = ['lamp', 'field', 'farm'];
const HOT = ['forge', 'kiln', 'bake'];

/** Makes the models follow the buildings of the village */
export function syncBuilds(dt) {
  for (const [building, shown] of shownB) if (!state.buildings.includes(building)) remove(building, shown);
  for (const building of state.buildings) {
    const shown = shownB.get(building) || add(building),
      inView = sees(building.cx, building.y + 2, building.cz, 9),
      stage = stageOf(building);
    shown.g.visible = inView && stage !== PLANNED;
    if (shown.extra) shown.extra.visible = inView;
    if (stage !== shown.stage) setStage(building, shown, stage);
    if (shown.cut) shown.cut.constant = building.y + 0.25 + building.progress * (TALL[building.type] + 0.3);
    if (inView) animate(building, shown, dt);
    if (inView && stage === STANDING) tendYard(building, shown);
  }
}

function add(building) {
  const shown = { ...raise(building), stage: -1 };
  shownB.set(building, shown);
  buildLayer.add(shown.g);
  return shown;
}

function remove(building, shown) {
  detach(shown.g);
  if (shown.extra) detach(shown.extra);
  shownB.delete(building);
}

/* ---------- how far it is built ---------- */

function stageOf({ type, done, progress }) {
  if (done || FROM_THE_START.includes(type)) return STANDING;
  return progress > 0 ? RISING : PLANNED;
}

function setStage(building, shown, stage) {
  shown.stage = stage;
  if (shown.extra) detach(shown.extra);
  shown.extra = null;
  if (stage === PLANNED) shown.extra = pegs(building);
  if (stage === RISING && !NO_SCAFFOLD.includes(building.type)) shown.extra = scaffold(building);
  if (shown.extra) buildLayer.add(shown.extra);
  for (const mesh of shown.g.children) {
    const { k: material } = mesh.userData;
    if (material) mesh.material = stage === RISING ? cutMaterial(material, shown) : matOf(material);
  }
  for (const part of ['flame', 'sails', 'bulb', 'panes'])
    if (shown[part]) shown[part].visible = stage === STANDING;
}

/** The material of a part, but nothing shows above the plane shown.cut */
function cutMaterial(name, shown) {
  const whole = matOf(name),
    material = whole.clone();
  shown.cut ||= new THREE.Plane(new V3(0, -1, 0), 0);
  material.onBeforeCompile = whole.onBeforeCompile;
  material.customProgramCacheKey = whole.customProgramCacheKey;
  material.clippingPlanes = [shown.cut];
  material.clipShadows = true;
  material.side = THREE.DoubleSide;
  return material;
}

/* ---------- the yard ---------- */

const LOOK_AGAIN = 3; // seconds between looks at how worn the path is

/** Lets the yard fill up as the way to the door is worn in. What has gathered there stays. */
function tendYard(building, shown) {
  if (view.time < (shown.yardAt ?? 0)) return;
  shown.yardAt = view.time + LOOK_AGAIN;
  const level = Math.max(shown.yardLevel ?? 0, yardLevel(building));
  if (shown.yard && level === shown.yardLevel) return;
  shown.yardLevel = level;
  if (shown.yard) detach(shown.yard);
  shown.yard = new THREE.Group();
  const parts = yardPlan(building, level);
  for (const material in parts) {
    const mesh = new THREE.Mesh(parts[material], matOf(material));
    mesh.castShadow = mesh.receiveShadow = true;
    shown.yard.add(mesh);
  }
  shown.g.add(shown.yard);
}

/* ---------- what moves and glows ---------- */

function animate(building, shown, dt) {
  const { type, busy, done } = building,
    { flame, sails, bulb, panes } = shown,
    hot = HOT.includes(type) && (busy > 0 || building.crafting);
  shown.heat = lerp(shown.heat || 0, hot ? 1 : 0, Math.min(1, dt * 1.5));
  if (flame) {
    flame.material.opacity = shown.heat * (0.8 + 0.2 * Math.sin(view.time * 13));
    flame.material.color.setRGB(1, 0.42 + 0.1 * Math.sin(view.time * 9), 0.12);
  }
  if (sails && done) sails.rotation.z -= dt * (busy > 0 ? 1.1 : 0.16);
  if (bulb) bulb.material.color.setRGB(...(type === 'lantern' ? lanternLight() : lampLight()));
  if (panes)
    panes.material.opacity = lerp(panes.material.opacity, isLit(building) ? sky.night * 0.95 : 0, 0.1);
  if (type === 'field' || type === 'farm') growCrop(building, shown);
}

const lanternLight = () => (state.won ? [2.4, 1.9, 1.1] : [0.16, 0.15, 0.14]);
const lampLight = () => [0.35 + sky.night * 2.1, 0.3 + sky.night * 1.3, 0.2 + sky.night * 0.5];

/** Whether there is light in the windows at night: somebody is home, or at work */
function isLit(building) {
  if (building.type === 'hearth') return true;
  return BUILDINGS[building.type].beds
    ? state.folk.some((person) => person.inside === building)
    : building.busy > 0;
}
