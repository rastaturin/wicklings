// The camera, the light of the day, and everything drawn each frame.
export const $ = (s) => document.querySelector(s);

export const setText = (e, t) => {
  if (e.textContent !== String(t)) e.textContent = t;
};
