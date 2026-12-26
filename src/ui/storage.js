// The game in the player's browser. A save that cannot be opened is never thrown away.
import { newWorld } from '../sim/new-world.js';
import { importOldSave } from '../sim/old-save.js';
import { freshSeed } from '../sim/random.js';
import { loadSave, makeSave } from '../sim/save.js';
import { STEP, updateWorld } from '../sim/update.js';

const KEY = 'wicklings-4';
const BACKUP = 'wicklings-4-backup'; // the game as it was when it last opened well
const UNREAD = 'wicklings-4-unread'; // a game that would not open, for somebody to look at
const OLD_KEY = 'wicklings-2'; // the side-on valley

/** Says whether the browser took it: it may be blocked or full */
export function storeGame() {
  return write(KEY, JSON.stringify(makeSave()));
}

/**
 * Goes on with the game that was going on, or an earlier copy of it, or else starts a new one
 * @param {unknown} [handed] a game handed over by the page around this one
 * @returns {string} what the player should know about it, or ''
 */
export function openGame(handed) {
  if (handed && opens(handed)) return '';
  const text = read(KEY);
  if (text && opensText(text)) {
    write(BACKUP, text);
    return '';
  }
  if (text) write(UNREAD, text);
  if (opensText(read(BACKUP)))
    return text ? 'Your last game could not be opened, so this is an earlier copy of it' : '';
  if (!text && opensText(read(OLD_KEY)))
    return 'Your folk moved to a new valley and brought their goods, coins and skills';
  newWorld(freshSeed());
  return text
    ? 'Your last game could not be opened. It is kept in this browser, and this is a new valley'
    : '';
}

/** @param {string | null} text */
function opensText(text) {
  if (!text) return false;
  try {
    return opens(JSON.parse(text));
  } catch (error) {
    console.error(error);
    return false;
  }
}

/**
 * Loads a save and plays one step of it, to be sure that it works. When it does not, the village is in pieces and
 * another one has to be opened.
 * @param {any} save
 */
function opens(save) {
  try {
    if (save.v === 4) loadSave(save);
    else if (save.v === 2 || save.v === 3) importOldSave(save);
    else return false;
    updateWorld(STEP);
    return true;
  } catch (error) {
    console.error(error);
    return false;
  }
}

/** @param {string} key */
function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage is blocked
  }
}

/**
 * @param {string} key
 * @param {string} text
 */
function write(key, text) {
  try {
    localStorage.setItem(key, text);
    return true;
  } catch {
    return false;
  }
}
