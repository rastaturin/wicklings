// Add-ons: machines put on a building that stands. Each is a building of its own with the same door as its host.
import { ADDONS, BUILDINGS } from '../data/buildings.js';
import { nearRiver } from '../world/grid.js';
import { state } from './state.js';

/** @type {(type: string) => string[]} */
export const addonsFor = (type) => ADDONS.filter((addon) => BUILDINGS[addon].fits === type);

/**
 * The add-on of a building, finished or not
 * @param {Building} host
 * @returns {Building | undefined}
 */
export const addonOf = (host) =>
  state.buildings.find(
    (other) => other.c === host.c && other.r === host.r && BUILDINGS[other.type].fits === host.type,
  );

/**
 * The building an add-on is put on
 * @param {Building} addon
 * @returns {Building | undefined}
 */
export const hostOf = (addon) =>
  state.buildings.find(
    (other) => other.c === addon.c && other.r === addon.r && other.type === BUILDINGS[addon.type].fits,
  );

/** The kind of add-on that works here, or ''
 * @type {(host: Building) => string} */
export const fitted = (host) => {
  const addon = addonOf(host);
  return addon?.done ? addon.type : '';
};

/** Why an add-on cannot be put here, or ''
 * @type {(host: Building, type: string) => string} */
export function whyNotFit(host, type) {
  if (!host.done || BUILDINGS[type].fits !== host.type) return 'It does not fit here';
  if (addonOf(host)) return 'There is room for one add-on only';
  if (BUILDINGS[type].river && !nearRiver(host.c, host.r - 2))
    return `Only beside the river. Build another ${BUILDINGS[host.type].name.toLowerCase()} on the bank for it`;
  return '';
}
