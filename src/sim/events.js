// How the rules tell the outside world what happened, without knowing who listens.
//   say    a line of text for the player
//   sound  the name of a sound
//   tick   twice a second: time to refresh what is on screen
//   win    the Old Lantern is lit
/** @type {Record<string, (value?: any) => void>} */
const listeners = {};
/** @type {(event: string, fn: (value?: any) => void) => void} */
export const on = (event, fn) => {
  listeners[event] = fn;
};
/** @type {(event: string, value?: any) => void} */
export const emit = (event, value) => listeners[event] && listeners[event](value);
