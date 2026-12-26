// What people do at the workplaces. Each kind of work is a file here with the same two functions, see Work in
// types.d.ts. A new kind of work is a new file and a line in this table.
import * as quarry from './quarry.js';
import * as wheatField from './wheat-field.js';
import * as woodcutter from './woodcutter.js';
import * as workshop from './workshop.js';

/** @type {Record<string, Work>} */
const WORK = { wood: woodcutter, mine: quarry, field: wheatField };

// Every other workplace turns goods into goods, as its `in` and `out` in data/buildings.js say
/** @type {(building: Building) => Work} */
const workOf = (building) => WORK[building.type] || workshop;

/** @type {Work['startWork']} */
export const startWork = (person, building) => workOf(building).startWork(person, building);

/** @type {Work['hasPlenty']} */
export const hasPlenty = (building, share) => workOf(building).hasPlenty(building, share);
