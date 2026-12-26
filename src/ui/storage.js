import { makeSave } from '../sim/save.js';

const KEY = 'wicklings-4';
const OLD_KEY = 'wicklings-2'; // the side-on valley

export function storeGame() {
  try {
    localStorage.setItem(KEY, JSON.stringify(makeSave()));
  } catch (e) {}
}

/** The game that was going on here, or null */
export function storedGame() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || JSON.parse(localStorage.getItem(OLD_KEY));
  } catch {
    return null; // storage is blocked, or the save is broken
  }
}
