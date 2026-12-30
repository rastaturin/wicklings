// Everything the player can do to the village. The panels and the pointer change it only through these; anything else in
// it they only read. test/architecture.test.js checks that.
export { orderTrade } from './barge.js';
export { fitAddon, placeBuilding, removeBuilding } from './buildings.js';
export { cancelCraft, keepInStore, orderGood } from './crafting.js';
export { greet } from './folk.js';
export { assign, closeWorkplace, openWorkplace } from './jobs.js';
export { newWorld } from './new-world.js';
export { loadSave } from './save.js';
export { addTrail, cancelTrail } from './trails.js';
