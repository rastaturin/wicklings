import { makeSave } from '../sim/save.js';

export const KEY = 'wicklings-4';
export const OLDKEY = 'wicklings-2';

export function storeGame() {
  try {
    localStorage.setItem(KEY, JSON.stringify(makeSave()));
  } catch (e) {}
}
