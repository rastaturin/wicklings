// An element of index.html. It is not typed, because the page decides what it is.
/** @type {(selector: string) => any} */
export const $ = (selector) => document.querySelector(selector);

/** @type {(e: HTMLElement, t: string | number) => void} */
export const setText = (e, t) => {
  if (e.textContent !== String(t)) e.textContent = String(t);
};
