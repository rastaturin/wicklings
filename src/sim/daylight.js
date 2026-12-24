import { clamp } from '../util/math.js';
import { state } from './state.js';

/** @type {(f: Folk) => boolean} */
export const isInDark = (f) =>
  nightLevel() > 0.5 &&
  !state.builds.some(
    (b) => (b.type === 'lamp' || b.type === 'hearth') && b.done && Math.hypot(b.x - f.x, b.z - f.z) < 9.5,
  );

export const nightLevel = () =>
  state.clock < 0.2 ? 1 - clamp((state.clock - 0.12) / 0.1, 0, 1) : clamp((state.clock - 0.74) / 0.1, 0, 1);
