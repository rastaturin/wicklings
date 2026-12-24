// How the rules tell the outside world what happened, without knowing who listens.
//   say    a line of text for the player
//   sound  the name of a sound
//   tick   twice a second: time to refresh what is on screen
//   win    the Old Lantern is lit
const listeners = {};
export const on = (event, fn) => {
  listeners[event] = fn;
};
export const emit = (event, value) => listeners[event] && listeners[event](value);
