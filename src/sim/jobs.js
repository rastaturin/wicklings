import { BUILDINGS } from '../data/buildings.js';
import { state } from './state.js';
import { dropTask } from './tasks.js';

/* ---------- jobs ---------- */
/** @type {(b: Building) => Folk[]} */
export const crewOf = (building) => state.folk.filter((person) => person.job === building);

/** @type {(f: Folk) => string} */
export const jobName = (person) =>
  person.job
    ? /** @type {string} */ (BUILDINGS[person.job.type].job)
    : person.role === 'carrier'
      ? 'Carrier'
      : person.role === 'builder'
        ? 'Builder'
        : 'Helper';

/**
 * @param {Folk} person
 * @param {string | Building} to
 */
export function assign(person, to) {
  // to: 'any', 'carrier', 'builder', or a workplace
  if (person.job && person.job !== to) {
    const building = person.job;
    person.job = null;
    if (building.want && person.pin && !crewOf(building).some((other) => other.pin))
      building.want = Math.max(1, crewOf(building).length);
    person.shy = building;
  }
  if (typeof to === 'string') {
    person.role = to;
    person.pin = false;
  } else {
    const crew = crewOf(to).filter((other) => other !== person);
    if (crew.length >= 2) {
      const other = crew.find((someone) => !someone.pin) || crew[0];
      other.job = null;
      other.pin = false;
      other.shy = to;
    }
    person.role = 'any';
    person.job = to;
    person.pin = true;
    person.shy = null;
    to.want = Math.max(to.want, crewOf(to).length);
  }
  if (person.task && !person.carry && !person.inside) dropTask(person);
  person.wait = 0;
  wearHat(person);
}

/**
 * The hat shows the job
 * @param {Folk} person
 */
export function wearHat(person) {
  person.hat = person.job ? person.job.type : person.role === 'any' ? null : person.role;
}

/**
 * Nobody works here until the player opens it again
 * @param {Building} building
 */
export function closeWorkplace(building) {
  building.want = 0;
  for (const person of crewOf(building)) assign(person, 'any');
}

/** @param {Building} building */
export function openWorkplace(building) {
  building.want = 1;
}
