import { $ } from '../util/dom.js';

const shown = new WeakMap();

/**
 * Fills an element, if that changes anything. The scroll position and the focused button stay.
 * @param {HTMLElement} element
 * @param {string} html
 * @param {HTMLElement} [scroller] what scrolls, when it is not the element itself
 */
export function showHTML(element, html, scroller = element) {
  if (shown.get(element) === html) return;
  shown.set(element, html);
  const focused = /** @type {HTMLElement | null} */ (document.activeElement),
    again = focused && element.contains(focused) ? selectorOf(focused) : '',
    top = scroller.scrollTop;
  element.innerHTML = html;
  scroller.scrollTop = top;
  if (again) $(`#${element.id} ${again}`)?.focus({ preventScroll: true });
}

const selectorOf = (element) =>
  Object.entries(element.dataset)
    .map(([name, value]) => `[data-${name}="${value}"]`)
    .join('');
