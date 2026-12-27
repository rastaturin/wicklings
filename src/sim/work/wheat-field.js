import { BUILDINGS } from '../../data/buildings.js';
import { ENOUGH } from '../../data/goods.js';
import { canReach } from '../geometry.js';
import { hearth } from '../state.js';
import { add, available, inStore, recordFlow } from '../stock.js';
import { takeGear } from '../tools.js';

const HOLDS = 9; // grain that can wait at the field
const SCYTHE_LASTS = 12; // harvests

/** @type {(field: Building) => boolean} */
const isGrowing = (field) => field.crop > 0 && field.crop < 1;
/** @type {(field: Building) => boolean} */
const isRipe = (field) => field.crop >= 1;

/** @type {Work['hasPlenty']} */
export const hasPlenty = (field, share) =>
  isGrowing(field) || (!isRipe(field) && inStore('grain') >= ENOUGH.grain * share);

/** @type {Work['startWork']} */
export function startWork(person, field) {
  if (field.farmer || !canReach(person, field)) return false;
  if (isGrowing(field) || (field.stock.grain || 0) >= HOLDS) return false;
  const ripe = isRipe(field);
  if (ripe && person.scythe <= 0 && available(hearth(), 'scythe') > 0)
    if (takeGear(person, 'scythe', SCYTHE_LASTS)) return true;
  if (!ripe && inStore('grain') >= ENOUGH.grain) return false;
  const spots = spotsAlong(person, field);
  if (!spots.length) return false;
  workAlong(person, field, spots, ripe);
  return true;
}

/**
 * Along the field, a few paces at a time, from the near end
 * @param {Folk} person
 * @param {Building} field
 */
function spotsAlong(person, field) {
  const spots = [-4, -2, 0, 2, 4]
    .map((dc, i) => ({ c: field.c + dc, r: field.r - (i % 2 ? 5 : 2) }))
    .filter((spot) => canReach(person, spot));
  return person.c > field.c ? spots.reverse() : spots;
}

/**
 * Sowing, or cutting what is ripe
 * @param {Folk} person
 * @param {Building} field
 * @param {Cell[]} spots
 * @param {boolean} ripe
 */
function workAlong(person, field, spots, ripe) {
  const seconds = ripe && person.scythe <= 0 ? 12 : 6;
  const leave = () => {
    field.farmer = null;
    field.cut = 0;
  };
  field.farmer = person;
  person.task = {
    refs: [field],
    says: ripe ? 'Cutting the wheat' : 'Sowing the field',
    undo: leave,
    steps: [
      ...spots.flatMap((spot, i) => [
        { go: spot },
        {
          work: seconds / spots.length,
          act: ripe ? 'reap' : 'tend',
          trade: i ? null : 'farming',
          tick(/** @type {number} */ part) {
            field.busy = 0.3;
            if (ripe) field.cut = (i + part) / spots.length;
          },
        },
      ]),
      {
        do() {
          leave();
          if (ripe) bringIn(person, field);
          else sow(field);
        },
      },
    ],
  };
}

/**
 * @param {Building} field
 */
function sow(field) {
  field.crop = 0.01;
}

/**
 * @param {Folk} person
 * @param {Building} field
 */
function bringIn(person, field) {
  const grain = BUILDINGS.field.makes || 0;
  field.crop = 0;
  person.scythe--;
  add(field.stock, 'grain', grain);
  recordFlow('grain', grain);
}
