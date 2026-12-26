import { clamp } from '../util/math.js';
import { state } from './state.js';

/** @type {(f: Folk) => boolean} */
export const isInDark = (person) =>
  nightLevel() > 0.5 &&
  !state.buildings.some(
    (building) =>
      (building.type === 'lamp' || building.type === 'hearth') &&
      building.done &&
      Math.hypot(building.x - person.x, building.z - person.z) < 9.5,
  );

export const nightLevel = () =>
  state.clock < 0.2 ? 1 - clamp((state.clock - 0.12) / 0.1, 0, 1) : clamp((state.clock - 0.74) / 0.1, 0, 1);
